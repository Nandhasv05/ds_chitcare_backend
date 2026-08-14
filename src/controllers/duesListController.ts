// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Dues List Controller
// LAST EDITED : 14/08/2026
import { Request, Response } from 'express';
import * as duesListService from '../services/duesListService';
import { payloadNumber, payloadString, requestPayload } from '../utils/requestPayload';

/***************************PARSE DUES QUERY**********************************/
function parseDuesQuery(req: Request): duesListService.DuesListQuery {
  const source = requestPayload(req);
  return {
    search: payloadString(source, 'search'),
    page: payloadNumber(source, 'page') || 1,
    pageSize: payloadNumber(source, 'pageSize') || 50,
    batchId: payloadNumber(source, 'batchId'),
    branchName: payloadString(source, 'branchName') || undefined,
    groupName: payloadString(source, 'groupName') || undefined,
    agentName: payloadString(source, 'agentName') || undefined,
    enlPos: payloadString(source, 'enlPos') || undefined,
    minDue: payloadNumber(source, 'minDue'),
  };
}

/***************************PARSE REPORT DATE FROM FILE NAME**********************************/
function parseReportDateFromFileName(fileName: string): string | null {
  const match = fileName.match(/(\d{2})(\d{2})(\d{4})/);
  if (!match) return null;
  const [, day, month, year] = match;
  return `${year}-${month}-${day}`;
}

/***************************PARSE BRANCH FROM FILE NAME**********************************/
function parseBranchFromFileName(fileName: string): string | null {
  const base = fileName.replace(/\.(xls|xlsx|csv)$/i, '').trim();
  const firstPart = base.split(/\s+/)[0];
  return firstPart ? firstPart.toUpperCase() : null;
}

/***************************GET BATCHES**********************************/
export async function getBatches(_req: Request, res: Response): Promise<void> {
  try {
    const data = await duesListService.listDuesBatches();
    res.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load batches';
    res.status(500).json({ success: false, message });
  }
}

/***************************GET DUES**********************************/
export async function getDues(req: Request, res: Response): Promise<void> {
  try {
    const query = parseDuesQuery(req);
    const [data, summary, filters] = await Promise.all([
      duesListService.listDues(query),
      duesListService.getDuesSummary(query),
      duesListService.getDuesFilterOptions(query.batchId),
    ]);
    res.json({ success: true, data, summary, filters });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load dues list';
    res.status(500).json({ success: false, message });
  }
}

/***************************BULK UPLOAD**********************************/
export async function bulkUpload(req: Request, res: Response): Promise<void> {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (!rows.length) {
      res.status(400).json({ success: false, message: 'No rows provided for upload' });
      return;
    }

    const fileName = String(req.body?.fileName || 'dues-upload.xlsx');
    const branchName =
      typeof req.body?.branchName === 'string' ? req.body.branchName : parseBranchFromFileName(fileName);
    const reportDate =
      typeof req.body?.reportDate === 'string'
        ? req.body.reportDate
        : parseReportDateFromFileName(fileName);

    const data = await duesListService.bulkUploadDuesList(rows, {
      fileName,
      branchName,
      reportDate,
      uploadedBy: req.user?.userId,
      replaceBatchForBranch: Boolean(req.body?.replaceExisting),
    });

    res.json({
      success: true,
      message: `Upload complete: ${data.inserted} records imported`,
      data,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Bulk upload failed';
    res.status(400).json({ success: false, message });
  }
}

/***************************REMOVE BATCH**********************************/
export async function removeBatch(req: Request, res: Response): Promise<void> {
  try {
    const batchId = Number(req.params.id);
    const ok = await duesListService.deleteDuesBatch(batchId);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Batch not found' });
      return;
    }
    res.json({ success: true, message: 'Batch deleted' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete batch';
    res.status(500).json({ success: false, message });
  }
}

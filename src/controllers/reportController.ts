// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Report Controller
// LAST EDITED : 14/08/2026
import { Request, Response } from 'express';
import * as reportService from '../services/reportService';
import { buildDuesListPdf } from '../reports/duesListReport';
import { buildBranchBusinessPdf } from '../reports/branchBusinessReport';

/***************************PARSE FILTERS**********************************/
function parseFilters(req: Request): reportService.ReportFilters {
  const source = req.body && Object.keys(req.body).length ? req.body : req.query;
  const batchRaw = source.batchId;
  const branchRaw = source.branchName;
  const batchId = batchRaw !== undefined && batchRaw !== '' ? Number(batchRaw) : undefined;
  return {
    batchId: batchId && Number.isFinite(batchId) ? batchId : undefined,
    branchName: typeof branchRaw === 'string' && branchRaw.trim() ? branchRaw.trim() : undefined,
  };
}

/***************************SEND PDF**********************************/
function sendPdf(res: Response, buffer: Buffer, fileName: string): void {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.setHeader('Content-Length', buffer.length);
  res.send(buffer);
}

/***************************GET BRANCH BUSINESS**********************************/
export async function getBranchBusiness(req: Request, res: Response): Promise<void> {
  try {
    const filters = parseFilters(req);
    const [items, batch] = await Promise.all([
      reportService.getBranchBusiness(filters),
      reportService.getBatchMeta(filters.batchId),
    ]);
    res.json({
      success: true,
      data: items,
      filters: reportService.describeFilters(filters, batch),
      batch,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load branch business';
    res.status(500).json({ success: false, message });
  }
}

/***************************DOWNLOAD BRANCH BUSINESS**********************************/
export async function downloadBranchBusiness(req: Request, res: Response): Promise<void> {
  try {
    const filters = parseFilters(req);
    const [items, batch] = await Promise.all([
      reportService.getBranchBusiness(filters),
      reportService.getBatchMeta(filters.batchId),
    ]);
    const buffer = await buildBranchBusinessPdf({
      items,
      filters: reportService.describeFilters(filters, batch),
    });
    sendPdf(res, buffer, 'branch-business.pdf');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate branch business PDF';
    res.status(500).json({ success: false, message });
  }
}

/***************************GET DUES LIST REPORT**********************************/
export async function getDuesListReport(req: Request, res: Response): Promise<void> {
  try {
    const filters = parseFilters(req);
    const [result, summary, batch] = await Promise.all([
      reportService.listDuesForReport(filters),
      reportService.getDuesReportSummary(filters),
      reportService.getBatchMeta(filters.batchId),
    ]);
    res.json({
      success: true,
      data: result,
      summary,
      filters: reportService.describeFilters(filters, batch),
      batch,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load dues list report';
    res.status(500).json({ success: false, message });
  }
}

/***************************DOWNLOAD DUES LIST**********************************/
export async function downloadDuesList(req: Request, res: Response): Promise<void> {
  try {
    const filters = parseFilters(req);
    const [result, summary, batch] = await Promise.all([
      reportService.listDuesForReport(filters),
      reportService.getDuesReportSummary(filters),
      reportService.getBatchMeta(filters.batchId),
    ]);
    const buffer = await buildDuesListPdf({
      items: result.items,
      total: result.total,
      truncated: result.truncated,
      summary: {
        totalMembers: Number(summary.totalMembers || 0),
        totalPayable: Number(summary.totalPayable || 0),
        totalPaid: Number(summary.totalPaid || 0),
        totalDueAmount: Number(summary.totalDueAmount || 0),
      },
      filters: reportService.describeFilters(filters, batch),
    });
    sendPdf(res, buffer, 'branch-dues-list.pdf');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate dues list PDF';
    res.status(500).json({ success: false, message });
  }
}

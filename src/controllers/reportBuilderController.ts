// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Report Builder Controller
// LAST EDITED : 14/08/2026
import { Request, Response } from 'express';
import * as XLSX from 'xlsx';
import * as reportBuilderService from '../services/reportBuilderService';
import { buildDynamicReportPdf } from '../reports/dynamicReport';
import type { BuilderQuery, FilterOperator } from '../services/reportBuilderService';

/***************************PARSE QUERY**********************************/
function parseQuery(req: Request): BuilderQuery {
  const body = req.body || {};
  const filters = Array.isArray(body.filters)
    ? body.filters.map((filter: { column?: string; operator?: string; value?: string }) => ({
        column: String(filter?.column || ''),
        operator: String(filter?.operator || 'eq') as FilterOperator,
        value: filter?.value == null ? '' : String(filter.value),
      }))
    : [];
  const sorts = Array.isArray(body.sorts)
    ? body.sorts.map((sort: { column?: string; direction?: string }) => ({
        column: String(sort?.column || ''),
        direction: sort?.direction === 'desc' ? ('desc' as const) : ('asc' as const),
      }))
    : [];

  return {
    table: String(body.table || ''),
    columns: Array.isArray(body.columns) ? body.columns.map((name: unknown) => String(name)) : [],
    filters,
    sorts,
    page: body.page ? Number(body.page) : 1,
    pageSize: body.pageSize ? Number(body.pageSize) : 50,
  };
}

/***************************SEND BINARY**********************************/
function sendBinary(res: Response, buffer: Buffer, contentType: string, fileName: string): void {
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.setHeader('Content-Length', buffer.length);
  res.send(buffer);
}

/***************************GET SCHEMA**********************************/
export async function getSchema(_req: Request, res: Response): Promise<void> {
  try {
    const [connection, sources] = await Promise.all([
      reportBuilderService.getBuilderConnection(),
      reportBuilderService.listSources(),
    ]);
    res.json({ success: true, data: { connection, sources } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load schema';
    res.status(500).json({ success: false, message });
  }
}

/***************************GET COLUMNS**********************************/
export async function getColumns(req: Request, res: Response): Promise<void> {
  try {
    const table =
      typeof req.body?.table === 'string'
        ? req.body.table
        : typeof req.query.table === 'string'
          ? req.query.table
          : '';
    if (!table) {
      res.status(400).json({ success: false, message: 'Table is required' });
      return;
    }
    const columns = await reportBuilderService.listColumns(table);
    res.json({ success: true, data: columns });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load columns';
    res.status(400).json({ success: false, message });
  }
}

/***************************PREVIEW**********************************/
export async function preview(req: Request, res: Response): Promise<void> {
  try {
    const query = parseQuery(req);
    const data = await reportBuilderService.runBuilderQuery(query);
    res.json({
      success: true,
      data,
      filters: reportBuilderService.describeBuilderFilters(query),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to preview report';
    res.status(400).json({ success: false, message });
  }
}

/***************************EXPORT PDF**********************************/
export async function exportPdf(req: Request, res: Response): Promise<void> {
  try {
    const query = parseQuery(req);
    const result = await reportBuilderService.runBuilderExport(query);
    const title =
      typeof req.body?.title === 'string' && req.body.title.trim()
        ? req.body.title.trim()
        : query.table;
    const buffer = await buildDynamicReportPdf({
      title,
      filters: reportBuilderService.describeBuilderFilters(query),
      columns: result.columns,
      items: result.items,
      total: result.total,
      truncated: result.truncated,
    });
    sendBinary(res, buffer, 'application/pdf', `${query.table || 'dynamic-report'}.pdf`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to export PDF';
    res.status(400).json({ success: false, message });
  }
}

/***************************EXPORT EXCEL**********************************/
export async function exportExcel(req: Request, res: Response): Promise<void> {
  try {
    const query = parseQuery(req);
    const result = await reportBuilderService.runBuilderExport(query);
    const headers = result.columns.map((column) => column.name);
    const rows = result.items.map((row) =>
      result.columns.map((column) => {
        const value = row[column.name];
        return value == null ? '' : value;
      })
    );
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    sendBinary(
      res,
      buffer,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      `${query.table || 'dynamic-report'}.xlsx`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to export Excel';
    res.status(400).json({ success: false, message });
  }
}

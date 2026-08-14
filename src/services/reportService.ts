// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Report Service
// LAST EDITED : 14/08/2026   
import { pool, RowDataPacket } from '../config/db';
import { buildWhere, getDuesSummary, type DuesListQuery } from './duesListService';

/********
 * MAX REPORT ROWS
 *************************************************************/
export const MAX_REPORT_ROWS = 5000;

/********
 * REPORT FILTERS
 *************************************************************/
export interface ReportFilters {
  batchId?: number;
  branchName?: string;
}

/********
 * DUES REPORT ROW
 *************************************************************/
export interface DuesReportRow {
  DuesId: number;
  BatchId: number;
  BranchName: string | null;
  GroupName: string | null;
  ChitNo: number | null;
  PersonName: string;
  EnrolDate: string | null;
  RunningInstNo: number | null;
  PaidInst: number | null;
  Payable: number;
  Paid: number;
  PrevDue: number;
  Month0: number;
  TotalDue: number;
  EnlPos: string | null;
  AgentName: string | null;
  CellNo: string | null;
  LastReceiptDate: string | null;
  FileName?: string;
  ReportDate?: string | null;
}

/********
 * BRANCH BUSINESS ROW
 *************************************************************/
export interface BranchBusinessRow {
  BranchName: string;
  totalMembers: number;
  totalPayable: number;
  totalPaid: number;
  totalPrevDue: number;
  totalDue: number;
  npsCount: number;
  psCount: number;
  sfCount: number;
}

/********
 * BATCH META
 *************************************************************/
export interface BatchMeta {
  BatchId: number;
  FileName: string;
  BranchName: string | null;
  ReportDate: string | null;
  TotalRecords: number;
}

/********
 * TO QUERY
 *************************************************************/
function toQuery(filters: ReportFilters): DuesListQuery {
  return {
    batchId: filters.batchId,
    branchName: filters.branchName?.trim() || undefined,
  };
}

/********
 * DESCRIBE FILTERS
 *************************************************************/
export function describeFilters(filters: ReportFilters, batch?: BatchMeta | null): string[] {
  const parts: string[] = [];
  if (batch) {
    parts.push(`Batch: ${batch.FileName}`);
    if (batch.ReportDate) parts.push(`Report date: ${String(batch.ReportDate).slice(0, 10)}`);
  } else if (filters.batchId) {
    parts.push(`Batch #${filters.batchId}`);
  } else {
    parts.push('Batch: All');
  }
  parts.push(`Branch: ${filters.branchName?.trim() || 'All'}`);
  return parts;
}

/********
 * GET BATCH META
 *************************************************************/
export async function getBatchMeta(batchId?: number): Promise<BatchMeta | null> {
  if (!batchId) return null;
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT BatchId, FileName, BranchName, ReportDate, TotalRecords
     FROM tblDuesListBatch
     WHERE BatchId = :batchId
     LIMIT 1`,
    { batchId }
  );
  return (rows[0] as BatchMeta) || null;
}

/********
 * LIST DUES FOR REPORT
 *************************************************************/
export async function listDuesForReport(filters: ReportFilters): Promise<{
  items: DuesReportRow[];
  total: number;
  truncated: boolean;
}> {
  const query = toQuery(filters);
  const { where, params } = buildWhere(query);

  const [countRows] = await pool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total FROM tblDuesList d ${where}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT
       d.DuesId, d.BatchId, d.BranchName, d.GroupName, d.ChitNo, d.PersonName,
       d.EnrolDate, d.RunningInstNo, d.PaidInst, d.Payable, d.Paid, d.PrevDue,
       d.Month0, d.TotalDue, d.EnlPos, d.AgentName, d.CellNo, d.LastReceiptDate,
       b.FileName, b.ReportDate
     FROM tblDuesList d
     INNER JOIN tblDuesListBatch b ON b.BatchId = d.BatchId
     ${where}
     ORDER BY d.BranchName ASC, d.GroupName ASC, d.ChitNo ASC, d.DuesId ASC
     LIMIT :limit`,
    { ...params, limit: MAX_REPORT_ROWS }
  );

  return {
    items: items as DuesReportRow[],
    total,
    truncated: total > MAX_REPORT_ROWS,
  };
}

/********
 * GET DUES REPORT SUMMARY
 *************************************************************/
export async function getDuesReportSummary(filters: ReportFilters) {
  return getDuesSummary(toQuery(filters));
}

/********
 * GET BRANCH BUSINESS
 *************************************************************/
export async function getBranchBusiness(filters: ReportFilters): Promise<BranchBusinessRow[]> {
  const query = toQuery(filters);
  const { where, params } = buildWhere(query);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       COALESCE(NULLIF(d.BranchName, ''), 'Unassigned') AS BranchName,
       COUNT(*) AS totalMembers,
       COALESCE(SUM(d.Payable), 0) AS totalPayable,
       COALESCE(SUM(d.Paid), 0) AS totalPaid,
       COALESCE(SUM(d.PrevDue), 0) AS totalPrevDue,
       COALESCE(SUM(d.TotalDue), 0) AS totalDue,
       COALESCE(SUM(CASE WHEN d.EnlPos = 'NPS' THEN 1 ELSE 0 END), 0) AS npsCount,
       COALESCE(SUM(CASE WHEN d.EnlPos = 'PS' THEN 1 ELSE 0 END), 0) AS psCount,
       COALESCE(SUM(CASE WHEN d.EnlPos = 'SF' THEN 1 ELSE 0 END), 0) AS sfCount
     FROM tblDuesList d
     INNER JOIN tblDuesListBatch b ON b.BatchId = d.BatchId
     ${where}
     GROUP BY COALESCE(NULLIF(d.BranchName, ''), 'Unassigned')
     ORDER BY BranchName ASC`,
    params
  );

  return rows as BranchBusinessRow[];
}

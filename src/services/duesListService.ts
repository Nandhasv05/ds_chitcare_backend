// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Dues List Service
// LAST EDITED : 14/08/2026
import { pool, RowDataPacket, ResultSetHeader } from '../config/db';

/********
 * DUES LIST QUERY
 *************************************************************/
export interface DuesListQuery {
  search?: string;
  page?: number;
  pageSize?: number;
  batchId?: number;
  branchName?: string;
  groupName?: string;
  agentName?: string;
  enlPos?: string;
  minDue?: number;
}

/********
 * PAGED RESULT
 *************************************************************/
export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/********
 * DUES LIST INPUT
 *************************************************************/
export interface DuesListInput {
  BranchName?: string | null;
  GroupName?: string | null;
  ChitNo?: number | null;
  PersonName: string;
  EnrolDate?: string | null;
  RunningInstNo?: number | null;
  PaidInst?: number | null;
  Payable?: number;
  Paid?: number;
  PrevDue?: number;
  Month0?: number;
  Month1?: number;
  Interest?: number;
  LessCr?: number;
  TotalDue?: number;
  EnlPos?: string | null;
  AgentName?: string | null;
  CellNo?: string | null;
  LastReceiptDate?: string | null;
  AreaName?: string | null;
  CollAgentName?: string | null;
}

/********
 * BULK UPLOAD DUES RESULT
 *************************************************************/
export interface BulkUploadDuesResult {
  batchId: number;
  inserted: number;
  skipped: number;
  totalDueAmount: number;
  errors: Array<{ row: number; message: string }>;
}

/********
 * NORMALIZE PAGING
 *************************************************************/
function normalizePaging(query: DuesListQuery) {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(200, Math.max(1, Number(query.pageSize) || 50));
  const offset = (page - 1) * pageSize;
  const search = query.search?.trim() || '';
  return { page, pageSize, offset, search };
}

/********
 * TO NUMBER
 *************************************************************/
function toNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

/********
 * PARSE EXCEL DATE
 *************************************************************/
function parseExcelDate(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'number' && value > 1000) {
    const utcDays = Math.floor(value - 25569);
    const date = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString().slice(0, 10);
    }
    return null;
  }

  const str = String(value).trim();
  if (!str) return null;

  const slashMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const [, day, month, year] = slashMatch;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return null;
}

/********
 * BUILD WHERE
 *************************************************************/
export function buildWhere(query: DuesListQuery) {
  const whereParts: string[] = [];
  const params: Record<string, string | number> = {};

  if (query.batchId) {
    whereParts.push('d.BatchId = :batchId');
    params.batchId = query.batchId;
  }
  if (query.branchName) {
    whereParts.push('d.BranchName = :branchName');
    params.branchName = query.branchName;
  }
  if (query.groupName) {
    whereParts.push('d.GroupName = :groupName');
    params.groupName = query.groupName;
  }
  if (query.agentName) {
    whereParts.push('d.AgentName LIKE :agentName');
    params.agentName = `%${query.agentName}%`;
  }
  if (query.enlPos) {
    whereParts.push('d.EnlPos = :enlPos');
    params.enlPos = query.enlPos;
  }
  if (query.minDue != null && Number(query.minDue) > 0) {
    whereParts.push('d.TotalDue >= :minDue');
    params.minDue = Number(query.minDue);
  }
  if (query.search) {
    whereParts.push(`(
      d.PersonName LIKE :search OR d.GroupName LIKE :search OR d.AgentName LIKE :search
      OR d.CellNo LIKE :search OR CAST(d.ChitNo AS CHAR) LIKE :search
    )`);
    params.search = `%${query.search.trim()}%`;
  }

  const where = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';
  return { where, params };
}

/********
 * LIST DUES BATCHES
 *************************************************************/
export async function listDuesBatches(): Promise<RowDataPacket[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT BatchId, FileName, BranchName, ReportDate, TotalRecords, TotalDueAmount, CreatedAt
     FROM tblDuesListBatch
     ORDER BY BatchId DESC`
  );
  return rows;
}

/********
 * LIST DUES
 *************************************************************/
export async function listDues(query: DuesListQuery): Promise<PagedResult<RowDataPacket>> {
  const { page, pageSize, offset } = normalizePaging(query);
  const { where, params } = buildWhere(query);
  const listParams = { ...params, limit: pageSize, offset };

  const [countRows] = await pool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total FROM tblDuesList d ${where}`,
    params
  );

  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT
       d.DuesId, d.BatchId, d.BranchName, d.GroupName, d.ChitNo, d.PersonName,
       d.EnrolDate, d.RunningInstNo, d.PaidInst, d.Payable, d.Paid, d.PrevDue,
       d.Month0, d.Month1, d.Interest, d.LessCr, d.TotalDue, d.EnlPos,
       d.AgentName, d.CellNo, d.LastReceiptDate, d.AreaName, d.CollAgentName,
       b.FileName, b.ReportDate
     FROM tblDuesList d
     INNER JOIN tblDuesListBatch b ON b.BatchId = d.BatchId
     ${where}
     ORDER BY d.TotalDue DESC, d.DuesId ASC
     LIMIT :limit OFFSET :offset`,
    listParams
  );

  return {
    items,
    total: Number(countRows[0]?.total || 0),
    page,
    pageSize,
  };
}

/********
 * GET DUES SUMMARY
 *************************************************************/
export async function getDuesSummary(query: DuesListQuery): Promise<RowDataPacket> {
  const { where, params } = buildWhere(query);

  /********
   * GET DUES SUMMARY
   *************************************************************/
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       COUNT(*) AS totalMembers,
       COALESCE(SUM(d.TotalDue), 0) AS totalDueAmount,
       COALESCE(SUM(d.Payable), 0) AS totalPayable,
       COALESCE(SUM(d.Paid), 0) AS totalPaid,
       COALESCE(SUM(CASE WHEN d.EnlPos = 'NPS' THEN 1 ELSE 0 END), 0) AS npsCount,
       COALESCE(SUM(CASE WHEN d.EnlPos = 'PS' THEN 1 ELSE 0 END), 0) AS psCount,
       COALESCE(SUM(CASE WHEN d.EnlPos = 'SF' THEN 1 ELSE 0 END), 0) AS sfCount,
       COALESCE(SUM(CASE WHEN d.EnlPos = 'NPS' THEN d.TotalDue ELSE 0 END), 0) AS npsDue,
       COALESCE(SUM(CASE WHEN d.EnlPos = 'PS' THEN d.TotalDue ELSE 0 END), 0) AS psDue,
       COALESCE(SUM(CASE WHEN d.EnlPos = 'SF' THEN d.TotalDue ELSE 0 END), 0) AS sfDue
     FROM tblDuesList d
     ${where}`,
    params
  );

  /********
   * RETURN DUES SUMMARY
   *************************************************************/
  return rows[0] || {};
}

/********
 * GET DUES FILTER OPTIONS
 *************************************************************/
export async function getDuesFilterOptions(batchId?: number): Promise<{
  branches: string[];
  groups: string[];
  agents: string[];
}> {
  const params: Record<string, number> = {};
  const whereParts: string[] = ["BranchName IS NOT NULL AND BranchName <> ''"];
  if (batchId) {
    whereParts.unshift('BatchId = :batchId');
    params.batchId = batchId;
  }
  const branchWhere = `WHERE ${whereParts.join(' AND ')}`;

  const groupWhereParts = ["GroupName IS NOT NULL AND GroupName <> ''"];
  if (batchId) groupWhereParts.unshift('BatchId = :batchId');
  const groupWhere = `WHERE ${groupWhereParts.join(' AND ')}`;

  const agentWhereParts = ["AgentName IS NOT NULL AND AgentName <> ''"];
  if (batchId) agentWhereParts.unshift('BatchId = :batchId');
  const agentWhere = `WHERE ${agentWhereParts.join(' AND ')}`;

  /********
   * GET BRANCHES
   *************************************************************/
  const [branches] = await pool.query<RowDataPacket[]>(
    `SELECT DISTINCT BranchName FROM tblDuesList ${branchWhere} ORDER BY BranchName`,
    params
  );

  /********
   * GET GROUPS
   *************************************************************/
  const [groups] = await pool.query<RowDataPacket[]>(
    `SELECT DISTINCT GroupName FROM tblDuesList ${groupWhere} ORDER BY GroupName`,
    params
  );

  /********
   * GET AGENTS
   *************************************************************/
  const [agents] = await pool.query<RowDataPacket[]>(
    `SELECT DISTINCT AgentName FROM tblDuesList ${agentWhere} ORDER BY AgentName`,
    params
  );

  /********
   * RETURN FILTER OPTIONS
   *************************************************************/
  return {
    branches: branches.map((row) => String(row.BranchName)),
    groups: groups.map((row) => String(row.GroupName)),
    agents: agents.map((row) => String(row.AgentName)),
  };
}

/********
 * NORMALIZE DUES INPUT
 *************************************************************/
export function normalizeDuesInput(raw: Record<string, unknown>): DuesListInput | null {
  const personName = String(raw.PersonName ?? raw.personname ?? '').trim();
  if (!personName) return null;

  const chitNo = toNumber(raw.ChitNo ?? raw.Chit_no ?? raw.chitno, 0);
  const groupName = String(raw.GroupName ?? raw.Grp_name ?? raw.grpname ?? '').trim() || null;

  /********
   * CHECK GROUP NAME AND CHIT NO
   *************************************************************/
  if (!groupName && chitNo <= 0) return null;

  /********
   * RETURN NORMALIZED DUES INPUT
   *************************************************************/
  return {
    BranchName: String(raw.BranchName ?? raw.branchname ?? '').trim() || null,
    GroupName: groupName,
    ChitNo: chitNo > 0 ? chitNo : null,
    PersonName: personName,
    EnrolDate: parseExcelDate(raw.EnrolDate ?? raw.enroldate),
    RunningInstNo: toNumber(raw.RunningInstNo ?? raw['R.Inst_No'] ?? raw.rinstno, 0) || null,
    PaidInst: toNumber(raw.PaidInst ?? raw['P.Inst'] ?? raw.pinst, 0) || null,
    Payable: toNumber(raw.Payable ?? raw.payable),
    Paid: toNumber(raw.Paid ?? raw.paid),
    PrevDue: toNumber(raw.PrevDue ?? raw.prevdue),
    Month0: toNumber(raw.Month0 ?? raw.month0),
    Month1: toNumber(raw.Month1 ?? raw.month1),
    Interest: toNumber(raw.Interest ?? raw.interest),
    LessCr: toNumber(raw.LessCr ?? raw.lesscr),
    TotalDue: toNumber(raw.TotalDue ?? raw.totaldue),
    EnlPos: String(raw.EnlPos ?? raw.ENLPOS ?? raw.enlpos ?? '').trim().toUpperCase() || null,
    AgentName: String(raw.AgentName ?? raw.agentname ?? '').trim() || null,
    CellNo: String(raw.CellNo ?? raw.cellno ?? '').trim() || null,
    LastReceiptDate: parseExcelDate(raw.LastReceiptDate ?? raw.lastreceiptdate),
    AreaName: String(raw.AreaName ?? raw.areaname ?? '').trim() || null,
    CollAgentName: String(raw.CollAgentName ?? raw.collagentname ?? '').trim() || null,
  };
}

/********
 * BULK UPLOAD DUES LIST
 *************************************************************/
export async function bulkUploadDuesList(
  rows: Record<string, unknown>[],
  meta: {
    fileName: string;
    branchName?: string | null;
    reportDate?: string | null;
    uploadedBy?: number | null;
    replaceBatchForBranch?: boolean;
  }
): Promise<BulkUploadDuesResult> {
  /********
   * NORMALIZE DUES INPUT
   *************************************************************/
  const normalized = rows
    .map((row) => normalizeDuesInput(row))
    .filter((row): row is DuesListInput => Boolean(row));

  if (!normalized.length) {
    throw new Error('No valid dues rows found in the uploaded sheet');
  }

  const branchName =
    meta.branchName?.trim() ||
    normalized.find((row) => row.BranchName)?.BranchName ||
    null;

  const connection = await pool.getConnection();
  let batchId = 0;
  let inserted = 0;
  let skipped = 0;
  const errors: BulkUploadDuesResult['errors'] = [];

  try {
    await connection.beginTransaction();

    if (meta.replaceBatchForBranch && branchName) {
      const [oldBatches] = await connection.query<RowDataPacket[]>(
        `SELECT BatchId FROM tblDuesListBatch WHERE BranchName = :branchName`,
        { branchName }
      );
      for (const batch of oldBatches) {
        await connection.execute(`DELETE FROM tblDuesListBatch WHERE BatchId = :batchId`, {
          batchId: batch.BatchId,
        });
      }
    }

    const totalDueAmount = normalized.reduce((sum, row) => sum + (row.TotalDue || 0), 0);

    const [batchResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO tblDuesListBatch
         (FileName, BranchName, ReportDate, TotalRecords, TotalDueAmount, UploadedBy)
       VALUES
         (:fileName, :branchName, :reportDate, :totalRecords, :totalDueAmount, :uploadedBy)`,
      {
        fileName: meta.fileName,
        branchName,
        reportDate: meta.reportDate || null,
        totalRecords: normalized.length,
        totalDueAmount,
        uploadedBy: meta.uploadedBy ?? null,
      }
    );

    batchId = batchResult.insertId;
    const chunkSize = 200;

    for (let index = 0; index < normalized.length; index += chunkSize) {
      const chunk = normalized.slice(index, index + chunkSize);
      const values: Array<string | number | null> = [];
      const placeholders = chunk
        .map((row) => {
          values.push(
            batchId,
            row.BranchName ?? null,
            row.GroupName ?? null,
            row.ChitNo ?? null,
            row.PersonName,
            row.EnrolDate ?? null,
            row.RunningInstNo ?? null,
            row.PaidInst ?? null,
            row.Payable ?? 0,
            row.Paid ?? 0,
            row.PrevDue ?? 0,
            row.Month0 ?? 0,
            row.Month1 ?? 0,
            row.Interest ?? 0,
            row.LessCr ?? 0,
            row.TotalDue ?? 0,
            row.EnlPos ?? null,
            row.AgentName ?? null,
            row.CellNo ?? null,
            row.LastReceiptDate ?? null,
            row.AreaName ?? null,
            row.CollAgentName ?? null
          );
          return '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
        })
        .join(', ');

      try {
        const [result] = await connection.execute<ResultSetHeader>(
          `INSERT INTO tblDuesList
             (BatchId, BranchName, GroupName, ChitNo, PersonName, EnrolDate, RunningInstNo, PaidInst,
              Payable, Paid, PrevDue, Month0, Month1, Interest, LessCr, TotalDue, EnlPos,
              AgentName, CellNo, LastReceiptDate, AreaName, CollAgentName)
           VALUES ${placeholders}`,
          values
        );
        inserted += result.affectedRows;
      } catch (error) {
        skipped += chunk.length;
        errors.push({
          row: index + 2,
          message: error instanceof Error ? error.message : 'Failed to insert chunk',
        });
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  skipped += normalized.length - inserted;

  return {
    batchId,
    inserted,
    skipped,
    totalDueAmount: normalized.reduce((sum, row) => sum + (row.TotalDue || 0), 0),
    errors,
  };
}

/********
 * DELETE DUES BATCH
 *************************************************************/
export async function deleteDuesBatch(batchId: number): Promise<boolean> {
  /********
   * DELETE DUES BATCH
   *************************************************************/
  const [result] = await pool.execute<ResultSetHeader>(
    `DELETE FROM tblDuesListBatch WHERE BatchId = :batchId`,
    { batchId }
  );

  /********
   * RETURN RESULT
   *************************************************************/
  return result.affectedRows > 0;
}

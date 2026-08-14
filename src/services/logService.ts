// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Log Service
// LAST EDITED : 14/08/2026
import { pool, RowDataPacket, ResultSetHeader } from '../config/db';

/********
 * LOG INPUT
 *************************************************************/
export interface LogInput {
  userId?: number | null;
  userName?: string | null;
  action: string;
  module?: string | null;
  message?: string | null;
  ipAddress?: string | null;
}

/********
 * LOG ROW
 *************************************************************/
export interface LogRow {
  LogId: number;
  UserId: number | null;
  UserName: string | null;
  Action: string;
  Module: string | null;
  Message: string | null;
  IpAddress: string | null;
  CreatedAt: Date | string;
}

type LogDataRow = LogRow & RowDataPacket;

/********
 * CREATE LOG
 *************************************************************/
export async function createLog(input: LogInput): Promise<number> {
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO tbLog (UserId, UserName, Action, Module, Message, IpAddress)
     VALUES (:userId, :userName, :action, :module, :message, :ipAddress)`,
    {
      userId: input.userId ?? null,
      userName: input.userName ?? null,
      action: input.action,
      module: input.module ?? null,
      message: input.message ?? null,
      ipAddress: input.ipAddress ?? null,
    }
  );
  return result.insertId;
}

/********
 * LIST RECENT LOGS
 *************************************************************/
export async function listRecentLogs(limit = 20): Promise<LogRow[]> {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const [rows] = await pool.query<LogDataRow[]>(
    `SELECT LogId, UserId, UserName, Action, Module, Message, IpAddress, CreatedAt
     FROM tbLog
     ORDER BY CreatedAt DESC, LogId DESC
     LIMIT ${safeLimit}`
  );
  return rows;
}

/********
 * GET DASHBOARD STATS
 *************************************************************/
export async function getDashboardStats(): Promise<{
  zones: number;
  branches: number;
  agents: number;
  staff: number;
  roles: number;
  logsToday: number;
}> {
  /********
   * GET ZONES
   *************************************************************/
  const [[zones], [branches], [agents], [staff], [roles], [logsToday]] =
    await Promise.all([
      pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS total FROM tblZone WHERE IsActive = 1`
      ),
      /********
       * GET BRANCHES
       *************************************************************/
      pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS total FROM tblBranch WHERE IsActive = 1`
      ),
      /********
       * GET AGENTS
       *************************************************************/
      pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS total FROM tblAgentMaster WHERE IsActive = 1`
      ),
      /********
       * GET USERS
       *************************************************************/
      pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS total FROM tblUser WHERE IsActive = 1`
      ),
      /********
       * GET ROLES
       *************************************************************/
      pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS total FROM tblRole WHERE IsActive = 1`
      ),
      /********
       * GET LOGS TODAY
       *************************************************************/
      pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS total FROM tbLog WHERE DATE(CreatedAt) = CURDATE()`
      ),
    ]);

  /********
   * RETURN DASHBOARD STATS
   *************************************************************/
  return {
    zones: Number(zones[0]?.total ?? 0),
    branches: Number(branches[0]?.total ?? 0),
    agents: Number(agents[0]?.total ?? 0),
    staff: Number(staff[0]?.total ?? 0),
    roles: Number(roles[0]?.total ?? 0),
    logsToday: Number(logsToday[0]?.total ?? 0),
  };
}

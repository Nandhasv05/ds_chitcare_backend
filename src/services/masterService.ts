// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Master Service
// LAST EDITED : 14/08/2026
import { pool, RowDataPacket, ResultSetHeader } from '../config/db';
import { hashPassword } from '../utils/password';

/********
 * LIST QUERY
 *************************************************************/
export interface ListQuery {
  search?: string;
  page?: number;
  pageSize?: number;
  status?: string;
  roleId?: number;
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
 * NORMALIZE PAGING
 *************************************************************/
function normalizePaging(query: ListQuery) {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 25));
  const offset = (page - 1) * pageSize;
  const search = query.search?.trim() || '';
  return { page, pageSize, offset, search };
}

/********
 * LIST ZONES
 *************************************************************/
export async function listZones(query: ListQuery): Promise<PagedResult<RowDataPacket>> {
  const { page, pageSize, offset, search } = normalizePaging(query);
  const where = search
    ? `WHERE ZoneName LIKE :search OR ZoneCode LIKE :search OR CAST(ZoneId AS CHAR) LIKE :search`
    : '';
  const params = search ? { search: `%${search}%`, limit: pageSize, offset } : { limit: pageSize, offset };

  /********
   * GET COUNT ROWS
   *************************************************************/
  const [countRows] = await pool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total FROM tblZone ${where}`,
    search ? { search: `%${search}%` } : {}
  );

  /********
   * GET ITEMS
   *************************************************************/
  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT ZoneId, ZoneCode, ZoneName, IsActive, CreatedAt
     FROM tblZone
     ${where}
     ORDER BY ZoneId ASC
     LIMIT :limit OFFSET :offset`,
    params
  );

  /********
   * RETURN PAGED RESULT
   *************************************************************/
  return { items, total: Number(countRows[0]?.total || 0), page, pageSize };
}

/********
 * LIST BRANCHES
 *************************************************************/
export async function listBranches(query: ListQuery): Promise<PagedResult<RowDataPacket>> {
  const { page, pageSize, offset, search } = normalizePaging(query);
  const where = search
    ? `WHERE b.BranchName LIKE :search
        OR b.BranchCode LIKE :search
        OR b.District LIKE :search
        OR b.Place LIKE :search
        OR b.ManagerName LIKE :search
        OR z.ZoneName LIKE :search
        OR CAST(b.BranchId AS CHAR) LIKE :search`
    : '';
  const searchParam = search ? `%${search}%` : undefined;

  /********
   * GET COUNT ROWS
   *************************************************************/
  const [countRows] = await pool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total
     FROM tblBranch b
     LEFT JOIN tblZone z ON z.ZoneId = b.ZoneId
     ${where}`,
    searchParam ? { search: searchParam } : {}
  );

  /********
   * GET ITEMS
   *************************************************************/
  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT
       b.BranchId, b.BranchCode, b.BranchName, b.District, b.Place,
       b.Mobile, b.ManagerName, b.IsActive, b.ZoneId, z.ZoneName
     FROM tblBranch b
     LEFT JOIN tblZone z ON z.ZoneId = b.ZoneId
     ${where}
     ORDER BY b.BranchId ASC
     LIMIT :limit OFFSET :offset`,
    searchParam
      ? { search: searchParam, limit: pageSize, offset }
      : { limit: pageSize, offset }
  );

  /********
   * RETURN PAGED RESULT
   *************************************************************/
  return { items, total: Number(countRows[0]?.total || 0), page, pageSize };
}

/********
 * LIST AGENTS
 *************************************************************/
export async function listAgents(query: ListQuery): Promise<PagedResult<RowDataPacket>> {
  const { page, pageSize, offset, search } = normalizePaging(query);
  const whereParts = ['a.IsActive = 1'];
  if (search) {
    whereParts.push(`(
      a.AgentName LIKE :search OR a.AgentCode LIKE :search OR a.State LIKE :search
      OR a.Place LIKE :search OR a.MobileNo LIKE :search OR a.PanCardNo LIKE :search
      OR a.BankName LIKE :search OR CAST(a.AgentId AS CHAR) LIKE :search
    )`);
  }
  const where = `WHERE ${whereParts.join(' AND ')}`;
  const searchParam = search ? `%${search}%` : undefined;

  /********
   * GET COUNT ROWS
   *************************************************************/
  const [countRows] = await pool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total FROM tblAgentMaster a ${where}`,
    searchParam ? { search: searchParam } : {}
  );

  /********
   * GET ITEMS
   *************************************************************/
  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT
       a.AgentId, a.AgentCode, a.AgentName, a.State, a.Address, a.Place,
       a.MobileNo, a.PanCardNo, a.BankName, a.BankBranchName, a.IsActive, a.BranchId
     FROM tblAgentMaster a
     ${where}
     ORDER BY a.AgentId ASC
     LIMIT :limit OFFSET :offset`,
    searchParam
      ? { search: searchParam, limit: pageSize, offset }
      : { limit: pageSize, offset }
  );

  /********
   * RETURN PAGED RESULT
   *************************************************************/
  return { items, total: Number(countRows[0]?.total || 0), page, pageSize };
}

/********
 * LIST ROLES
 *************************************************************/
export async function listRoles(query: ListQuery): Promise<PagedResult<RowDataPacket>> {
  const { page, pageSize, offset, search } = normalizePaging(query);
  const status = query.status?.toLowerCase();
  const whereParts: string[] = [];
  const params: Record<string, unknown> = { limit: pageSize, offset };

  if (search) {
    whereParts.push(`(RoleName LIKE :search OR Description LIKE :search OR CAST(RoleId AS CHAR) LIKE :search)`);
    params.search = `%${search}%`;
  }
  if (status === 'active') whereParts.push('IsActive = 1');
  if (status === 'inactive') whereParts.push('IsActive = 0');

  const where = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';
  const queryParams = params as Record<string, string | number>;

  /********
   * GET COUNT ROWS
   *************************************************************/
  const [countRows] = await pool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total FROM tblRole ${where}`,
    queryParams
  );

  /********
   * GET ITEMS
   *************************************************************/
  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT RoleId, RoleName, Description, BranchControl, ModuleAccessCount, ModuleTotal, IsActive
     FROM tblRole
     ${where}
     ORDER BY RoleId DESC
     LIMIT :limit OFFSET :offset`,
    queryParams
  );

  /********
   * RETURN PAGED RESULT
   *************************************************************/
  return { items, total: Number(countRows[0]?.total || 0), page, pageSize };
}

/********
 * LIST STAFF
 *************************************************************/
export async function listStaff(query: ListQuery): Promise<PagedResult<RowDataPacket>> {
  const { page, pageSize, offset, search } = normalizePaging(query);
  const status = query.status?.toLowerCase();
  const whereParts: string[] = [];
  const params: Record<string, unknown> = { limit: pageSize, offset };

  if (search) {
    whereParts.push(`(
      u.FullName LIKE :search OR u.Username LIKE :search OR u.Email LIKE :search
      OR u.Phone LIKE :search OR u.StaffCode LIKE :search OR r.RoleName LIKE :search
    )`);
    params.search = `%${search}%`;
  }
  if (status === 'active') whereParts.push('u.IsActive = 1');
  if (status === 'inactive') whereParts.push('u.IsActive = 0');
  if (query.roleId) {
    whereParts.push('u.RoleId = :roleId');
    params.roleId = Number(query.roleId);
  }

  const where = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';
  const queryParams = params as Record<string, string | number>;

  /********
   * GET COUNT ROWS
   *************************************************************/
  const [countRows] = await pool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total
     FROM tblUser u
     INNER JOIN tblRole r ON r.RoleId = u.RoleId
     ${where}`,
    queryParams
  );

  /********
   * GET ITEMS
   *************************************************************/
  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT
       u.UserId, u.StaffCode, u.FullName, u.Username, u.Email, u.Phone,
       u.BranchControl, u.BranchAccessCount, u.PageAccessCount, u.PageTotal,
       u.IsActive, u.RoleId, r.RoleName
     FROM tblUser u
     INNER JOIN tblRole r ON r.RoleId = u.RoleId
     ${where}
     ORDER BY u.UserId ASC
     LIMIT :limit OFFSET :offset`,
    queryParams
  );

  /********
   * RETURN PAGED RESULT
   *************************************************************/
  return { items, total: Number(countRows[0]?.total || 0), page, pageSize };
}

/********
 * TOGGLE ROLE STATUS
 *************************************************************/
export async function toggleRoleStatus(roleId: number): Promise<boolean> {
  const [result] = await pool.execute<ResultSetHeader>(
    `UPDATE tblRole SET IsActive = IF(IsActive = 1, 0, 1) WHERE RoleId = :roleId`,
    { roleId }
  );
  return result.affectedRows > 0;
}

/********
 * TOGGLE STAFF STATUS
 *************************************************************/
export async function toggleStaffStatus(userId: number): Promise<boolean> {
  const [result] = await pool.execute<ResultSetHeader>(
    `UPDATE tblUser SET IsActive = IF(IsActive = 1, 0, 1) WHERE UserId = :userId`,
    { userId }
  );
  return result.affectedRows > 0;
}

/********
 * ROLE INPUT
 *************************************************************/
export interface RoleInput {
  RoleName: string;
  Description?: string | null;
  BranchControl?: 'ALL' | 'SPECIFIC';
  ModuleAccessCount?: number;
  ModuleTotal?: number;
  IsActive?: number;
}

/********
 * STAFF INPUT
 *************************************************************/
export interface StaffInput {
  StaffCode?: string | null;
  FullName: string;
  Username?: string | null;
  Email: string;
  Phone?: string | null;
  Password?: string;
  RoleId: number;
  BranchControl?: 'ALL' | 'SPECIFIC';
  BranchAccessCount?: number;
  PageAccessCount?: number;
  PageTotal?: number;
  IsActive?: number;
}

/********
 * GET ROLE BY ID
 *************************************************************/
export async function getRoleById(roleId: number): Promise<RowDataPacket | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT RoleId, RoleName, Description, BranchControl, ModuleAccessCount, ModuleTotal, IsActive
     FROM tblRole WHERE RoleId = :roleId LIMIT 1`,
    { roleId }
  );
  return rows[0] ?? null;
}

/********
 * CREATE ROLE
 *************************************************************/
export async function createRole(input: RoleInput): Promise<number> {
  const roleName = input.RoleName?.trim();
  if (!roleName) throw new Error('Role name is required');

  /********
   * INSERT ROLE
   *************************************************************/
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO tblRole
       (RoleName, Description, BranchControl, ModuleAccessCount, ModuleTotal, IsActive)
     VALUES
       (:roleName, :description, :branchControl, :moduleAccessCount, :moduleTotal, :isActive)`,
    {
      roleName,
      description: input.Description?.trim() || null,
      branchControl: input.BranchControl === 'ALL' ? 'ALL' : 'SPECIFIC',
      moduleAccessCount: Math.max(0, Number(input.ModuleAccessCount) || 0),
      moduleTotal: Math.max(1, Number(input.ModuleTotal) || 12),
      isActive: input.IsActive === 0 ? 0 : 1,
    }
  );

  /********
   * RETURN RESULT
   *************************************************************/
  return result.insertId;
}

/********
 * UPDATE ROLE
 *************************************************************/
export async function updateRole(roleId: number, input: RoleInput): Promise<boolean> {
  const roleName = input.RoleName?.trim();
  if (!roleName) throw new Error('Role name is required');

  /********
   * UPDATE ROLE
   *************************************************************/
  const [result] = await pool.execute<ResultSetHeader>(
    `UPDATE tblRole
     SET RoleName = :roleName,
         Description = :description,
         BranchControl = :branchControl,
         ModuleAccessCount = :moduleAccessCount,
         ModuleTotal = :moduleTotal,
         IsActive = :isActive
     WHERE RoleId = :roleId`,
    {
      roleId,
      roleName,
      description: input.Description?.trim() || null,
      branchControl: input.BranchControl === 'ALL' ? 'ALL' : 'SPECIFIC',
      moduleAccessCount: Math.max(0, Number(input.ModuleAccessCount) || 0),
      moduleTotal: Math.max(1, Number(input.ModuleTotal) || 12),
      isActive: input.IsActive === 0 ? 0 : 1,
    }
  );

  /********
   * RETURN RESULT
   *************************************************************/
  return result.affectedRows > 0;
}

/********
 * DELETE ROLE
 *************************************************************/
  export async function deleteRole(roleId: number): Promise<boolean> {
  /********
   * GET STAFF ROWS
   *************************************************************/
  const [staffRows] = await pool.query<RowDataPacket[]>(
    `SELECT UserId FROM tblUser WHERE RoleId = :roleId LIMIT 1`,
    { roleId }
  );
  if (staffRows.length) {
    throw new Error('Cannot delete role while staff members are assigned to it');
  }

  /********
   * DELETE ROLE
   *************************************************************/
  const [result] = await pool.execute<ResultSetHeader>(
    `DELETE FROM tblRole WHERE RoleId = :roleId`,
    { roleId }
  );

  /********
   * RETURN RESULT
   *************************************************************/
  return result.affectedRows > 0;
}

/********
 * GET STAFF BY ID
 *************************************************************/
export async function getStaffById(userId: number): Promise<RowDataPacket | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       u.UserId, u.StaffCode, u.FullName, u.Username, u.Email, u.Phone,
       u.BranchControl, u.BranchAccessCount, u.PageAccessCount, u.PageTotal,
       u.IsActive, u.RoleId, r.RoleName
     FROM tblUser u
     INNER JOIN tblRole r ON r.RoleId = u.RoleId
     WHERE u.UserId = :userId
     LIMIT 1`,
    { userId }
  );

  /********
   * RETURN ROW
   *************************************************************/
  return rows[0] ?? null;
}

/********
 * CREATE STAFF
 *************************************************************/
export async function createStaff(input: StaffInput): Promise<number> {
  const fullName = input.FullName?.trim();
  const email = input.Email?.trim().toLowerCase();
  if (!fullName) throw new Error('Full name is required');
  if (!email) throw new Error('Email is required');
  if (!input.RoleId) throw new Error('Role is required');

  const password = input.Password?.trim() || 'Staff@123';
  const passwordHash = await hashPassword(password);

  /********
   * INSERT STAFF
   *************************************************************/
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO tblUser
       (StaffCode, FullName, Username, Email, Phone, PasswordHash, RoleId,
        BranchControl, BranchAccessCount, PageAccessCount, PageTotal, IsActive)
     VALUES
       (:staffCode, :fullName, :username, :email, :phone, :passwordHash, :roleId,
        :branchControl, :branchAccessCount, :pageAccessCount, :pageTotal, :isActive)`,
    {
      staffCode: input.StaffCode?.trim() || null,
      fullName,
      username: input.Username?.trim() || null,
      email,
      phone: input.Phone?.trim() || null,
      passwordHash,
      roleId: input.RoleId,
      branchControl: input.BranchControl === 'ALL' ? 'ALL' : 'SPECIFIC',
      branchAccessCount: Math.max(0, Number(input.BranchAccessCount) || 0),
      pageAccessCount: Math.max(0, Number(input.PageAccessCount) || 0),
      pageTotal: Math.max(1, Number(input.PageTotal) || 12),
      isActive: input.IsActive === 0 ? 0 : 1,
    }
  );

  /********
   * RETURN RESULT
   *************************************************************/
  return result.insertId;
}

/********
 * UPDATE STAFF
 *************************************************************/
export async function updateStaff(userId: number, input: StaffInput): Promise<boolean> {
  const fullName = input.FullName?.trim();
  const email = input.Email?.trim().toLowerCase();
  if (!fullName) throw new Error('Full name is required');
  if (!email) throw new Error('Email is required');
  if (!input.RoleId) throw new Error('Role is required');

  /********
   * PARAMS
   *************************************************************/
  const params: Record<string, unknown> = {
    userId,
    staffCode: input.StaffCode?.trim() || null,
    fullName,
    username: input.Username?.trim() || null,
    email,
    phone: input.Phone?.trim() || null,
    roleId: input.RoleId,
    branchControl: input.BranchControl === 'ALL' ? 'ALL' : 'SPECIFIC',
    branchAccessCount: Math.max(0, Number(input.BranchAccessCount) || 0),
    pageAccessCount: Math.max(0, Number(input.PageAccessCount) || 0),
    pageTotal: Math.max(1, Number(input.PageTotal) || 12),
    isActive: input.IsActive === 0 ? 0 : 1,
  };

  /********
   * SQL
   *************************************************************/
  let sql = `UPDATE tblUser
     SET StaffCode = :staffCode,
         FullName = :fullName,
         Username = :username,
         Email = :email,
         Phone = :phone,
         RoleId = :roleId,
         BranchControl = :branchControl,
         BranchAccessCount = :branchAccessCount,
         PageAccessCount = :pageAccessCount,
         PageTotal = :pageTotal,
         IsActive = :isActive`;

  if (input.Password?.trim()) {
    params.passwordHash = await hashPassword(input.Password.trim());
    sql += `, PasswordHash = :passwordHash`;
  }

  sql += ` WHERE UserId = :userId`;

  /********
   * UPDATE STAFF
   *************************************************************/
  const [result] = await pool.execute<ResultSetHeader>(
    sql,
    params as Record<string, string | number | null>
  );

  /********
   * RETURN RESULT
   *************************************************************/
  return result.affectedRows > 0;
}

/********
 * DELETE STAFF
 *************************************************************/
export async function deleteStaff(userId: number): Promise<boolean> {
  /********
   * DELETE STAFF
   *************************************************************/
  const [result] = await pool.execute<ResultSetHeader>(
    `DELETE FROM tblUser WHERE UserId = :userId`,
    { userId }
  );

  /********
   * RETURN RESULT
   *************************************************************/
  return result.affectedRows > 0;
}

/********
 * ROLE BULK INPUT
 *************************************************************/
export interface RoleBulkInput {
  RoleName: string;
  Description?: string | null;
  BranchControl?: 'ALL' | 'SPECIFIC' | string | null;
  ModuleAccessCount?: number | null;
  ModuleTotal?: number | null;
  IsActive?: number;
}

/********
 * STAFF BULK INPUT
 *************************************************************/
export interface StaffBulkInput {
  StaffCode?: string | null;
  FullName: string;
  Username?: string | null;
  Email: string;
  Phone?: string | null;
  RoleName: string;
  Password?: string | null;
  BranchControl?: 'ALL' | 'SPECIFIC' | string | null;
  BranchAccessCount?: number | null;
  PageAccessCount?: number | null;
  PageTotal?: number | null;
  IsActive?: number;
}

/********
 * GET ROLE ID BY NAME
 *************************************************************/
async function getRoleIdByName(roleName: string): Promise<number | null> {
  const [rows] = await pool.query<(RowDataPacket & { RoleId: number })[]>(
    `SELECT RoleId FROM tblRole WHERE RoleName = :roleName LIMIT 1`,
    { roleName: roleName.trim() }
  );

  /********
   * RETURN ROLE ID
   *************************************************************/
  return rows[0]?.RoleId ?? null;
}

/********
 * BULK UPLOAD ROLES
 *************************************************************/
export async function bulkUploadRoles(rows: RoleBulkInput[]): Promise<BulkUploadResult> {
  /********
   * INSERTED
   *************************************************************/
  let inserted = 0;
  /********
   * UPDATED
   *************************************************************/
  let updated = 0;
  /********
   * SKIPPED
   *************************************************************/
  let skipped = 0;
  /********
   * ERRORS
   *************************************************************/
  const errors: BulkUploadResult['errors'] = [];

  /********
   * LOOP THROUGH ROWS
   *************************************************************/
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const rowNumber = index + 2;
    const roleName = row.RoleName?.trim();

    /********
     * CHECK ROLE NAME
     *************************************************************/
    if (!roleName) {
      skipped += 1;
      errors.push({ row: rowNumber, message: 'RoleName is required' });
      continue;
    }

    /********
     * BRANCH CONTROL
     *************************************************************/
    const branchControl =
      String(row.BranchControl || '').toUpperCase() === 'ALL' ? 'ALL' : 'SPECIFIC';
    /********
     * PAYLOAD
     *************************************************************/
    const payload = {
      roleName,
      description: row.Description?.trim() || null,
      branchControl,
      moduleAccessCount: Math.max(0, Number(row.ModuleAccessCount) || 0),
      moduleTotal: Math.max(1, Number(row.ModuleTotal) || 12),
      isActive: row.IsActive === 0 ? 0 : 1,
    };

    /********
     * TRY TO UPDATE ROLE
     *************************************************************/
    try {
      /********
       * GET EXISTING ROLE
       *************************************************************/
      const [existing] = await pool.query<RowDataPacket[]>(
        `SELECT RoleId FROM tblRole WHERE RoleName = :roleName LIMIT 1`,
        { roleName }
      );

      /********
       * CHECK IF ROLE EXISTS
       *************************************************************/
      if (existing.length) {
        await pool.execute(
          `UPDATE tblRole
           SET Description = :description,
               BranchControl = :branchControl,
               ModuleAccessCount = :moduleAccessCount,
               ModuleTotal = :moduleTotal,
               IsActive = :isActive
           WHERE RoleName = :roleName`,
          payload
        );
        updated += 1;
      } else {
        /********
         * INSERT ROLE
         *************************************************************/
        await pool.execute(
          `INSERT INTO tblRole
             (RoleName, Description, BranchControl, ModuleAccessCount, ModuleTotal, IsActive)
           VALUES
             (:roleName, :description, :branchControl, :moduleAccessCount, :moduleTotal, :isActive)`,
          payload
        );
        inserted += 1;
      }
    } catch (error) {
      /********
       * ADD ERROR
       *************************************************************/
      skipped += 1;
      errors.push({
        row: rowNumber,
        message: error instanceof Error ? error.message : 'Failed to save role row',
      });
    }
  }

  /********
   * RETURN RESULT
   *************************************************************/
  return { inserted, updated, skipped, errors };
}

/********
 * BULK UPLOAD STAFF
 *************************************************************/
export async function bulkUploadStaff(rows: StaffBulkInput[]): Promise<BulkUploadResult> {
  /********
   * INSERTED
   *************************************************************/
  let inserted = 0;
  /********
   * UPDATED
   *************************************************************/
  let updated = 0;
  /********
   * SKIPPED
   *************************************************************/
  let skipped = 0;
  /********
   * ERRORS
   *************************************************************/
  const errors: BulkUploadResult['errors'] = [];
  const defaultPasswordHash = await hashPassword('Staff@123');

  /********
   * LOOP THROUGH ROWS
   *************************************************************/
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const rowNumber = index + 2;
    const fullName = row.FullName?.trim();
    const email = row.Email?.trim().toLowerCase();
    const roleName = row.RoleName?.trim();

    /********
     * CHECK FULL NAME, EMAIL AND ROLE NAME
     *************************************************************/
    if (!fullName || !email || !roleName) {
      skipped += 1;
      errors.push({
        row: rowNumber,
        message: 'FullName, Email and RoleName are required',
      });
      continue;
    }

    /********
     * GET ROLE ID BY NAME
     *************************************************************/
    const roleId = await getRoleIdByName(roleName);
    /********
     * CHECK IF ROLE EXISTS
     *************************************************************/
    if (!roleId) {
      skipped += 1;
      errors.push({ row: rowNumber, message: `Role "${roleName}" not found` });
      continue;
    }

    /********
     * BRANCH CONTROL
     *************************************************************/
    const branchControl =
      String(row.BranchControl || '').toUpperCase() === 'ALL' ? 'ALL' : 'SPECIFIC';
    /********
     * PAYLOAD
     *************************************************************/
    const payload = {
      staffCode: row.StaffCode?.trim() || null,
      fullName,
      username: row.Username?.trim() || null,
      email,
      phone: row.Phone?.trim() || null,
      roleId,
      branchControl,
      branchAccessCount: Math.max(0, Number(row.BranchAccessCount) || 0),
      pageAccessCount: Math.max(0, Number(row.PageAccessCount) || 0),
      pageTotal: Math.max(1, Number(row.PageTotal) || 12),
      isActive: row.IsActive === 0 ? 0 : 1,
    };

    /********
     * TRY TO UPDATE STAFF
     *************************************************************/
    try {
      /********
       * GET EXISTING STAFF
       *************************************************************/
      const [existing] = await pool.query<RowDataPacket[]>(
        `SELECT UserId FROM tblUser WHERE Email = :email LIMIT 1`,
        { email }
      );

      /********
       * CHECK IF STAFF EXISTS
       *************************************************************/
      if (existing.length) {
        await pool.execute(
          `UPDATE tblUser
           SET StaffCode = :staffCode,
               FullName = :fullName,
               Username = :username,
               Phone = :phone,
               RoleId = :roleId,
               BranchControl = :branchControl,
               BranchAccessCount = :branchAccessCount,
               PageAccessCount = :pageAccessCount,
               PageTotal = :pageTotal,
               IsActive = :isActive
           WHERE Email = :email`,
          payload
        );
        updated += 1;
      } else {
        /********
         * INSERT STAFF
         *************************************************************/
        const passwordHash = row.Password?.trim()
          ? await hashPassword(row.Password.trim())
          : defaultPasswordHash;

        await pool.execute(
          `INSERT INTO tblUser
             (StaffCode, FullName, Username, Email, Phone, PasswordHash, RoleId,
              BranchControl, BranchAccessCount, PageAccessCount, PageTotal, IsActive)
           VALUES
             (:staffCode, :fullName, :username, :email, :phone, :passwordHash, :roleId,
              :branchControl, :branchAccessCount, :pageAccessCount, :pageTotal, :isActive)`,
          { ...payload, passwordHash }
        );
        inserted += 1;
      }
    } catch (error) {
      /********
       * ADD ERROR
       *************************************************************/
      skipped += 1;
      errors.push({
        row: rowNumber,
        message: error instanceof Error ? error.message : 'Failed to save staff row',
      });
    }
  }

  /********
   * RETURN RESULT
   *************************************************************/
  return { inserted, updated, skipped, errors };
}

/********
 * BRANCH BULK INPUT
 *************************************************************/
export interface BranchBulkInput {
  BranchId?: number | null;
  BranchCode: string;
  BranchName: string;
  District?: string | null;
  Place?: string | null;
  Mobile?: string | null;
  ManagerName?: string | null;
  ZoneId?: number | null;
  IsActive?: number;
}

/********
 * BULK UPLOAD RESULT
 *************************************************************/
export interface BulkUploadResult {
  inserted: number;
  updated: number;
  skipped: number;
  errors: Array<{ row: number; message: string }>;
}

/********
 * ZONE EXISTS
 *************************************************************/
async function zoneExists(zoneId: number): Promise<boolean> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT ZoneId FROM tblZone WHERE ZoneId = :zoneId LIMIT 1`,
    { zoneId }
  );
  return rows.length > 0;
}

/********
 * BULK UPLOAD BRANCHES
 *************************************************************/
export async function bulkUploadBranches(
  rows: BranchBulkInput[]
): Promise<BulkUploadResult> {
  /********
   * INSERTED
   *************************************************************/
  let inserted = 0;
  /********
   * UPDATED
   *************************************************************/
  let updated = 0;
  /********
   * SKIPPED
   *************************************************************/
  let skipped = 0;
  /********
   * ERRORS
   *************************************************************/
  const errors: BulkUploadResult['errors'] = [];

  /********
   * LOOP THROUGH ROWS
   *************************************************************/
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const rowNumber = index + 2;
    const branchCode = row.BranchCode?.trim();
    const branchName = row.BranchName?.trim();

    /********
     * CHECK BRANCH CODE AND BRANCH NAME
     *************************************************************/
    if (!branchCode || !branchName) {
      skipped += 1;
      errors.push({
        row: rowNumber,
        message: 'BranchCode and BranchName are required',
      });
      continue;
    }

    /********
     * ZONE ID
     *************************************************************/
    let zoneId = row.ZoneId ?? null;
    if (zoneId != null) {
      /********
       * CHECK IF ZONE EXISTS
       *************************************************************/
      const validZone = await zoneExists(zoneId);
      if (!validZone) {
        zoneId = null;
      }
    }

    /********
     * IS ACTIVE
     *************************************************************/
    const isActive = row.IsActive === 0 ? 0 : 1;
    const requestedBranchId =
      row.BranchId != null && Number.isFinite(row.BranchId) && row.BranchId > 0
        ? Number(row.BranchId)
        : null;

    /********
     * PAYLOAD
     *************************************************************/
    const payload = {
      branchCode,
      branchName,
      district: row.District?.trim() || null,
      place: row.Place?.trim() || null,
      mobile: row.Mobile?.trim() || null,
      managerName: row.ManagerName?.trim() || null,
      zoneId,
      isActive,
      branchId: requestedBranchId,
    };

    try {
      /********
       * GET EXISTING BRANCH BY CODE
       *************************************************************/
      const [existingByCode] = await pool.query<RowDataPacket[]>(
        `SELECT BranchId FROM tblBranch WHERE BranchCode = :branchCode LIMIT 1`,
        { branchCode }
      );

      /********
       * GET EXISTING BRANCH BY ID
       *************************************************************/
      const [existingById] =
        requestedBranchId != null
          ? await pool.query<RowDataPacket[]>(
              `SELECT BranchId FROM tblBranch WHERE BranchId = :branchId LIMIT 1`,
              { branchId: requestedBranchId }
            )
          : [[]];

      /********
       * CHECK IF BRANCH EXISTS
       *************************************************************/
      if (existingByCode.length) {
        /********
         * UPDATE BRANCH
         *************************************************************/
        await pool.execute(
          `UPDATE tblBranch
           SET BranchName = :branchName,
               District = :district,
               Place = :place,
               Mobile = :mobile,
               ManagerName = :managerName,
               ZoneId = :zoneId,
               IsActive = :isActive
           WHERE BranchCode = :branchCode`,
          payload
        );
        updated += 1;
      } else if (existingById.length) {
        /********
         * UPDATE BRANCH
         *************************************************************/
        await pool.execute(
          `UPDATE tblBranch
           SET BranchCode = :branchCode,
               BranchName = :branchName,
               District = :district,
               Place = :place,
               Mobile = :mobile,
               ManagerName = :managerName,
               ZoneId = :zoneId,
               IsActive = :isActive
           WHERE BranchId = :branchId`,
          payload
        );
        updated += 1;
      } else if (requestedBranchId != null) {
        /********
         * INSERT BRANCH
         *************************************************************/
        await pool.execute(
          `INSERT INTO tblBranch
             (BranchId, BranchCode, BranchName, District, Place, Mobile, ManagerName, ZoneId, IsActive)
           VALUES
             (:branchId, :branchCode, :branchName, :district, :place, :mobile, :managerName, :zoneId, :isActive)`,
          payload
        );
        inserted += 1;
      } else {
        /********
         * INSERT BRANCH
         *************************************************************/
        await pool.execute(
          `INSERT INTO tblBranch
             (BranchCode, BranchName, District, Place, Mobile, ManagerName, ZoneId, IsActive)
           VALUES
             (:branchCode, :branchName, :district, :place, :mobile, :managerName, :zoneId, :isActive)`,
          payload
        );
        inserted += 1;
      }
    } catch (error) {
      /********
       * ADD ERROR
       *************************************************************/
      skipped += 1;
      errors.push({
        row: rowNumber,
        message:
          error instanceof Error ? error.message : 'Failed to save branch row',
      });
    }
  }

  /********
   * RETURN RESULT
   *************************************************************/
  return { inserted, updated, skipped, errors };
}

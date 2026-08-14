// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Auth Service
// LAST EDITED : 14/08/2026
import { pool, RowDataPacket, ResultSetHeader } from '../config/db';
import { hashPassword, comparePassword, isBcryptHash } from '../utils/password';
import { encodeToken } from '../utils/jwt';
import { SafeUser, User } from '../types';
import { createLog } from './logService';

type UserRow = User & RowDataPacket;

/********
 * TO SAFE USER
 *************************************************************/
function toSafeUser(user: User): SafeUser {
  return {
    id: user.UserId,
    fullName: user.FullName,
    email: user.Email,
    role: user.RoleName,
    branchId: user.BranchId,
    branchName: user.BranchName ?? null,
  };
}

/********
 * FIND USER BY EMAIL
 *************************************************************/
async function findUserByEmail(email: string): Promise<User | null> {
  const [rows] = await pool.query<UserRow[]>(
    `SELECT u.*, r.RoleName, b.BranchName
     FROM tblUser u
     INNER JOIN tblRole r ON r.RoleId = u.RoleId
     LEFT JOIN tblBranch b ON b.BranchId = u.BranchId
     WHERE u.Email = :email
     LIMIT 1`,
    { email }
  );
  return rows[0] ?? null;
}

/********
 * FIND USER BY PHONE
 *************************************************************/
async function findUserByPhone(phone: string): Promise<User | null> {
  const digits = phone.replace(/\D/g, '');
  const normalized =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith('0')
        ? digits.slice(1)
        : digits;

  const [rows] = await pool.query<UserRow[]>(
    `SELECT u.*, r.RoleName, b.BranchName
     FROM tblUser u
     INNER JOIN tblRole r ON r.RoleId = u.RoleId
     LEFT JOIN tblBranch b ON b.BranchId = u.BranchId
     WHERE RIGHT(
       REPLACE(REPLACE(REPLACE(IFNULL(u.Phone, ''), ' ', ''), '-', ''), '+', ''),
       10
     ) = :phone
     LIMIT 1`,
    { phone: normalized }
  );
  return rows[0] ?? null;
}

/********
 * FIND USER BY ID
 *************************************************************/
async function findUserById(userId: number): Promise<User | null> {
  const [rows] = await pool.query<UserRow[]>(
    `SELECT u.*, r.RoleName, b.BranchName
     FROM tblUser u
     INNER JOIN tblRole r ON r.RoleId = u.RoleId
     LEFT JOIN tblBranch b ON b.BranchId = u.BranchId
     WHERE u.UserId = :userId AND u.IsActive = 1
     LIMIT 1`,
    { userId }
  );
  return rows[0] ?? null;
}

/********
 * GET ROLE ID BY NAME
 *************************************************************/
async function getRoleIdByName(roleName: string): Promise<number> {
  const [rows] = await pool.query<(RowDataPacket & { RoleId: number })[]>(
    `SELECT RoleId FROM tblRole WHERE RoleName = :roleName AND IsActive = 1 LIMIT 1`,
    { roleName }
  );
  if (!rows[0]) {
    throw new Error(`Role "${roleName}" not found`);
  }
  return rows[0].RoleId;
}

/********
 * REGISTER USER
 *************************************************************/
export async function registerUser(
  fullName: string,
  email: string,
  password: string,
  ipAddress?: string | null
): Promise<{ user: SafeUser; token: string }> {
  const existing = await findUserByEmail(email);
  if (existing) {
    throw new Error('Email already registered');
  }

  const passwordHash = await hashPassword(password);
  const roleId = await getRoleIdByName('user');

  /********
   * INSERT USER
   *************************************************************/
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO tblUser (FullName, Email, PasswordHash, RoleId, IsActive)
     VALUES (:fullName, :email, :passwordHash, :roleId, 1)`,
    { fullName, email, passwordHash, roleId }
  );

  /********
   * FIND USER BY ID
   *************************************************************/
  const user = await findUserById(result.insertId);
  if (!user) {
    throw new Error('Failed to create user');
  }

  /********
   * TO SAFE USER
   *************************************************************/
  const safeUser = toSafeUser(user);
  const token = encodeToken({
    userId: safeUser.id,
    email: safeUser.email,
    role: safeUser.role,
  });

  /********
   * CREATE LOG
   *************************************************************/
  try {
    await createLog({
      userId: safeUser.id,
      userName: safeUser.fullName,
      action: 'REGISTER',
      module: 'Auth',
      message: `User registered: ${safeUser.email}`,
      ipAddress: ipAddress ?? null,
    });
    } catch (error) {
    /********
     * LOG ERROR
     *************************************************************/
    console.error('Failed to create log:', error);
  }

  return { user: safeUser, token };
}

/********
 * LOGIN USER
 *************************************************************/
export async function loginUser(
  phone: string,
  password: string,
  ipAddress?: string | null
): Promise<{ user: SafeUser; token: string }> {
  /********
   * FIND USER BY PHONE
   *************************************************************/
  const user = await findUserByPhone(phone);
  if (!user || !user.IsActive) {
    throw new Error('Invalid phone number or password');
  }

  /********
   * COMPARE PASSWORD
   *************************************************************/
  const isMatch = await comparePassword(password, user.PasswordHash);
  if (!isMatch) {
    throw new Error('Invalid phone number or password');
  }

  /********
   * HASH PASSWORD
   *************************************************************/
  if (!isBcryptHash(user.PasswordHash)) {
    const passwordHash = await hashPassword(password);
    /********
     * UPDATE USER PASSWORD
     *************************************************************/
    await pool.execute(
      `UPDATE tblUser SET PasswordHash = :passwordHash WHERE UserId = :userId`,
      { passwordHash, userId: user.UserId }
    );
  }

  /********
   * TO SAFE USER
   *************************************************************/
  const safeUser = toSafeUser(user);
  const token = encodeToken({
    userId: safeUser.id,
    email: safeUser.email,
    role: safeUser.role,
  });

  /********
   * CREATE LOG
   *************************************************************/
  try {
    await createLog({
      userId: safeUser.id,
      userName: safeUser.fullName,
      action: 'LOGIN',
      module: 'Auth',
      message: `User signed in with phone: ${user.Phone || phone}`,
      ipAddress: ipAddress ?? null,
    });
  } catch {
    /********
     * LOG ERROR
     *************************************************************/
    // Do not block auth if logging fails (e.g. table not migrated yet)
  }

  return { user: safeUser, token };
}

/********
 * GET USER BY ID
 *************************************************************/
export async function getUserById(userId: number): Promise<SafeUser | null> {
  const user = await findUserById(userId);
  return user ? toSafeUser(user) : null;
}

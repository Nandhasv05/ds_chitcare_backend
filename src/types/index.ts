// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Types
// LAST EDITED : 14/08/2026   
export type UserRole = 'admin' | 'user' | string;

/********
 * USER
 *************************************************************/
export interface User {
  UserId: number;
  FullName: string;
  Email: string;
  Phone?: string | null;
  Username?: string | null;
  PasswordHash: string;
  RoleId: number;
  RoleName: UserRole;
  BranchId: number | null;
  BranchName?: string | null;
  IsActive: number | boolean;
  CreatedAt: Date;
  UpdatedAt: Date;
}

/********
 * SAFE USER
 *************************************************************/
export interface SafeUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  branchId: number | null;
  branchName: string | null;
}

/********
 * JWT PAYLOAD
 *************************************************************/
export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
}

/********
 * AUTH REQUEST BODY
 *************************************************************/
export interface AuthRequestBody {
  fullName?: string;
  email: string;
  password: string;
}

/********
 * GLOBAL
 *************************************************************/
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

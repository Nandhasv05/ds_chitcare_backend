// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Password
// LAST EDITED : 14/08/2026   
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/********
 * HASH PASSWORD
 *************************************************************/
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/********
 * IS BCrypt HASH
 *************************************************************/
export function isBcryptHash(value: string | null | undefined): boolean {
  return Boolean(value && /^\$2[aby]\$\d{2}\$/.test(value));
}

/********
 * COMPARE PASSWORD
 *************************************************************/
export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  if (!hash) return false;
  if (isBcryptHash(hash)) {
    return bcrypt.compare(password, hash);
  }
  /********
   * RETURN RESULT
   *************************************************************/
  return password === hash;
}

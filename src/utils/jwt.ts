// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : JWT
// LAST EDITED : 14/08/2026   
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_dev_secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/********
 * ENCODE TOKEN
 *************************************************************/
export function encodeToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

/********
 * DECODE TOKEN
 *************************************************************/
export function decodeToken(token: string): JwtPayload {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch (error) {
    throw new Error('Invalid token');
  }
}

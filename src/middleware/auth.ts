// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Auth Middleware
// LAST EDITED : 14/08/2026
import { Request, Response, NextFunction } from 'express';
import { decodeToken } from '../utils/jwt';

/********
 * AUTHENTICATE MIDDLEWARE
 *************************************************************/
export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Access token required' });
    return;
  }

  const token = header.slice(7);

  try {
    req.user = decodeToken(token);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}

/********
 * AUTHORIZE MIDDLEWARE
 *************************************************************/
export function authorize(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }
    if (roles.length > 0 && !roles.includes(req.user.role)) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    next();
  };
}

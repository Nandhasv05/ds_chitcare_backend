// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Error Handler Middleware
// LAST EDITED : 14/08/2026
import { Request, Response, NextFunction } from 'express';

/********
 * ERROR HANDLER MIDDLEWARE
 *************************************************************/
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error(err);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
}

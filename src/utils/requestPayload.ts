// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Request Payload
// LAST EDITED : 14/08/2026   
import { Request } from 'express';

/********
 * REQUEST PAYLOAD
 *************************************************************/
export function requestPayload(req: Request): Record<string, unknown> {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body) && Object.keys(req.body).length > 0) {
    return req.body as Record<string, unknown>;
  }
  return (req.query || {}) as Record<string, unknown>;
}

/********
 * PAYLOAD STRING
 *************************************************************/
export function payloadString(source: Record<string, unknown>, key: string, fallback = ''): string {
  const value = source[key];
  return typeof value === 'string' ? value : fallback;
}

/********
 * PAYLOAD NUMBER
 *************************************************************/
export function payloadNumber(source: Record<string, unknown>, key: string): number | undefined {
  const value = source[key];
  if (value === undefined || value === null || value === '') return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}
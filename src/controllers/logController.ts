// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Log Controller
// LAST EDITED : 14/08/2026
import { Request, Response } from 'express';
import * as logService from '../services/logService';
import { payloadNumber, requestPayload } from '../utils/requestPayload';

/***************************GET RECENT LOGS**********************************/
export async function getRecentLogs(req: Request, res: Response): Promise<void> {
  try {
    const limit = payloadNumber(requestPayload(req), 'limit') || 20;
    const data = await logService.listRecentLogs(limit);
    res.json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load logs';
    res.status(500).json({ success: false, message });
  }
}

/***************************GET DASHBOARD**********************************/
export async function getDashboard(req: Request, res: Response): Promise<void> {
  try {
    const limit = payloadNumber(requestPayload(req), 'limit') || 15;
    const [stats, recentLogs] = await Promise.all([
      logService.getDashboardStats(),
      logService.listRecentLogs(limit),
    ]);
    res.json({ success: true, data: { stats, recentLogs } });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to load dashboard';
    res.status(500).json({ success: false, message });
  }
}

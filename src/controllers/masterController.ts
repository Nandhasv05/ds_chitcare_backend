// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Master Controller
// LAST EDITED : 14/08/2026
import { Request, Response } from 'express';
import * as masterService from '../services/masterService';
import { payloadNumber, payloadString, requestPayload } from '../utils/requestPayload';

/***************************PARSE LIST QUERY**********************************/
function parseListQuery(req: Request) {
  const source = requestPayload(req);
  return {
    search: payloadString(source, 'search'),
    page: payloadNumber(source, 'page') || 1,
    pageSize: payloadNumber(source, 'pageSize') || 25,
    status: payloadString(source, 'status'),
    roleId: payloadNumber(source, 'roleId'),
  };
}

/***************************GET ZONES**********************************/
export async function getZones(req: Request, res: Response): Promise<void> {
  try {
    const data = await masterService.listZones(parseListQuery(req));
    res.json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load zones';
    res.status(500).json({ success: false, message });
  }
}

/***************************GET BRANCHES**********************************/
export async function getBranches(req: Request, res: Response): Promise<void> {
  try {
    const data = await masterService.listBranches(parseListQuery(req));
    res.json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load branches';
    res.status(500).json({ success: false, message });
  }
}

/***************************GET AGENTS**********************************/
export async function getAgents(req: Request, res: Response): Promise<void> {
  try {
    const data = await masterService.listAgents(parseListQuery(req));
    res.json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load agents';
    res.status(500).json({ success: false, message });
  }
}

/***************************GET ROLES**********************************/
export async function getRoles(req: Request, res: Response): Promise<void> {
  try {
    const data = await masterService.listRoles(parseListQuery(req));
    res.json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load roles';
    res.status(500).json({ success: false, message });
  }
}

/***************************GET STAFF**********************************/
export async function getStaff(req: Request, res: Response): Promise<void> {
  try {
    const data = await masterService.listStaff(parseListQuery(req));
    res.json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load staff';
    res.status(500).json({ success: false, message });
  }
}

/***************************TOGGLE ROLE**********************************/
export async function toggleRole(req: Request, res: Response): Promise<void> {
  try {
    const roleId = Number(req.params.id);
    const ok = await masterService.toggleRoleStatus(roleId);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Role not found' });
      return;
    }
    res.json({ success: true, message: 'Role status updated' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update role';
    res.status(500).json({ success: false, message });
  }
}

/***************************TOGGLE STAFF**********************************/
export async function toggleStaff(req: Request, res: Response): Promise<void> {
  try {
    const userId = Number(req.params.id);
    const ok = await masterService.toggleStaffStatus(userId);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Staff not found' });
      return;
    }
    res.json({ success: true, message: 'Staff status updated' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update staff';
    res.status(500).json({ success: false, message });
  }
}

/***************************BULK UPLOAD BRANCHES**********************************/
export async function bulkUploadBranches(req: Request, res: Response): Promise<void> {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (!rows.length) {
      res.status(400).json({ success: false, message: 'No rows provided for upload' });
      return;
    }

    const data = await masterService.bulkUploadBranches(rows);
    res.json({
      success: true,
      message: `Upload complete: ${data.inserted} added, ${data.updated} updated, ${data.skipped} skipped`,
      data,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Bulk upload failed';
    res.status(500).json({ success: false, message });
  }
}

/***************************CREATE ROLE**********************************/
export async function createRole(req: Request, res: Response): Promise<void> {
  try {
    const roleId = await masterService.createRole(req.body);
    const role = await masterService.getRoleById(roleId);
    res.status(201).json({ success: true, data: role, message: 'Role created' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create role';
    res.status(400).json({ success: false, message });
  }
}

/***************************UPDATE ROLE**********************************/
export async function updateRole(req: Request, res: Response): Promise<void> {
  try {
    const roleId = Number(req.params.id);
    const ok = await masterService.updateRole(roleId, req.body);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Role not found' });
      return;
    }
    const role = await masterService.getRoleById(roleId);
    res.json({ success: true, data: role, message: 'Role updated' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update role';
    res.status(400).json({ success: false, message });
  }
}

/***************************DELETE ROLE**********************************/
export async function deleteRole(req: Request, res: Response): Promise<void> {
  try {
    const roleId = Number(req.params.id);
    const ok = await masterService.deleteRole(roleId);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Role not found' });
      return;
    }
    res.json({ success: true, message: 'Role deleted' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete role';
    res.status(400).json({ success: false, message });
  }
}

/***************************BULK UPLOAD ROLES**********************************/
export async function bulkUploadRoles(req: Request, res: Response): Promise<void> {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (!rows.length) {
      res.status(400).json({ success: false, message: 'No rows provided for upload' });
      return;
    }

    const data = await masterService.bulkUploadRoles(rows);
    res.json({
      success: true,
      message: `Upload complete: ${data.inserted} added, ${data.updated} updated, ${data.skipped} skipped`,
      data,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Bulk upload failed';
    res.status(500).json({ success: false, message });
  }
}

/***************************CREATE STAFF**********************************/
export async function createStaff(req: Request, res: Response): Promise<void> {
  try {
    const userId = await masterService.createStaff(req.body);
    const staff = await masterService.getStaffById(userId);
    res.status(201).json({ success: true, data: staff, message: 'Staff created' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create staff';
    res.status(400).json({ success: false, message });
  }
}

/***************************UPDATE STAFF**********************************/
export async function updateStaff(req: Request, res: Response): Promise<void> {
  try {
    const userId = Number(req.params.id);
    const ok = await masterService.updateStaff(userId, req.body);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Staff not found' });
      return;
    }
    const staff = await masterService.getStaffById(userId);
    res.json({ success: true, data: staff, message: 'Staff updated' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update staff';
    res.status(400).json({ success: false, message });
  }
}

/***************************DELETE STAFF**********************************/
export async function deleteStaff(req: Request, res: Response): Promise<void> {
  try {
    const userId = Number(req.params.id);
    const ok = await masterService.deleteStaff(userId);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Staff not found' });
      return;
    }
    res.json({ success: true, message: 'Staff deleted' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete staff';
    res.status(400).json({ success: false, message });
  }
}

/***************************BULK UPLOAD STAFF**********************************/
export async function bulkUploadStaff(req: Request, res: Response): Promise<void> {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (!rows.length) {
      res.status(400).json({ success: false, message: 'No rows provided for upload' });
      return;
    }

    const data = await masterService.bulkUploadStaff(rows);
    res.json({
      success: true,
      message: `Upload complete: ${data.inserted} added, ${data.updated} updated, ${data.skipped} skipped`,
      data,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Bulk upload failed';
    res.status(500).json({ success: false, message });
  }
}

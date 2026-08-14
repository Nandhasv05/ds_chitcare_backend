// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Master Routes
// LAST EDITED : 14/08/2026
import { Router } from 'express';
import * as masterController from '../controllers/masterController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

/***************************GET ZONES DETAILS**********************************/
router.post('/zones', masterController.getZones);

/***************************GET BRANCHES DETAILS**********************************/
router.post('/branches', masterController.getBranches);

/***************************GET AGENTS DETAILS**********************************/
router.post('/agents', masterController.getAgents);

/***************************GET ROLES DETAILS**********************************/
router.post('/roles/list', masterController.getRoles);

/***************************GET STAFF DETAILS**********************************/
router.post('/staff/list', masterController.getStaff);

/***************************BULK UPLOAD BRANCHES**********************************/
router.post('/branches/bulk-upload', masterController.bulkUploadBranches);

/***************************BULK UPLOAD ROLES**********************************/
router.post('/roles/bulk-upload', masterController.bulkUploadRoles);
router.post('/staff/bulk-upload', masterController.bulkUploadStaff);

/***************************CREATE ROLE**********************************/
router.post('/roles', masterController.createRole);

/***************************UPDATE ROLE**********************************/
router.put('/roles/:id', masterController.updateRole);

/***************************DELETE ROLE**********************************/
router.delete('/roles/:id', masterController.deleteRole);

/***************************CREATE STAFF**********************************/
router.post('/staff', masterController.createStaff);

/***************************UPDATE STAFF**********************************/
router.put('/staff/:id', masterController.updateStaff);

/***************************DELETE STAFF**********************************/
router.delete('/staff/:id', masterController.deleteStaff);

/***************************TOGGLE ROLE**********************************/
router.post('/roles/:id/toggle', masterController.toggleRole);

/***************************TOGGLE STAFF**********************************/
router.post('/staff/:id/toggle', masterController.toggleStaff);

export default router;

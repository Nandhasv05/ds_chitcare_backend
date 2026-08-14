// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Report Routes
// LAST EDITED : 14/08/2026
import { Router } from 'express';
import * as reportController from '../controllers/reportController';
import * as reportBuilderController from '../controllers/reportBuilderController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

/***************************GET SCHEMA**********************************/
router.post('/builder/schema', reportBuilderController.getSchema);

/***************************GET COLUMNS**********************************/
router.post('/builder/columns', reportBuilderController.getColumns);

/***************************PREVIEW**********************************/
router.post('/builder/preview', reportBuilderController.preview);

/***************************EXPORT PDF**********************************/
router.post('/builder/export-pdf', reportBuilderController.exportPdf);

/***************************EXPORT EXCEL**********************************/
router.post('/builder/export-excel', reportBuilderController.exportExcel);

/***************************GET DUES LIST REPORT**********************************/
router.post('/dues-list/report', reportController.getDuesListReport);

/***************************DOWNLOAD DUES LIST**********************************/
router.post('/dues-list/report/pdf', reportController.downloadDuesList);

/***************************GET BRANCH BUSINESS**********************************/
router.post('/branch-business/report', reportController.getBranchBusiness);

/***************************DOWNLOAD BRANCH BUSINESS**********************************/
router.post('/branch-business/report/pdf', reportController.downloadBranchBusiness);

export default router;

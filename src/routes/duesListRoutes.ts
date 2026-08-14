// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Dues List Routes
// LAST EDITED : 14/08/2026
import { Router } from 'express';
import * as duesListController from '../controllers/duesListController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

/********
 * GET BATCHES
 *************************************************************/
router.post('/batches', duesListController.getBatches);

/********
 * GET DUES
 *************************************************************/
router.post('/', duesListController.getDues);

/********
 * BULK UPLOAD
 *************************************************************/
router.post('/bulk-upload', duesListController.bulkUpload);

/********
 * REMOVE BATCH
 *************************************************************/
router.delete('/batches/:id', duesListController.removeBatch);

export default router;

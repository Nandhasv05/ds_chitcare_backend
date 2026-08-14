// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Log Routes
// LAST EDITED : 14/08/2026
import { Router } from 'express';
import * as logController from '../controllers/logController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

/********
 * GET RECENT LOGS
 *************************************************************/
router.post('/recent', logController.getRecentLogs);
router.post('/dashboard', logController.getDashboard);

export default router;

// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Routes
// LAST EDITED : 14/08/2026
import { Router } from 'express';
import authRoutes from './authRoutes';
import masterRoutes from './masterRoutes';
import duesListRoutes from './duesListRoutes';
import logRoutes from './logRoutes';
import reportRoutes from './reportRoutes';

const router = Router();

/********
 * HEALTH
 *************************************************************/
router.get('/health', (_req, res) => {
  res.json({ success: true, message: 'DsChitFund API is running' });
});

/********
 * AUTH
 *************************************************************/
router.use('/auth', authRoutes);
router.use('/masters', masterRoutes);

/********
 * DUES LIST
 *************************************************************/
router.use('/operations/dues-list', duesListRoutes);

/********
 * LOGS
 *************************************************************/
router.use('/logs', logRoutes);

/********
 * REPORTS
 *************************************************************/
router.use('/reports', reportRoutes);

export default router;

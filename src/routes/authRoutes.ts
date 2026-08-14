// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Auth Routes
// LAST EDITED : 14/08/2026
import { Router } from 'express';
import * as authController from '../controllers/authController';
import { authenticate } from '../middleware/auth';

const router = Router();

/********
 * REGISTER
 *************************************************************/
router.post('/register', authController.register);

/********
 * LOGIN
 *************************************************************/
router.post('/login', authController.login);
router.post('/me', authenticate, authController.me);

export default router;

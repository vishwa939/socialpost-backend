import express from 'express';
import { protect } from '../../shared/middleware/auth.middleware.js';
import { authLimiter } from '../../shared/middleware/security.middleware.js';
import * as authController from './auth.controller.js';

const router = express.Router();

router.post('/signup', authLimiter, authController.signup);
router.post('/login', authLimiter, authController.login);
router.get('/me', protect, authController.getMe);

export default router;

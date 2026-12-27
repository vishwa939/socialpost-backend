import express from 'express';
import { protect } from '../../shared/middleware/auth.middleware.js';
import { writeLimiter } from '../../shared/middleware/security.middleware.js';
import * as userController from './user.controller.js';

const router = express.Router();

router.patch('/me/bio', protect, writeLimiter, userController.updateBio);
router.get('/:username', protect, userController.getProfile);

export default router;

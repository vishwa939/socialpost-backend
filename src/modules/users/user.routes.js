import express from 'express';
import { protect } from '../../shared/middleware/auth.middleware.js';
import { writeLimiter } from '../../shared/middleware/security.middleware.js';
import {
  uploadSingleImage,
  verifyImageMagicBytes,
} from '../../shared/middleware/upload.middleware.js';
import * as userController from './user.controller.js';

const router = express.Router();

router.patch('/me/profile', protect, writeLimiter, userController.updateProfile);
router.patch('/me/bio', protect, writeLimiter, userController.updateBio);
router.patch(
  '/me/avatar',
  protect,
  writeLimiter,
  uploadSingleImage,
  verifyImageMagicBytes,
  userController.updateAvatar
);
router.delete('/me/avatar', protect, writeLimiter, userController.removeAvatar);
router.get('/:username', protect, userController.getProfile);

export default router;

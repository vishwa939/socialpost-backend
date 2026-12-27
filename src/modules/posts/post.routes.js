import express from 'express';
import { protect } from '../../shared/middleware/auth.middleware.js';
import {
  uploadSingleImage,
  verifyImageMagicBytes,
} from '../../shared/middleware/upload.middleware.js';
import {
  writeLimiter,
  validateObjectId,
} from '../../shared/middleware/security.middleware.js';
import * as postController from './post.controller.js';

const router = express.Router();

// Auth-first: all feed and post endpoints require a valid JWT
router.get('/', protect, postController.getFeed);
router.post(
  '/',
  protect,
  writeLimiter,
  uploadSingleImage,
  verifyImageMagicBytes,
  postController.createPost
);
router.patch('/:id', protect, writeLimiter, validateObjectId('id'), postController.updatePost);
router.delete('/:id', protect, writeLimiter, validateObjectId('id'), postController.deletePost);
router.patch('/:id/like', protect, writeLimiter, validateObjectId('id'), postController.toggleLike);
router.patch('/:id/save', protect, writeLimiter, validateObjectId('id'), postController.toggleSave);
router.post('/:id/comments', protect, writeLimiter, validateObjectId('id'), postController.addComment);
router.delete(
  '/:id/comments/:commentId',
  protect,
  writeLimiter,
  validateObjectId('id', 'commentId'),
  postController.deleteComment
);

export default router;

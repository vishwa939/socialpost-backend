import express from 'express';
import { protect, optionalAuth } from '../../shared/middleware/auth.middleware.js';
import { uploadSingleImage } from '../../shared/middleware/upload.middleware.js';
import * as postController from './post.controller.js';

const router = express.Router();

router.get('/', optionalAuth, postController.getFeed);
router.post('/', protect, uploadSingleImage, postController.createPost);
router.patch('/:id', protect, postController.updatePost);
router.delete('/:id', protect, postController.deletePost);
router.patch('/:id/like', protect, postController.toggleLike);
router.post('/:id/comments', protect, postController.addComment);
router.delete('/:id/comments/:commentId', protect, postController.deleteComment);

export default router;

import asyncHandler from '../../shared/utils/asyncHandler.js';
import ApiError from '../../shared/utils/ApiError.js';
import Post from './post.model.js';
import {
  validateCreatePost,
  validateUpdatePost,
  validateComment,
} from './post.validation.js';
import * as postService from './post.service.js';

export const getFeed = asyncHandler(async (req, res) => {
  const { page, limit, filter, search } = req.query;
  const data = await postService.getFeed({
    page,
    limit,
    filter,
    search,
    currentUser: req.user || null,
  });

  res.status(200).json({
    success: true,
    ...data,
  });
});

export const createPost = asyncHandler(async (req, res) => {
  const { text } = validateCreatePost({
    text: req.body?.text,
    file: req.file,
  });

  const post = await postService.createPost({
    user: req.user,
    text,
    file: req.file,
  });

  res.status(201).json({
    success: true,
    post,
  });
});

export const updatePost = asyncHandler(async (req, res) => {
  const existing = await Post.findById(req.params.id).select('image author');
  if (!existing) {
    throw new ApiError(404, 'Post not found.');
  }

  if (existing.author.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only edit your own posts.');
  }

  const { text } = validateUpdatePost({
    text: req.body?.text,
    existingImage: existing.image,
  });

  const post = await postService.updatePost({
    postId: req.params.id,
    user: req.user,
    text,
  });

  res.status(200).json({
    success: true,
    post,
  });
});

export const deletePost = asyncHandler(async (req, res) => {
  const data = await postService.deletePost({
    postId: req.params.id,
    user: req.user,
  });

  res.status(200).json({
    success: true,
    ...data,
  });
});

export const toggleLike = asyncHandler(async (req, res) => {
  const data = await postService.toggleLike({
    postId: req.params.id,
    user: req.user,
  });

  res.status(200).json({
    success: true,
    ...data,
  });
});

export const addComment = asyncHandler(async (req, res) => {
  const { text } = validateComment(req.body || {});
  const data = await postService.addComment({
    postId: req.params.id,
    user: req.user,
    text,
  });

  res.status(201).json({
    success: true,
    ...data,
  });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const data = await postService.deleteComment({
    postId: req.params.id,
    commentId: req.params.commentId,
    user: req.user,
  });

  res.status(200).json({
    success: true,
    ...data,
  });
});

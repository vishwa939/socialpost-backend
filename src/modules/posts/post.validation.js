import ApiError from '../../shared/utils/ApiError.js';
import { removeImageFile } from '../../shared/middleware/upload.middleware.js';

const MAX_POST_TEXT_LENGTH = 1000;
const MAX_COMMENT_LENGTH = 500;

export function validateCreatePost({ text, file }) {
  const cleanText = typeof text === 'string' ? text.trim() : '';

  if (cleanText.length > MAX_POST_TEXT_LENGTH) {
    if (file) removeImageFile(file.path);
    throw new ApiError(
      400,
      `Post text cannot exceed ${MAX_POST_TEXT_LENGTH} characters.`
    );
  }

  if (!cleanText && !file) {
    throw new ApiError(
      400,
      'Please enter some text or attach an image to create a post.'
    );
  }

  return { text: cleanText };
}

export function validateUpdatePost({ text, existingImage }) {
  const cleanText = typeof text === 'string' ? text.trim() : '';

  if (cleanText.length > MAX_POST_TEXT_LENGTH) {
    throw new ApiError(
      400,
      `Post text cannot exceed ${MAX_POST_TEXT_LENGTH} characters.`
    );
  }

  if (!cleanText && !existingImage) {
    throw new ApiError(400, 'Post must contain text or an image.');
  }

  return { text: cleanText };
}

export function validateComment({ text }) {
  const cleanText = typeof text === 'string' ? text.trim() : '';

  if (!cleanText) {
    throw new ApiError(400, 'Comment text cannot be empty.');
  }
  if (cleanText.length > MAX_COMMENT_LENGTH) {
    throw new ApiError(
      400,
      `Comment cannot exceed ${MAX_COMMENT_LENGTH} characters.`
    );
  }

  return { text: cleanText };
}

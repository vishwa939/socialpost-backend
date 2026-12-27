import multer from 'multer';
import ApiError from '../utils/ApiError.js';
import { env } from '../../config/env.js';

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Image file size must be 5 MB or smaller.';
    } else {
      message = err.message;
    }
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(', ');
  } else if (err.code === 11000) {
    statusCode = 409;
    const rawField = Object.keys(err.keyPattern || {})[0] || 'field';
    const field = rawField === 'usernameLower' ? 'username' : rawField;
    message = `An account with that ${field} already exists.`;
  }

  if (statusCode === 500 && env.NODE_ENV === 'production') {
    message = 'Internal Server Error';
  }

  const response = {
    success: false,
    message,
  };

  if (env.NODE_ENV !== 'production' && statusCode === 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

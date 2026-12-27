import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

export const writeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Slow down — too many actions in a short time.',
  },
});

/**
 * Recursively removes keys starting with "$" or containing "." to prevent
 * MongoDB operator injection ($ne, $gt, $where, etc.).
 */
function stripDangerousKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripDangerousKeys);
  }
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete value[key];
      } else {
        value[key] = stripDangerousKeys(value[key]);
      }
    }
  }
  return value;
}

export function sanitizeInput(req, res, next) {
  if (req.body && typeof req.body === 'object') stripDangerousKeys(req.body);
  if (req.query && typeof req.query === 'object') stripDangerousKeys(req.query);
  if (req.params && typeof req.params === 'object') stripDangerousKeys(req.params);
  next();
}

/**
 * Validates that specified route params are valid MongoDB ObjectIds.
 */
export function validateObjectId(...paramNames) {
  return (req, res, next) => {
    for (const paramName of paramNames) {
      const value = req.params[paramName];
      if (!value || !mongoose.isValidObjectId(value)) {
        return next(new ApiError(400, `Invalid ${paramName} identifier.`));
      }
    }
    return next();
  };
}

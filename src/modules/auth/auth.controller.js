import asyncHandler from '../../shared/utils/asyncHandler.js';
import { validateSignup, validateLogin } from './auth.validation.js';
import * as authService from './auth.service.js';

export const signup = asyncHandler(async (req, res) => {
  const payload = validateSignup(req.body || {});
  const data = await authService.signup(payload);

  res.status(201).json({
    success: true,
    ...data,
  });
});

export const login = asyncHandler(async (req, res) => {
  const payload = validateLogin(req.body || {});
  const data = await authService.login(payload);

  res.status(200).json({
    success: true,
    ...data,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user._id);

  res.status(200).json({
    success: true,
    user,
  });
});

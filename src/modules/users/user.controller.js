import asyncHandler from '../../shared/utils/asyncHandler.js';
import * as userService from './user.service.js';

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await userService.getProfileByUsername(req.params.username);

  res.status(200).json({
    success: true,
    profile,
  });
});

export const updateBio = asyncHandler(async (req, res) => {
  const profile = await userService.updateBio(req.user._id, req.body?.bio);

  res.status(200).json({
    success: true,
    profile,
  });
});

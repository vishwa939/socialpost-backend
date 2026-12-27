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

export const updateProfile = asyncHandler(async (req, res) => {
  const profile = await userService.updateProfile(req.user._id, {
    username: req.body?.username,
    displayName: req.body?.displayName,
    bio: req.body?.bio,
  });

  res.status(200).json({
    success: true,
    profile,
  });
});

export const updateAvatar = asyncHandler(async (req, res) => {
  const profile = await userService.updateAvatar(req.user._id, req.file);

  res.status(200).json({
    success: true,
    profile,
  });
});

export const removeAvatar = asyncHandler(async (req, res) => {
  const profile = await userService.removeAvatar(req.user._id);

  res.status(200).json({
    success: true,
    profile,
  });
});

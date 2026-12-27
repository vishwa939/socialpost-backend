import ApiError from '../../shared/utils/ApiError.js';
import { removeImageFile } from '../../shared/middleware/upload.middleware.js';
import User from '../auth/auth.model.js';
import Post from '../posts/post.model.js';

const MAX_BIO_LENGTH = 160;
const MAX_DISPLAY_NAME_LENGTH = 40;
const USERNAME_MIN = 3;
const USERNAME_MAX = 25;

function formatProfile(user, stats = null) {
  const base = {
    id: user._id,
    username: user.username,
    displayName: user.displayName || '',
    avatar: user.avatar || null,
    bio: user.bio || '',
    createdAt: user.createdAt,
  };

  if (stats) {
    base.postsCount = stats.postsCount || 0;
    base.totalLikesReceived = stats.totalLikesReceived || 0;
  }

  return base;
}

export async function getProfileByUsername(username) {
  const clean = typeof username === 'string' ? username.trim().toLowerCase() : '';
  if (!clean) {
    throw new ApiError(400, 'Username is required.');
  }

  const user = await User.findOne({ usernameLower: clean })
    .select('username displayName avatar bio createdAt')
    .lean();

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const [stats] = await Post.aggregate([
    { $match: { author: user._id } },
    {
      $group: {
        _id: null,
        postsCount: { $sum: 1 },
        totalLikesReceived: {
          $sum: { $size: { $ifNull: ['$likes', []] } },
        },
      },
    },
  ]);

  return formatProfile(user, stats || { postsCount: 0, totalLikesReceived: 0 });
}

export async function updateBio(userId, rawBio) {
  if (typeof rawBio !== 'string') {
    throw new ApiError(400, 'Bio must be a string.');
  }
  const bio = rawBio.trim();
  if (bio.length > MAX_BIO_LENGTH) {
    throw new ApiError(400, `Bio cannot exceed ${MAX_BIO_LENGTH} characters.`);
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    { $set: { bio } },
    { new: true, runValidators: true, select: 'username displayName avatar bio createdAt' }
  ).lean();

  if (!updated) {
    throw new ApiError(404, 'User not found.');
  }

  return formatProfile(updated);
}

export async function updateProfile(userId, { username, displayName, bio }) {
  const user = await User.findById(userId).select(
    'username usernameLower displayName avatar bio createdAt'
  );
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const oldUsername = user.username;
  let usernameChanged = false;

  if (displayName !== undefined) {
    if (typeof displayName !== 'string') {
      throw new ApiError(400, 'Display name must be a string.');
    }
    const cleanDisplayName = displayName.trim();
    if (cleanDisplayName.length > MAX_DISPLAY_NAME_LENGTH) {
      throw new ApiError(
        400,
        `Display name cannot exceed ${MAX_DISPLAY_NAME_LENGTH} characters.`
      );
    }
    user.displayName = cleanDisplayName;
  }

  if (bio !== undefined) {
    if (typeof bio !== 'string') {
      throw new ApiError(400, 'Bio must be a string.');
    }
    const cleanBio = bio.trim();
    if (cleanBio.length > MAX_BIO_LENGTH) {
      throw new ApiError(400, `Bio cannot exceed ${MAX_BIO_LENGTH} characters.`);
    }
    user.bio = cleanBio;
  }

  if (username !== undefined) {
    if (typeof username !== 'string') {
      throw new ApiError(400, 'Username must be a string.');
    }
    const cleanUsername = username.trim();
    if (cleanUsername.length < USERNAME_MIN || cleanUsername.length > USERNAME_MAX) {
      throw new ApiError(
        400,
        `Username must be between ${USERNAME_MIN} and ${USERNAME_MAX} characters.`
      );
    }
    if (cleanUsername !== oldUsername) {
      const nextLower = cleanUsername.toLowerCase();
      if (nextLower !== oldUsername.toLowerCase()) {
        const conflict = await User.exists({
          usernameLower: nextLower,
          _id: { $ne: userId },
        });
        if (conflict) {
          throw new ApiError(409, 'An account with that username already exists.');
        }
      }
      user.username = cleanUsername;
      user.usernameLower = nextLower;
      usernameChanged = true;
    }
  }

  await user.save();

  // Keep denormalized username references in sync across posts, likes, and comments
  if (usernameChanged) {
    const nextUsername = user.username;
    await Promise.all([
      Post.updateMany({ author: userId }, { $set: { username: nextUsername } }),
      Post.updateMany(
        { likes: oldUsername },
        { $set: { 'likes.$[elem]': nextUsername } },
        { arrayFilters: [{ elem: oldUsername }] }
      ),
      Post.updateMany(
        { 'comments.username': oldUsername },
        { $set: { 'comments.$[elem].username': nextUsername } },
        { arrayFilters: [{ 'elem.username': oldUsername }] }
      ),
    ]);
  }

  return formatProfile(user);
}

export async function updateAvatar(userId, file) {
  if (!file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }

  const user = await User.findById(userId).select(
    'username displayName avatar bio createdAt'
  );
  if (!user) {
    removeImageFile(file.path);
    throw new ApiError(404, 'User not found.');
  }

  const previousAvatar = user.avatar;
  user.avatar = `/uploads/${file.filename}`;
  await user.save();

  if (previousAvatar) {
    removeImageFile(previousAvatar);
  }

  return formatProfile(user);
}

export async function removeAvatar(userId) {
  const user = await User.findById(userId).select(
    'username displayName avatar bio createdAt'
  );
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const previousAvatar = user.avatar;
  user.avatar = null;
  await user.save();

  if (previousAvatar) {
    removeImageFile(previousAvatar);
  }

  return formatProfile(user);
}

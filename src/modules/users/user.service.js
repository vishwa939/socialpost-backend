import ApiError from '../../shared/utils/ApiError.js';
import User from '../auth/auth.model.js';
import Post from '../posts/post.model.js';

const MAX_BIO_LENGTH = 160;

export async function getProfileByUsername(username) {
  const clean = typeof username === 'string' ? username.trim().toLowerCase() : '';
  if (!clean) {
    throw new ApiError(400, 'Username is required.');
  }

  const user = await User.findOne({ usernameLower: clean })
    .select('username bio createdAt')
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

  return {
    id: user._id,
    username: user.username,
    bio: user.bio || '',
    createdAt: user.createdAt,
    postsCount: stats?.postsCount || 0,
    totalLikesReceived: stats?.totalLikesReceived || 0,
  };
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
    { new: true, runValidators: true, select: 'username bio createdAt' }
  ).lean();

  if (!updated) {
    throw new ApiError(404, 'User not found.');
  }

  return {
    id: updated._id,
    username: updated.username,
    bio: updated.bio || '',
    createdAt: updated.createdAt,
  };
}

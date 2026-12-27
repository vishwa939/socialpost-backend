import ApiError from '../../shared/utils/ApiError.js';
import { removeImageFile } from '../../shared/middleware/upload.middleware.js';
import User from '../auth/auth.model.js';
import Post from './post.model.js';
import { validateUpdatePost } from './post.validation.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatPost(post, savedSet = null, authorMap = null) {
  const obj = typeof post.toObject === 'function' ? post.toObject() : post;
  const likes = Array.isArray(obj.likes) ? obj.likes : [];
  const comments = Array.isArray(obj.comments) ? obj.comments : [];
  const idStr = obj._id?.toString();
  const authorMeta = authorMap?.get(obj.author?.toString()) || null;

  return {
    _id: obj._id,
    author: obj.author,
    username: obj.username,
    authorAvatar: authorMeta?.avatar || null,
    authorDisplayName: authorMeta?.displayName || '',
    text: obj.text || '',
    image: obj.image || null,
    likes,
    likesCount: likes.length,
    comments,
    commentsCount: comments.length,
    saved: savedSet ? savedSet.has(idStr) : false,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

const ALLOWED_FILTERS = new Set(['all', 'popular', 'mine', 'saved', 'user']);

export async function getFeed({
  page = 1,
  limit = 10,
  filter = 'all',
  search = '',
  username = '',
  currentUser = null,
}) {
  const safeFilter = ALLOWED_FILTERS.has(filter) ? filter : 'all';
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (safePage - 1) * safeLimit;

  const query = {};
  const savedSet = new Set(
    Array.isArray(currentUser?.savedPosts)
      ? currentUser.savedPosts.map((id) => id.toString())
      : []
  );

  if (safeFilter === 'mine') {
    if (!currentUser) {
      throw new ApiError(401, 'Please log in to view your posts.');
    }
    query.author = currentUser._id;
  } else if (safeFilter === 'saved') {
    if (!currentUser) {
      throw new ApiError(401, 'Please log in to view saved posts.');
    }
    query._id = { $in: Array.from(currentUser.savedPosts || []) };
  } else if (safeFilter === 'user') {
    const cleanUser = typeof username === 'string' ? username.trim().toLowerCase() : '';
    if (!cleanUser) {
      throw new ApiError(400, 'Username is required for user filter.');
    }
    const targetUser = await User.findOne({ usernameLower: cleanUser })
      .select('_id')
      .lean();
    if (!targetUser) {
      return {
        posts: [],
        pagination: {
          page: safePage,
          limit: safeLimit,
          totalPosts: 0,
          totalPages: 1,
          hasMore: false,
        },
      };
    }
    query.author = targetUser._id;
  }

  const cleanSearch = typeof search === 'string' ? search.trim() : '';
  if (cleanSearch) {
    const regex = new RegExp(escapeRegex(cleanSearch), 'i');
    query.$or = [{ text: regex }, { username: regex }];
  }

  let rawPosts;
  let totalPosts;

  if (safeFilter === 'popular') {
    const [result] = await Post.aggregate([
      { $match: query },
      {
        $addFields: {
          likesCount: { $size: { $ifNull: ['$likes', []] } },
          commentsCount: { $size: { $ifNull: ['$comments', []] } },
        },
      },
      { $sort: { likesCount: -1, createdAt: -1 } },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          data: [{ $skip: skip }, { $limit: safeLimit }],
        },
      },
    ]);

    totalPosts = result?.metadata?.[0]?.total || 0;
    rawPosts = result?.data || [];
  } else {
    [rawPosts, totalPosts] = await Promise.all([
      Post.find(query).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
      Post.countDocuments(query),
    ]);
  }

  const totalPages = Math.ceil(totalPosts / safeLimit) || 1;

  // Batch fetch author avatars & display names in one query (still strictly 2 collections)
  const authorIds = [...new Set(rawPosts.map((p) => p.author?.toString()).filter(Boolean))];
  const authors = authorIds.length
    ? await User.find({ _id: { $in: authorIds } }).select('avatar displayName').lean()
    : [];
  const authorMap = new Map(authors.map((a) => [a._id.toString(), a]));

  return {
    posts: rawPosts.map((post) => formatPost(post, savedSet, authorMap)),
    pagination: {
      page: safePage,
      limit: safeLimit,
      totalPosts,
      totalPages,
      hasMore: safePage < totalPages,
    },
  };
}

export async function createPost({ user, text, file }) {
  const imagePath = file ? `/uploads/${file.filename}` : null;

  const post = await Post.create({
    author: user._id,
    username: user.username,
    text,
    image: imagePath,
    likes: [],
    comments: [],
  });

  const authorMap = new Map([
    [user._id.toString(), { avatar: user.avatar || null, displayName: user.displayName || '' }],
  ]);

  return formatPost(post, null, authorMap);
}

export async function updatePost({ postId, user, text }) {
  const post = await Post.findById(postId);
  if (!post) {
    throw new ApiError(404, 'Post not found.');
  }

  if (post.author.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You can only edit your own posts.');
  }

  const { text: cleanText } = validateUpdatePost({
    text,
    existingImage: post.image,
  });

  post.text = cleanText;
  await post.save();
  return formatPost(post);
}

export async function deletePost({ postId, user }) {
  const post = await Post.findById(postId);
  if (!post) {
    throw new ApiError(404, 'Post not found.');
  }

  if (post.author.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You can only delete your own posts.');
  }

  const imageToDelete = post.image;
  await post.deleteOne();
  if (imageToDelete) {
    removeImageFile(imageToDelete);
  }

  return { postId: post._id };
}

export async function toggleLike({ postId, user }) {
  const post = await Post.findById(postId).select('likes');
  if (!post) {
    throw new ApiError(404, 'Post not found.');
  }

  const alreadyLiked = post.likes.includes(user.username);
  const updateOperator = alreadyLiked
    ? { $pull: { likes: user.username } }
    : { $addToSet: { likes: user.username } };

  const updatedPost = await Post.findByIdAndUpdate(postId, updateOperator, {
    new: true,
    select: 'likes',
  }).lean();

  const likes = updatedPost?.likes || [];

  return {
    postId,
    likes,
    likesCount: likes.length,
    liked: likes.includes(user.username),
  };
}

export async function addComment({ postId, user, text }) {
  const newComment = {
    username: user.username,
    text,
    createdAt: new Date(),
  };

  const updatedPost = await Post.findByIdAndUpdate(
    postId,
    { $push: { comments: newComment } },
    { new: true, runValidators: true, select: 'comments' }
  ).lean();

  if (!updatedPost) {
    throw new ApiError(404, 'Post not found.');
  }

  const comments = updatedPost.comments || [];
  const savedComment = comments[comments.length - 1];

  return {
    postId,
    comment: savedComment,
    commentsCount: comments.length,
  };
}

export async function toggleSave({ postId, user }) {
  const exists = await Post.exists({ _id: postId });
  if (!exists) {
    throw new ApiError(404, 'Post not found.');
  }

  const savedIds = (user.savedPosts || []).map((id) => id.toString());
  const alreadySaved = savedIds.includes(postId.toString());
  const updateOperator = alreadySaved
    ? { $pull: { savedPosts: postId } }
    : { $addToSet: { savedPosts: postId } };

  const updatedUser = await User.findByIdAndUpdate(user._id, updateOperator, {
    new: true,
    select: 'savedPosts',
  }).lean();

  const nextSaved = (updatedUser?.savedPosts || []).map((id) => id.toString());

  return {
    postId,
    saved: nextSaved.includes(postId.toString()),
    savedPosts: nextSaved,
  };
}

export async function deleteComment({ postId, commentId, user }) {
  const post = await Post.findById(postId).select('comments');
  if (!post) {
    throw new ApiError(404, 'Post not found.');
  }

  const targetComment = post.comments.id(commentId);
  if (!targetComment) {
    throw new ApiError(404, 'Comment not found.');
  }

  if (targetComment.username !== user.username) {
    throw new ApiError(403, 'You can only delete your own comments.');
  }

  const updatedPost = await Post.findByIdAndUpdate(
    postId,
    { $pull: { comments: { _id: commentId } } },
    { new: true, select: 'comments' }
  ).lean();

  return {
    postId,
    commentId,
    commentsCount: (updatedPost?.comments || []).length,
  };
}

import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [25, 'Username cannot exceed 25 characters'],
    },
    usernameLower: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      select: false,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: [160, 'Bio cannot exceed 160 characters'],
    },
    displayName: {
      type: String,
      default: '',
      trim: true,
      maxlength: [40, 'Display name cannot exceed 40 characters'],
    },
    avatar: {
      type: String,
      default: null,
    },
    savedPosts: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

// Keep usernameLower in sync so case-insensitive uniqueness is enforced atomically
userSchema.pre('validate', function syncUsernameLower(next) {
  if (typeof this.username === 'string') {
    this.usernameLower = this.username.trim().toLowerCase();
  }
  next();
});

const User = mongoose.model('User', userSchema);

export default User;

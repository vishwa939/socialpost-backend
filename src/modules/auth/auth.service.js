import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import ApiError from '../../shared/utils/ApiError.js';
import User from './auth.model.js';

const SALT_ROUNDS = 10;

function signToken(userId) {
  return jwt.sign({ id: userId }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN,
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function signup({ username, email, password }) {
  const existingUser = await User.findOne({
    $or: [
      { email },
      { username: { $regex: `^${escapeRegex(username)}$`, $options: 'i' } },
    ],
  });

  if (existingUser) {
    const conflictField =
      existingUser.email === email ? 'email' : 'username';
    throw new ApiError(
      409,
      `An account with that ${conflictField} already exists.`
    );
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    username,
    email,
    password: hashedPassword,
  });

  const token = signToken(user._id);
  return {
    token,
    user: sanitizeUser(user),
  };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordMatch = await bcrypt.compare(password, user.password);
  if (!isPasswordMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user._id);
  return {
    token,
    user: sanitizeUser(user),
  };
}

export async function getMe(userId) {
  const user = await User.findById(userId).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return sanitizeUser(user);
}

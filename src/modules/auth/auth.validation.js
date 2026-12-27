import ApiError from '../../shared/utils/ApiError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignup({ username, email, password }) {
  const cleanUsername = typeof username === 'string' ? username.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPassword = typeof password === 'string' ? password : '';

  if (cleanUsername.length < 3 || cleanUsername.length > 25) {
    throw new ApiError(400, 'Username must be between 3 and 25 characters.');
  }
  if (!EMAIL_REGEX.test(cleanEmail)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }
  if (cleanPassword.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }

  return {
    username: cleanUsername,
    email: cleanEmail,
    password: cleanPassword,
  };
}

export function validateLogin({ email, password }) {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPassword = typeof password === 'string' ? password : '';

  if (!EMAIL_REGEX.test(cleanEmail)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }
  if (!cleanPassword) {
    throw new ApiError(400, 'Password is required.');
  }

  return {
    email: cleanEmail,
    password: cleanPassword,
  };
}

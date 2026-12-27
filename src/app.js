import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import { env } from './config/env.js';
import ApiError from './shared/utils/ApiError.js';
import { UPLOADS_DIR } from './shared/middleware/upload.middleware.js';
import { apiLimiter, sanitizeInput } from './shared/middleware/security.middleware.js';
import { notFoundHandler, errorHandler } from './shared/middleware/error.middleware.js';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/user.routes.js';
import postRoutes from './modules/posts/post.routes.js';

const app = express();

// Trust first proxy (Render) so rate limiting uses the real client IP
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security HTTP headers (allow cross-origin images from /uploads for Vercel/Netlify frontend)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = env.CLIENT_URL.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server requests (curl/Postman) and configured origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, 'CORS blocked for this origin.'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Tight body size limit for JSON API requests
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Prevent HTTP parameter pollution and MongoDB operator injection
app.use(hpp());
app.use(sanitizeInput);

// Serve multer-uploaded images safely (no directory listing, no dotfiles, nosniff)
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    index: false,
    dotfiles: 'deny',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
    },
  })
);

// Health check for Render / monitoring (exempt from API rate limiter)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Rate limit all API routes
app.use('/api', apiLimiter);

// Feature modules
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

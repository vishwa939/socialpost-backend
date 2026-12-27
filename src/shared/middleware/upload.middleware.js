import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_DIR = path.resolve(__dirname, '../../../uploads');
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

// Ensure uploads directory exists on startup
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `post-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      new ApiError(400, 'Only JPEG, PNG, WEBP, and GIF image files are allowed.')
    );
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

export const uploadSingleImage = upload.single('image');

/**
 * Safely deletes an uploaded image from disk given its public relative path
 * (e.g. "/uploads/post-123.jpg") or absolute filesystem path.
 */
export function removeImageFile(filePathOrUrl) {
  if (!filePathOrUrl) return;

  let targetPath = filePathOrUrl;
  if (filePathOrUrl.startsWith('/uploads/')) {
    targetPath = path.join(UPLOADS_DIR, path.basename(filePathOrUrl));
  } else if (!path.isAbsolute(filePathOrUrl)) {
    targetPath = path.join(UPLOADS_DIR, path.basename(filePathOrUrl));
  }

  fs.unlink(targetPath, (err) => {
    if (err && err.code !== 'ENOENT') {
      console.error('Failed to remove image file:', err.message);
    }
  });
}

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

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

// Ensure uploads directory exists on startup
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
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
    files: 1,
  },
});

export const uploadSingleImage = upload.single('image');

/**
 * Verifies actual image file signature (magic bytes) so spoofed files with
 * forged Content-Type headers are rejected and deleted immediately.
 */
function hasValidImageSignature(buffer) {
  if (!buffer || buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // GIF: 47 49 46 38 ("GIF8")
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return true;
  }
  // WebP: "RIFF".... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  return false;
}

export function verifyImageMagicBytes(req, res, next) {
  if (!req.file) return next();

  fs.open(req.file.path, 'r', (openErr, fd) => {
    if (openErr) return next(openErr);
    const header = Buffer.alloc(12);
    fs.read(fd, header, 0, 12, 0, (readErr) => {
      fs.close(fd, () => {});
      if (readErr) {
        removeImageFile(req.file.path);
        return next(readErr);
      }
      if (!hasValidImageSignature(header)) {
        removeImageFile(req.file.path);
        return next(
          new ApiError(400, 'Uploaded file is not a valid image.')
        );
      }
      return next();
    });
  });
}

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

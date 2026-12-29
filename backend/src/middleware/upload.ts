import multer from 'multer';
import { ApiError } from '../utils/ApiError';

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/jpg', 'image/heic', 'image/heif', 'image/webp']);

/**
 * Profile photo uploads: single image, max 5 MB. The file is only checked, never saved.
 * There is no file storage in the hosted setup (Lambda has no lasting disk and we skip S3),
 * so the upload is validated and acknowledged, and the app keeps showing initials.
 */
export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.has(file.mimetype)) cb(null, true);
    else cb(ApiError.badRequest('Only JPEG, PNG, HEIC, HEIF or WebP images are allowed'));
  },
});

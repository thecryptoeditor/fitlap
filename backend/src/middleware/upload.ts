import crypto from 'crypto';
import path from 'path';
import multer from 'multer';
import { ApiError } from '../utils/ApiError';

export const UPLOAD_ROOT = path.resolve(__dirname, '../../uploads');

const ALLOWED = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/jpg', '.jpg'],
  ['image/heic', '.heic'],
  ['image/heif', '.heif'],
  ['image/webp', '.webp'],
]);

/** Profile photo uploads: single image, max 5 MB, random filename. */
export const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: path.join(UPLOAD_ROOT, 'avatars'),
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${ALLOWED.get(file.mimetype) ?? ''}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.has(file.mimetype)) cb(null, true);
    else cb(ApiError.badRequest('Only JPEG, PNG, HEIC, HEIF or WebP images are allowed'));
  },
});

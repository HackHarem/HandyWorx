import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, '..', 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = file.fieldname === 'avatar' ? path.join(uploadsDir, 'avatars') : path.join(uploadsDir, 'works');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = (path.extname(file.originalname) || '.jpg').toLowerCase().replace(/jpeg/, '.jpg');
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}${ext}`;
    cb(null, name);
  },
});

const fileFilter = (req, file, cb) => {
  const ok = /^image\/(jpeg|jpg|png|gif|webp)$/i.test(file.mimetype);
  cb(null, !!ok);
};

export const uploadAvatar = multer({ storage, fileFilter, limits: { fileSize: 15 * 1024 * 1024 } }).single('avatar');
export const uploadWorkPhoto = multer({ storage, fileFilter, limits: { fileSize: 25 * 1024 * 1024 } }).single('photo');

export function getUploadUrl(prefix, filename) {
  return `/uploads/${prefix}/${filename}`;
}

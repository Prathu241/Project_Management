import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { config } from '../config.js';

fs.mkdirSync(config.uploadDir, { recursive: true });

const ALLOWED = /^(image\/|application\/pdf|application\/zip|application\/x-zip-compressed|text\/|application\/vnd\.openxmlformats|application\/msword|application\/vnd\.ms-powerpoint|application\/octet-stream)/;

export const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 25 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => cb(null, ALLOWED.test(file.mimetype)),
});

export const fileMeta = (f) => ({
  originalName: f.originalname,
  filename: f.filename,
  size: f.size,
  mimetype: f.mimetype,
  url: `/uploads/${f.filename}`,
});

import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/projecthub',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpires: process.env.JWT_EXPIRES || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  uploadDir: process.env.UPLOAD_DIR || path.resolve(here, '..', 'uploads'),
  clientDist: path.resolve(here, '..', '..', 'client', 'dist'),
};

config.isProd = config.env === 'production';

if (config.isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24 || /change-me/.test(process.env.JWT_SECRET))) {
  console.error('Set a real JWT_SECRET (24+ random chars) in production, e.g. `openssl rand -hex 32`');
  process.exit(1);
}

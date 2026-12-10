import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import { config } from './config.js';
import { auth } from './middleware/auth.js';
import { errorHandler, HttpError } from './middleware/error.js';
import Setting from './models/Setting.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import batchRoutes from './routes/batches.js';
import problemRoutes from './routes/problems.js';
import teamRoutes from './routes/teams.js';
import taskRoutes from './routes/tasks.js';
import updateRoutes from './routes/updates.js';
import milestoneRoutes from './routes/milestones.js';
import submissionRoutes from './routes/submissions.js';
import meetingRoutes from './routes/meetings.js';
import announcementRoutes from './routes/announcements.js';
import notificationRoutes from './routes/notifications.js';
import commentRoutes from './routes/comments.js';
import analyticsRoutes from './routes/analytics.js';
import adminRoutes from './routes/admin.js';
import searchRoutes from './routes/search.js';
import chatRoutes from './routes/chat.js';
import kudosRoutes from './routes/kudos.js';
import focusRoutes from './routes/focus.js';
import peerRoutes from './routes/peer.js';
import gamificationRoutes from './routes/gamification.js';
import publicRoutes from './routes/public.js';

let cached = { at: 0, maintenance: false };
async function maintenance(req, _res, next) {
  if (Date.now() - cached.at > 10000) cached = { at: Date.now(), maintenance: (await Setting.get()).maintenanceMode };
  if (cached.maintenance && req.user.role !== 'super_admin') throw new HttpError(503, 'ProjectHub is under maintenance. Try again later.');
  next();
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: config.clientUrl, credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  if (!config.isProd) app.use(morgan('dev'));

  app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date() }));
  app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d', index: false }));

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  const secured = express.Router();
  secured.use(auth, maintenance);
  secured.use('/users', userRoutes);
  secured.use('/batches', batchRoutes);
  secured.use('/problems', problemRoutes);
  secured.use('/teams', teamRoutes);
  secured.use('/tasks', taskRoutes);
  secured.use('/updates', updateRoutes);
  secured.use('/milestones', milestoneRoutes);
  secured.use('/submissions', submissionRoutes);
  secured.use('/meetings', meetingRoutes);
  secured.use('/announcements', announcementRoutes);
  secured.use('/notifications', notificationRoutes);
  secured.use('/comments', commentRoutes);
  secured.use('/analytics', analyticsRoutes);
  secured.use('/admin', adminRoutes);
  secured.use('/search', searchRoutes);
  secured.use('/chat', chatRoutes);
  secured.use('/kudos', kudosRoutes);
  secured.use('/focus', focusRoutes);
  secured.use('/peer-reviews', peerRoutes);
  secured.use('/gamification', gamificationRoutes);
  app.use('/api', secured);
  app.use('/api', (_req, res) => res.status(404).json({ message: 'API route not found' }));

  // Serve the built React app (production / single-server deploys)
  if (fs.existsSync(path.join(config.clientDist, 'index.html'))) {
    app.use(express.static(config.clientDist, { index: false, maxAge: '1h' }));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(config.clientDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}

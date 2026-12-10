import { Router } from 'express';
import mongoose from 'mongoose';
import Setting from '../models/Setting.js';
import Activity from '../models/Activity.js';
import { requireRole } from '../middleware/auth.js';
import { pick, escapeRegex } from '../utils/pick.js';
import { log } from '../utils/activity.js';

const r = Router();

r.get('/settings', requireRole('super_admin', 'admin'), async (_req, res) => res.json(await Setting.get()));

r.put('/settings', requireRole('super_admin'), async (req, res) => {
  const s = await Setting.get();
  Object.assign(s, pick(req.body, ['siteName', 'allowSelfRegistration', 'selfRegisterRoles', 'maintenanceMode', 'banner', 'updateEditWindowHours', 'showcaseEnabled', 'gamificationEnabled']));
  s.selfRegisterRoles = (s.selfRegisterRoles || []).filter((x) => ['member', 'team_lead'].includes(x));
  await s.save();
  await log(req, 'settings.updated', `${req.user.name} updated system settings`);
  res.json(s);
});

r.get('/audit', requireRole('super_admin', 'admin'), async (req, res) => {
  const { action, actor, q, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (action) filter.action = new RegExp(`^${escapeRegex(action)}`);
  if (actor) filter.actor = actor;
  if (q) filter.message = new RegExp(escapeRegex(q), 'i');
  const lim = Math.min(Number(limit) || 50, 200);
  const [items, total] = await Promise.all([
    Activity.find(filter).sort({ createdAt: -1 }).skip((Number(page) - 1) * lim).limit(lim).populate('actor', 'name username role avatarColor'),
    Activity.countDocuments(filter),
  ]);
  res.json({ items, total });
});

r.get('/system', requireRole('super_admin'), async (_req, res) => {
  const db = mongoose.connection.db;
  const cols = await db.listCollections().toArray();
  const collections = await Promise.all(cols.map(async (c) => ({ name: c.name, count: await db.collection(c.name).estimatedDocumentCount() })));
  const stats = await db.stats();
  res.json({
    node: process.version,
    uptimeSec: Math.round(process.uptime()),
    memoryMB: Math.round(process.memoryUsage().rss / 1048576),
    db: { name: db.databaseName, host: mongoose.connection.host, dataSizeMB: +(stats.dataSize / 1048576).toFixed(2), collections: collections.sort((a, b) => a.name.localeCompare(b.name)) },
  });
});

export default r;

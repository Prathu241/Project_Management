import { Router } from 'express';
import Notification from '../models/Notification.js';

const r = Router();

r.get('/', async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.unread === 'true') filter.read = false;
  const [items, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 30, 100)),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json({ items, unread });
});

r.post('/read-all', async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ ok: true });
});

r.post('/:id/read', async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { read: true });
  res.json({ ok: true });
});

r.delete('/', async (req, res) => {
  await Notification.deleteMany({ user: req.user._id, read: true });
  res.json({ ok: true });
});

export default r;

import { Router } from 'express';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { bad } from '../middleware/error.js';
import { loadTeam } from '../utils/access.js';
import { emitToTeam } from '../socket.js';
import { notify, mentions } from '../utils/notify.js';

const r = Router();
const AUTHOR = 'name username avatarColor role';

r.get('/:teamId', async (req, res) => {
  const { team } = await loadTeam(req.user, req.params.teamId);
  const filter = { team: team._id };
  if (req.query.before) filter.createdAt = { $lt: new Date(req.query.before) };
  const msgs = await Message.find(filter).sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 60, 200)).populate('user', AUTHOR);
  res.json(msgs.reverse());
});

r.post('/:teamId', async (req, res) => {
  const { team } = await loadTeam(req.user, req.params.teamId);
  const body = String(req.body.body || '').trim();
  if (!body) throw bad('Message is empty');
  const m = await Message.create({ team: team._id, user: req.user._id, body });
  const out = await m.populate('user', AUTHOR);
  emitToTeam(team._id, 'chat:message', out);
  const handles = mentions(body);
  if (handles.length) {
    const users = await User.find({ username: { $in: handles } }).select('_id');
    await notify(users.map((u) => u._id), { type: 'mention', title: `${req.user.name} mentioned you in ${team.name} chat`, message: body.slice(0, 140), link: `/teams/${team.slug}/chat` }, req.user._id);
  }
  res.status(201).json(out);
});

export default r;

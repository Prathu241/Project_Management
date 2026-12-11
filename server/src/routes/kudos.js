import { Router } from 'express';
import Kudos, { KUDOS_EMOJI } from '../models/Kudos.js';
import User from '../models/User.js';
import Team from '../models/Team.js';
import { bad, notFound } from '../middleware/error.js';
import { notify } from '../utils/notify.js';
import { log } from '../utils/activity.js';
import { loadTeam } from '../utils/access.js';

const r = Router();
const POP = [{ path: 'from', select: 'name username avatarColor role' }, { path: 'to', select: 'name username avatarColor role' }];

r.get('/', async (req, res) => {
  const filter = {};
  if (req.query.user) filter.to = req.query.user;
  if (req.query.team) {
    await loadTeam(req.user, req.query.team);
    filter.team = req.query.team;
  }
  res.json(await Kudos.find(filter).sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 30, 100)).populate(POP));
});

r.post('/', async (req, res) => {
  const to = await User.findById(req.body.to);
  if (!to) throw notFound('User not found');
  if (String(to._id) === String(req.user._id)) throw bad("Nice try — you can't give kudos to yourself 😄");
  const message = String(req.body.message || '').trim();
  if (!message) throw bad('Say what they did great');
  const emoji = KUDOS_EMOJI.includes(req.body.emoji) ? req.body.emoji : '🙌';
  const since = new Date(Date.now() - 86400000);
  if ((await Kudos.countDocuments({ from: req.user._id, createdAt: { $gte: since } })) >= 5) throw bad('You can give 5 kudos per day — make them count!');
  const team = to.team ? await Team.findById(to.team).select('slug name') : null;
  const k = await Kudos.create({ from: req.user._id, to: to._id, team: team?._id, emoji, message });
  await notify(to._id, { type: 'kudos', title: `${emoji} ${req.user.name} gave you kudos!`, message, link: `/u/${to.username}` });
  await log(req, 'kudos.given', `${req.user.name} gave kudos ${emoji} to ${to.name}`, { team, entityType: 'kudos', entityId: k._id });
  res.status(201).json(await k.populate(POP));
});

r.get('/emoji', (_req, res) => res.json(KUDOS_EMOJI));

export default r;

import { Router } from 'express';
import Announcement from '../models/Announcement.js';
import Team from '../models/Team.js';
import User from '../models/User.js';
import { requireRole } from '../middleware/auth.js';
import { bad, forbidden, notFound } from '../middleware/error.js';
import { isAdmin } from '../roles.js';
import { pick } from '../utils/pick.js';
import { log } from '../utils/activity.js';
import { notify } from '../utils/notify.js';

const r = Router();

r.get('/', async (req, res) => {
  const u = req.user;
  const now = new Date();
  const filter = { $or: [{ expiresAt: null }, { expiresAt: { $exists: false } }, { expiresAt: { $gt: now } }] };
  if (!isAdmin(u)) {
    const myTeams = u.role === 'guide' ? (await Team.find({ guide: u._id }).select('_id')).map((t) => t._id) : u.team ? [u.team] : [];
    filter.$and = [
      { $or: [{ 'audience.roles': { $size: 0 } }, { 'audience.roles': u.role }] },
      { $or: [{ 'audience.batch': null }, { 'audience.batch': u.batch }] },
      { $or: [{ 'audience.teams': { $size: 0 } }, { 'audience.teams': { $in: myTeams } }, { author: u._id }] },
    ];
  }
  const items = await Announcement.find(filter).sort({ pinned: -1, createdAt: -1 }).limit(Number(req.query.limit) || 50).populate('author', 'name username avatarColor role').populate('audience.batch', 'name code');
  res.json(items);
});

r.post('/', requireRole('super_admin', 'admin', 'guide'), async (req, res) => {
  const data = pick(req.body, ['title', 'body', 'priority', 'pinned', 'expiresAt']);
  const audience = { roles: req.body.audience?.roles || [], batch: req.body.audience?.batch || null, teams: req.body.audience?.teams || [] };
  if (req.user.role === 'guide') {
    const mine = (await Team.find({ guide: req.user._id }).select('_id')).map((t) => String(t._id));
    audience.teams = audience.teams.length ? audience.teams.filter((t) => mine.includes(String(t))) : mine;
    if (!audience.teams.length) throw bad('You have no teams to announce to');
    audience.roles = [];
    data.pinned = false;
  }
  const a = await Announcement.create({ ...data, audience, author: req.user._id });
  await log(req, 'announcement.posted', `${req.user.name} posted announcement "${a.title}"`, { entityType: 'announcement', entityId: a._id });

  // notify the audience
  let userFilter = { isActive: true };
  if (audience.teams.length) userFilter.team = { $in: audience.teams };
  if (audience.roles.length) userFilter.role = { $in: audience.roles };
  if (audience.batch) userFilter.batch = audience.batch;
  const users = await User.find(userFilter).select('_id').limit(5000);
  await notify(users.map((x) => x._id), { type: 'announcement', title: `📣 ${a.title}`, message: a.body.slice(0, 140), link: '/announcements' }, req.user._id);
  res.status(201).json(a);
});

r.patch('/:id', requireRole('super_admin', 'admin', 'guide'), async (req, res) => {
  const a = await Announcement.findById(req.params.id);
  if (!a) throw notFound('Announcement not found');
  if (!isAdmin(req.user) && String(a.author) !== String(req.user._id)) throw forbidden();
  Object.assign(a, pick(req.body, ['title', 'body', 'priority', ...(isAdmin(req.user) ? ['pinned'] : []), 'expiresAt']));
  await a.save();
  res.json(a);
});

r.delete('/:id', requireRole('super_admin', 'admin', 'guide'), async (req, res) => {
  const a = await Announcement.findById(req.params.id);
  if (!a) throw notFound('Announcement not found');
  if (!isAdmin(req.user) && String(a.author) !== String(req.user._id)) throw forbidden();
  await a.deleteOne();
  res.json({ ok: true });
});

export default r;

import { Router } from 'express';
import WorkUpdate from '../models/WorkUpdate.js';
import Team from '../models/Team.js';
import Setting from '../models/Setting.js';
import { bad, forbidden, notFound } from '../middleware/error.js';
import { isAdmin, isStudent } from '../roles.js';
import { pick } from '../utils/pick.js';
import { log } from '../utils/activity.js';
import { notify } from '../utils/notify.js';
import { loadTeam, visibleTeamsFilter } from '../utils/access.js';
import { dayStart, heatmap } from '../utils/stats.js';

const r = Router();
const FIELDS = ['title', 'workDone', 'blockers', 'nextPlan', 'hours', 'mood', 'links', 'tasks'];
const POP = [
  { path: 'user', select: 'name username avatarColor role' },
  { path: 'team', select: 'name slug' },
  { path: 'review.by', select: 'name username' },
  { path: 'tasks', select: 'number title status' },
];

r.get('/', async (req, res) => {
  const { team, user, status, from, to, page = 1, limit = 30 } = req.query;
  const teamIds = (await Team.find(visibleTeamsFilter(req.user)).select('_id')).map((t) => t._id);
  const filter = isAdmin(req.user) ? {} : { team: { $in: teamIds } };
  if (team) {
    await loadTeam(req.user, team);
    filter.team = team;
  }
  if (user) filter.user = user === 'me' ? req.user._id : user;
  if (status) filter.status = status;
  if (from || to) filter.date = { ...(from && { $gte: dayStart(from) }), ...(to && { $lte: dayStart(to) }) };
  const lim = Math.min(Number(limit) || 30, 100);
  const [items, total] = await Promise.all([
    WorkUpdate.find(filter).sort({ date: -1, createdAt: -1 }).skip((Number(page) - 1) * lim).limit(lim).populate(POP),
    WorkUpdate.countDocuments(filter),
  ]);
  res.json({ items, total });
});

r.get('/heatmap', async (req, res) => {
  const match = {};
  if (req.query.team) {
    const { team } = await loadTeam(req.user, req.query.team);
    match.team = team._id;
  } else match.user = req.user._id;
  res.json(await heatmap(match, Number(req.query.days) || 365));
});

r.post('/', async (req, res) => {
  if (!isStudent(req.user)) throw forbidden('Only students post work updates');
  if (!req.user.team) throw bad('Join a team before posting updates');
  const team = await Team.findById(req.user.team);
  const data = pick(req.body, FIELDS);
  const date = dayStart(req.body.date || new Date());
  if (date > dayStart()) throw bad('You cannot log work for a future date');
  if (Date.now() - date.getTime() > 7 * 86400000) throw bad('You can only log work from the last 7 days');
  const u = await WorkUpdate.create({ ...data, date, user: req.user._id, team: team._id });
  await log(req, 'update.posted', `${req.user.name} posted an update: ${u.title}`, { team, entityType: 'update', entityId: u._id });
  if (data.blockers?.trim()) {
    await notify([team.guide, team.lead], { type: 'blocker', title: `${req.user.name} is blocked`, message: data.blockers.slice(0, 140), link: `/updates/${u._id}` }, req.user._id);
  }
  res.status(201).json(await WorkUpdate.findById(u._id).populate(POP));
});

r.get('/:id', async (req, res) => {
  const u = await WorkUpdate.findById(req.params.id).populate(POP);
  if (!u) throw notFound('Update not found');
  await loadTeam(req.user, u.team._id);
  res.json(u);
});

r.patch('/:id', async (req, res) => {
  const u = await WorkUpdate.findById(req.params.id);
  if (!u) throw notFound('Update not found');
  if (String(u.user) !== String(req.user._id)) throw forbidden('You can only edit your own updates');
  const { updateEditWindowHours } = await Setting.get();
  if (u.status === 'reviewed') throw bad('Reviewed updates are locked');
  if (u.status !== 'needs_revision' && Date.now() - u.createdAt.getTime() > updateEditWindowHours * 3600000) throw bad(`Updates can only be edited within ${updateEditWindowHours}h`);
  Object.assign(u, pick(req.body, FIELDS));
  if (u.status === 'needs_revision') u.status = 'submitted';
  await u.save();
  res.json(await WorkUpdate.findById(u._id).populate(POP));
});

r.delete('/:id', async (req, res) => {
  const u = await WorkUpdate.findById(req.params.id);
  if (!u) throw notFound('Update not found');
  if (String(u.user) !== String(req.user._id) && !isAdmin(req.user)) throw forbidden();
  if (u.status === 'reviewed' && !isAdmin(req.user)) throw bad('Reviewed updates cannot be deleted');
  await u.deleteOne();
  res.json({ ok: true });
});

r.post('/:id/review', async (req, res) => {
  const u = await WorkUpdate.findById(req.params.id);
  if (!u) throw notFound('Update not found');
  const { team, role } = await loadTeam(req.user, u.team);
  if (!['admin', 'guide'].includes(role)) throw forbidden('Only the guide can review updates');
  const { feedback = '', rating, status = 'reviewed' } = req.body;
  if (!['reviewed', 'needs_revision'].includes(status)) throw bad('Invalid status');
  if (rating !== undefined && rating !== null && (rating < 1 || rating > 5)) throw bad('Rating must be 1-5');
  u.status = status;
  u.review = { by: req.user._id, feedback, rating: rating || undefined, at: new Date() };
  await u.save();
  await log(req, 'update.reviewed', `${req.user.name} reviewed an update by ${(await u.populate('user', 'name')).user.name}`, { team, entityType: 'update', entityId: u._id });
  await notify(u.user._id, { type: 'review', title: status === 'reviewed' ? `Your update was reviewed${rating ? ` (${rating}★)` : ''}` : 'Your update needs revision', message: feedback.slice(0, 140), link: `/updates/${u._id}` });
  res.json(await WorkUpdate.findById(u._id).populate(POP));
});

r.post('/:id/react', async (req, res) => {
  const u = await WorkUpdate.findById(req.params.id);
  if (!u) throw notFound('Update not found');
  await loadTeam(req.user, u.team);
  const emoji = String(req.body.emoji || '').slice(0, 8);
  if (!['👍', '🎉', '🚀', '❤️', '👀', '🔥'].includes(emoji)) throw bad('Unsupported reaction');
  const idx = u.reactions.findIndex((x) => String(x.user) === String(req.user._id) && x.emoji === emoji);
  if (idx >= 0) u.reactions.splice(idx, 1);
  else u.reactions.push({ user: req.user._id, emoji });
  await u.save();
  res.json(u.reactions);
});

export default r;

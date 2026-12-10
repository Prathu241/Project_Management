import { Router } from 'express';
import Meeting from '../models/Meeting.js';
import Team from '../models/Team.js';
import { bad, forbidden, notFound } from '../middleware/error.js';
import { isAdmin } from '../roles.js';
import { pick } from '../utils/pick.js';
import { log } from '../utils/activity.js';
import { notify } from '../utils/notify.js';
import { loadTeam, visibleTeamsFilter } from '../utils/access.js';

const r = Router();
const FIELDS = ['title', 'agenda', 'scheduledAt', 'durationMins', 'mode', 'location', 'status', 'minutes', 'actionItems'];
const POP = [{ path: 'team', select: 'name slug members guide' }, { path: 'createdBy', select: 'name username' }, { path: 'attendance.user', select: 'name username avatarColor' }];

r.get('/', async (req, res) => {
  const teamIds = (await Team.find(visibleTeamsFilter(req.user)).select('_id')).map((t) => t._id);
  const filter = isAdmin(req.user) ? {} : { team: { $in: teamIds } };
  if (req.query.team) {
    await loadTeam(req.user, req.query.team);
    filter.team = req.query.team;
  }
  if (req.query.upcoming === 'true') filter.scheduledAt = { $gte: new Date(Date.now() - 3600000) };
  if (req.query.status) filter.status = req.query.status;
  res.json(await Meeting.find(filter).sort({ scheduledAt: req.query.upcoming === 'true' ? 1 : -1 }).limit(200).populate(POP));
});

r.post('/', async (req, res) => {
  const { team, role } = await loadTeam(req.user, req.body.team);
  if (!['admin', 'guide', 'lead'].includes(role)) throw forbidden('Only the guide or team lead can schedule meetings');
  const data = pick(req.body, FIELDS);
  if (!data.scheduledAt) throw bad('Pick a date and time');
  const m = await Meeting.create({ ...data, team: team._id, createdBy: req.user._id, status: 'scheduled' });
  await log(req, 'meeting.scheduled', `${req.user.name} scheduled "${m.title}" on ${m.scheduledAt.toUTCString()}`, { team, entityType: 'meeting', entityId: m._id });
  await notify([...team.members, team.guide], { type: 'meeting', title: `Meeting: ${m.title}`, message: new Date(m.scheduledAt).toLocaleString(), link: '/meetings' }, req.user._id);
  res.status(201).json(await Meeting.findById(m._id).populate(POP));
});

r.patch('/:id', async (req, res) => {
  const m = await Meeting.findById(req.params.id);
  if (!m) throw notFound('Meeting not found');
  const { team, role } = await loadTeam(req.user, m.team);
  if (!['admin', 'guide', 'lead'].includes(role)) throw forbidden();
  const data = pick(req.body, FIELDS);
  if (req.body.attendance) {
    if (!['admin', 'guide'].includes(role)) throw forbidden('Only the guide marks attendance');
    m.attendance = req.body.attendance.filter((a) => team.hasMember(a.user)).map((a) => ({ user: a.user, status: a.status }));
  }
  const prev = m.status;
  Object.assign(m, data);
  await m.save();
  if (data.status && data.status !== prev) {
    await log(req, `meeting.${data.status}`, `${req.user.name} marked "${m.title}" ${data.status}`, { team, entityType: 'meeting', entityId: m._id });
    if (data.status === 'cancelled') await notify([...team.members, team.guide], { type: 'meeting', title: `Cancelled: ${m.title}`, link: '/meetings' }, req.user._id);
  }
  res.json(await Meeting.findById(m._id).populate(POP));
});

r.delete('/:id', async (req, res) => {
  const m = await Meeting.findById(req.params.id);
  if (!m) throw notFound('Meeting not found');
  const { role } = await loadTeam(req.user, m.team);
  if (!['admin', 'guide'].includes(role) && String(m.createdBy) !== String(req.user._id)) throw forbidden();
  await m.deleteOne();
  res.json({ ok: true });
});

export default r;

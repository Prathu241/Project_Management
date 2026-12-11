import { Router } from 'express';
import Batch from '../models/Batch.js';
import Team from '../models/Team.js';
import User from '../models/User.js';
import { requireRole } from '../middleware/auth.js';
import { bad, notFound } from '../middleware/error.js';
import { pick } from '../utils/pick.js';
import { log } from '../utils/activity.js';

const r = Router();
const admins = requireRole('super_admin', 'admin');
const FIELDS = ['name', 'code', 'description', 'academicYear', 'startDate', 'endDate', 'minTeamSize', 'maxTeamSize', 'isActive', 'registrationOpen'];

r.get('/', async (_req, res) => {
  const batches = await Batch.find().sort({ createdAt: -1 }).lean();
  const [teams, students] = await Promise.all([
    Team.aggregate([{ $group: { _id: '$batch', n: { $sum: 1 } } }]),
    User.aggregate([{ $match: { role: { $in: ['member', 'team_lead'] } } }, { $group: { _id: '$batch', n: { $sum: 1 } } }]),
  ]);
  const t = Object.fromEntries(teams.map((x) => [String(x._id), x.n]));
  const s = Object.fromEntries(students.map((x) => [String(x._id), x.n]));
  res.json(batches.map((b) => ({ ...b, teamCount: t[String(b._id)] || 0, studentCount: s[String(b._id)] || 0 })));
});

r.post('/', admins, async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (Number(data.minTeamSize) > Number(data.maxTeamSize)) throw bad('Min team size cannot exceed max team size');
  const b = await Batch.create({ ...data, createdBy: req.user._id });
  await log(req, 'batch.created', `${req.user.name} created batch ${b.name}`, { entityType: 'batch', entityId: b._id });
  res.status(201).json(b);
});

r.patch('/:id', admins, async (req, res) => {
  const b = await Batch.findById(req.params.id);
  if (!b) throw notFound('Batch not found');
  Object.assign(b, pick(req.body, FIELDS));
  if (b.minTeamSize > b.maxTeamSize) throw bad('Min team size cannot exceed max team size');
  await b.save();
  await log(req, 'batch.updated', `${req.user.name} updated batch ${b.name}`, { entityType: 'batch', entityId: b._id });
  res.json(b);
});

r.delete('/:id', requireRole('super_admin'), async (req, res) => {
  if (await Team.exists({ batch: req.params.id })) throw bad('This batch has teams. Close it instead of deleting.');
  const b = await Batch.findByIdAndDelete(req.params.id);
  if (!b) throw notFound('Batch not found');
  await log(req, 'batch.deleted', `${req.user.name} deleted batch ${b.name}`);
  res.json({ ok: true });
});

export default r;

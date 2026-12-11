import { Router } from 'express';
import ProblemStatement, { DOMAINS } from '../models/ProblemStatement.js';
import Team from '../models/Team.js';
import { requireRole } from '../middleware/auth.js';
import { bad, notFound } from '../middleware/error.js';
import { pick, escapeRegex } from '../utils/pick.js';
import { log } from '../utils/activity.js';

const r = Router();
const admins = requireRole('super_admin', 'admin');
const FIELDS = ['code', 'title', 'description', 'domain', 'sdg', 'difficulty', 'tags', 'expectedOutcome', 'batch', 'maxTeams', 'isActive'];

r.get('/domains', (_req, res) => res.json(DOMAINS));

r.get('/', async (req, res) => {
  const { domain, q, batch, difficulty, available } = req.query;
  const filter = {};
  if (domain) filter.domain = domain;
  if (difficulty) filter.difficulty = difficulty;
  if (batch) filter.$or = [{ batch }, { batch: null }];
  if (req.user.role === 'member' || req.user.role === 'team_lead') filter.isActive = true;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$and = [{ $or: [{ title: rx }, { description: rx }, { code: rx }, { tags: rx }] }];
  }
  const items = await ProblemStatement.find(filter).sort({ code: 1 }).lean();
  const taken = await Team.aggregate([
    { $match: { problemStatement: { $ne: null }, status: { $ne: 'rejected' } } },
    { $group: { _id: '$problemStatement', n: { $sum: 1 } } },
  ]);
  const m = Object.fromEntries(taken.map((t) => [String(t._id), t.n]));
  let out = items.map((p) => ({ ...p, teamsTaken: m[String(p._id)] || 0 }));
  if (available === 'true') out = out.filter((p) => p.teamsTaken < p.maxTeams);
  res.json(out);
});

r.get('/:id', async (req, res) => {
  const p = await ProblemStatement.findById(req.params.id).populate('createdBy', 'name username');
  if (!p) throw notFound('Problem statement not found');
  const teams = await Team.find({ problemStatement: p._id, status: { $ne: 'rejected' } }).select('name slug status project.title').populate('lead', 'name username');
  res.json({ ...p.toObject(), teams, teamsTaken: teams.length });
});

r.post('/', admins, async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (!data.code) data.code = `PS${String((await ProblemStatement.countDocuments()) + 1).padStart(3, '0')}`;
  if (!data.batch) data.batch = null;
  const p = await ProblemStatement.create({ ...data, createdBy: req.user._id });
  await log(req, 'problem.created', `${req.user.name} published problem ${p.code}: ${p.title}`, { entityType: 'problem', entityId: p._id });
  res.status(201).json(p);
});

r.patch('/:id', admins, async (req, res) => {
  const p = await ProblemStatement.findById(req.params.id);
  if (!p) throw notFound('Problem statement not found');
  Object.assign(p, pick(req.body, FIELDS));
  if (!p.batch) p.batch = null;
  await p.save();
  await log(req, 'problem.updated', `${req.user.name} updated problem ${p.code}`, { entityType: 'problem', entityId: p._id });
  res.json(p);
});

r.delete('/:id', admins, async (req, res) => {
  if (await Team.exists({ problemStatement: req.params.id })) throw bad('Teams have picked this problem. Deactivate it instead.');
  const p = await ProblemStatement.findByIdAndDelete(req.params.id);
  if (!p) throw notFound('Problem statement not found');
  await log(req, 'problem.deleted', `${req.user.name} deleted problem ${p.code}`);
  res.json({ ok: true });
});

export default r;

import { Router } from 'express';
import Milestone from '../models/Milestone.js';
import Submission from '../models/Submission.js';
import Team from '../models/Team.js';
import { requireRole } from '../middleware/auth.js';
import { bad, notFound } from '../middleware/error.js';
import { isAdmin, isStudent } from '../roles.js';
import { pick } from '../utils/pick.js';
import { log } from '../utils/activity.js';
import { notify } from '../utils/notify.js';

const r = Router();
const admins = requireRole('super_admin', 'admin');
const FIELDS = ['batch', 'title', 'description', 'order', 'startDate', 'dueDate', 'weight', 'deliverables', 'rubric', 'allowLate'];

r.get('/', async (req, res) => {
  const filter = {};
  let myTeam = null;
  if (isStudent(req.user)) {
    if (req.user.team) myTeam = await Team.findById(req.user.team).select('batch');
    const batch = myTeam?.batch || req.user.batch;
    if (!batch) return res.json([]);
    filter.batch = batch;
  } else if (req.query.batch) filter.batch = req.query.batch;
  const items = await Milestone.find(filter).sort({ order: 1, dueDate: 1 }).populate('batch', 'name code');
  const ids = items.map((m) => m._id);
  let out = items.map((m) => m.toJSON());
  if (myTeam) {
    const subs = await Submission.find({ team: myTeam._id, milestone: { $in: ids } }).select('milestone status isLate version evaluation.total evaluation.maxTotal updatedAt');
    const map = Object.fromEntries(subs.map((s) => [String(s.milestone), s]));
    out = out.map((m) => {
      const s = map[String(m._id)]?.toObject();
      if (s && !m.resultsPublished) delete s.evaluation;
      return { ...m, mySubmission: s || null };
    });
  } else {
    const agg = await Submission.aggregate([
      { $match: { milestone: { $in: ids } } },
      { $group: { _id: { m: '$milestone', s: '$status' }, n: { $sum: 1 } } },
    ]);
    const stats = {};
    agg.forEach((a) => {
      const k = String(a._id.m);
      stats[k] = stats[k] || {};
      stats[k][a._id.s] = a.n;
    });
    out = out.map((m) => ({ ...m, submissionStats: stats[String(m._id)] || {} }));
  }
  res.json(out);
});

r.get('/:id', async (req, res) => {
  const m = await Milestone.findById(req.params.id).populate('batch', 'name code');
  if (!m) throw notFound('Milestone not found');
  res.json(m);
});

function validate(data) {
  if (data.rubric) {
    if (!Array.isArray(data.rubric) || !data.rubric.length) throw bad('Add at least one rubric criterion');
    data.rubric = data.rubric.filter((x) => x.criterion).map((x) => ({ ...x, maxScore: Number(x.maxScore) }));
  }
  if (data.startDate && data.dueDate && new Date(data.startDate) > new Date(data.dueDate)) throw bad('Start date must be before due date');
}

r.post('/', admins, async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (!data.rubric) data.rubric = [{ criterion: 'Overall quality', maxScore: 10 }];
  validate(data);
  const m = await Milestone.create({ ...data, createdBy: req.user._id });
  await log(req, 'milestone.created', `${req.user.name} created milestone ${m.title}`, { entityType: 'milestone', entityId: m._id });
  const teams = await Team.find({ batch: m.batch }).select('members');
  await notify(teams.flatMap((t) => t.members), { type: 'milestone', title: `New milestone: ${m.title}`, message: `Due ${m.dueDate.toDateString()}`, link: '/milestones' });
  res.status(201).json(m);
});

r.patch('/:id', admins, async (req, res) => {
  const m = await Milestone.findById(req.params.id);
  if (!m) throw notFound('Milestone not found');
  const data = pick(req.body, FIELDS);
  validate({ ...m.toObject(), ...data });
  if (data.rubric && (await Submission.exists({ milestone: m._id, status: 'graded' }))) throw bad('Rubric is locked once grading has started');
  if (data.rubric) validate(data);
  Object.assign(m, data);
  await m.save();
  await log(req, 'milestone.updated', `${req.user.name} updated milestone ${m.title}`, { entityType: 'milestone', entityId: m._id });
  res.json(m);
});

r.post('/:id/publish', admins, async (req, res) => {
  const m = await Milestone.findById(req.params.id);
  if (!m) throw notFound('Milestone not found');
  m.resultsPublished = req.body.published !== false;
  await m.save();
  if (m.resultsPublished) {
    const subs = await Submission.find({ milestone: m._id, status: 'graded' }).populate('team', 'members slug');
    for (const s of subs) await notify(s.team.members, { type: 'result', title: `Results published: ${m.title}`, message: `Score ${s.evaluation.total}/${s.evaluation.maxTotal}`, link: `/submissions/${s._id}` });
  }
  await log(req, 'milestone.results', `${req.user.name} ${m.resultsPublished ? 'published' : 'unpublished'} results for ${m.title}`, { entityType: 'milestone', entityId: m._id });
  res.json(m);
});

r.delete('/:id', admins, async (req, res) => {
  if (await Submission.exists({ milestone: req.params.id })) throw bad('Milestone has submissions and cannot be deleted');
  const m = await Milestone.findByIdAndDelete(req.params.id);
  if (!m) throw notFound('Milestone not found');
  await log(req, 'milestone.deleted', `${req.user.name} deleted milestone ${m.title}`);
  res.json({ ok: true });
});

export default r;

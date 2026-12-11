import { Router } from 'express';
import Submission from '../models/Submission.js';
import Milestone from '../models/Milestone.js';
import Team from '../models/Team.js';
import { upload, fileMeta } from '../middleware/upload.js';
import { bad, forbidden, notFound } from '../middleware/error.js';
import { isAdmin } from '../roles.js';
import { log } from '../utils/activity.js';
import { notify } from '../utils/notify.js';
import { loadTeam, visibleTeamsFilter } from '../utils/access.js';
import { shingles, jaccard, sharedPhrases } from '../utils/similarity.js';

const r = Router();
const POP = [
  { path: 'milestone', select: 'title dueDate rubric resultsPublished weight deliverables order' },
  { path: 'team', select: 'name slug members lead guide' },
  { path: 'submittedBy', select: 'name username avatarColor' },
  { path: 'contributions.user', select: 'name username avatarColor' },
  { path: 'evaluation.gradedBy', select: 'name username' },
  { path: 'history.by', select: 'name username' },
];

/** Students only see scores once results are published. */
function shape(sub, role) {
  const o = sub.toObject ? sub.toObject({ virtuals: true }) : sub;
  if (['lead', 'member'].includes(role) && !o.milestone?.resultsPublished) {
    delete o.evaluation;
    o.resultsHidden = o.status === 'graded';
  }
  return o;
}

const parseJSON = (v, fallback) => {
  if (v === undefined || v === '') return fallback;
  if (typeof v !== 'string') return v;
  try {
    return JSON.parse(v);
  } catch {
    throw bad('Malformed request data');
  }
};

r.get('/', async (req, res) => {
  const { milestone, team, status } = req.query;
  const teamIds = (await Team.find(visibleTeamsFilter(req.user)).select('_id')).map((t) => t._id);
  const filter = isAdmin(req.user) ? {} : { team: { $in: teamIds } };
  if (milestone) filter.milestone = milestone;
  if (team) {
    await loadTeam(req.user, team);
    filter.team = team;
  }
  if (status) filter.status = status;
  const subs = await Submission.find(filter).sort({ updatedAt: -1 }).populate(POP).limit(200);
  const role = isAdmin(req.user) ? 'admin' : req.user.role === 'guide' ? 'guide' : 'member';
  res.json(subs.map((s) => shape(s, role)));
});

r.get('/:id', async (req, res) => {
  const s = await Submission.findById(req.params.id).populate(POP);
  if (!s) throw notFound('Submission not found');
  const { role } = await loadTeam(req.user, s.team._id);
  res.json({ ...shape(s, role), myRole: role });
});

r.post('/milestone/:milestoneId', upload.array('files', 5), async (req, res) => {
  const m = await Milestone.findById(req.params.milestoneId);
  if (!m) throw notFound('Milestone not found');
  if (!req.user.team) throw bad('You are not in a team');
  const { team, role } = await loadTeam(req.user, req.user.team);
  if (role !== 'lead') throw forbidden('Only the team lead submits milestones (members contribute via tasks & updates)');
  if (team.status !== 'approved') throw bad('Your team must be approved before submitting');
  if (String(m.batch) !== String(team.batch)) throw bad('This milestone is not for your batch');
  const now = new Date();
  if (m.startDate && now < m.startDate) throw bad(`Submissions open on ${m.startDate.toDateString()}`);
  const isLate = now > m.dueDate;
  if (isLate && !m.allowLate) throw bad('The deadline has passed and late submissions are closed');

  const contributions = parseJSON(req.body.contributions, []);
  if (contributions.length) {
    const sum = contributions.reduce((s, c) => s + Number(c.percent || 0), 0);
    if (Math.round(sum) !== 100) throw bad(`Contribution split must add up to 100% (got ${sum}%)`);
    for (const c of contributions) if (!team.hasMember(c.user)) throw bad('Contributions must be from team members');
  }
  const links = parseJSON(req.body.links, []).filter((l) => l && l.url);
  const files = (req.files || []).map(fileMeta);
  if (!req.body.content?.trim() && !links.length && !files.length) throw bad('Add a description, a link or a file');

  let s = await Submission.findOne({ milestone: m._id, team: team._id });
  if (s) {
    if (['graded', 'under_review'].includes(s.status)) throw bad(`Submission is ${s.status.replace('_', ' ')} and locked`);
    s.version += 1;
    s.content = req.body.content || '';
    s.links = links;
    s.files = files.length ? files : req.body.keepFiles === 'true' ? s.files : [];
    s.contributions = contributions;
    s.reflection = req.body.reflection || '';
    s.status = 'submitted';
    s.isLate = isLate;
    s.submittedBy = req.user._id;
    s.history.push({ status: 'resubmitted', by: req.user._id, note: `v${s.version}` });
    await s.save();
  } else {
    s = await Submission.create({
      milestone: m._id,
      team: team._id,
      batch: team.batch,
      submittedBy: req.user._id,
      content: req.body.content || '',
      links,
      files,
      contributions,
      reflection: req.body.reflection || '',
      isLate,
      history: [{ status: 'submitted', by: req.user._id }],
    });
  }
  await log(req, 'submission.created', `${req.user.name} submitted ${m.title}${s.version > 1 ? ` (v${s.version})` : ''}${isLate ? ' — late' : ''}`, { team, entityType: 'submission', entityId: s._id });
  await notify([team.guide, ...team.members], { type: 'submission', title: `${team.name} submitted ${m.title}`, link: `/submissions/${s._id}` }, req.user._id);
  res.status(201).json(shape(await Submission.findById(s._id).populate(POP), 'lead'));
});

r.post('/:id/status', async (req, res) => {
  const s = await Submission.findById(req.params.id).populate('milestone', 'title');
  if (!s) throw notFound('Submission not found');
  const { team, role } = await loadTeam(req.user, s.team);
  if (!['admin', 'guide'].includes(role)) throw forbidden('Only the guide or an admin can review');
  const { status, note = '' } = req.body;
  if (!['under_review', 'redo_requested', 'submitted'].includes(status)) throw bad('Invalid status');
  if (status === 'redo_requested' && !note.trim()) throw bad('Explain what needs to be redone');
  s.status = status;
  s.history.push({ status, by: req.user._id, note });
  await s.save();
  await log(req, `submission.${status}`, `${req.user.name} marked ${s.milestone.title} as ${status.replace('_', ' ')}`, { team, entityType: 'submission', entityId: s._id });
  await notify(team.members, { type: 'submission', title: status === 'redo_requested' ? `Redo requested: ${s.milestone.title}` : `${s.milestone.title} is ${status.replace('_', ' ')}`, message: note, link: `/submissions/${s._id}` });
  res.json({ ok: true });
});

r.post('/:id/grade', async (req, res) => {
  const s = await Submission.findById(req.params.id);
  if (!s) throw notFound('Submission not found');
  const m = await Milestone.findById(s.milestone);
  const { team, role } = await loadTeam(req.user, s.team);
  if (!['admin', 'guide'].includes(role)) throw forbidden('Only the guide or an admin can grade');
  if (m.resultsPublished && role !== 'admin') throw bad('Results are published. Ask an admin to unpublish before regrading.');
  const input = Array.isArray(req.body.scores) ? req.body.scores : [];
  const scores = m.rubric.map((rb) => {
    const given = input.find((x) => x.criterion === rb.criterion);
    const score = Number(given?.score);
    if (!given || Number.isNaN(score) || score < 0 || score > rb.maxScore) throw bad(`Score for "${rb.criterion}" must be 0-${rb.maxScore}`);
    return { criterion: rb.criterion, score, maxScore: rb.maxScore, comment: given.comment || '' };
  });
  s.evaluation = {
    scores,
    total: scores.reduce((a, b) => a + b.score, 0),
    maxTotal: scores.reduce((a, b) => a + b.maxScore, 0),
    feedback: req.body.feedback || '',
    gradedBy: req.user._id,
    gradedAt: new Date(),
  };
  s.status = 'graded';
  s.history.push({ status: 'graded', by: req.user._id, note: `${s.evaluation.total}/${s.evaluation.maxTotal}` });
  await s.save();
  await log(req, 'submission.graded', `${req.user.name} graded ${m.title} for ${team.name}`, { team, entityType: 'submission', entityId: s._id });
  await notify(team.members, { type: 'submission', title: `${m.title} has been evaluated`, message: m.resultsPublished ? `Score ${s.evaluation.total}/${s.evaluation.maxTotal}` : 'Scores will be visible when results are published', link: `/submissions/${s._id}` });
  res.json(s);
});

// Similarity check against every other submission of the same milestone
r.get('/:id/similarity', async (req, res) => {
  const s = await Submission.findById(req.params.id);
  if (!s) throw notFound('Submission not found');
  const { role } = await loadTeam(req.user, s.team);
  if (!['admin', 'guide'].includes(role)) throw forbidden('Only staff can run similarity checks');
  const text = (x) => `${x.content || ''} ${x.reflection || ''}`;
  const mine = shingles(text(s));
  const others = await Submission.find({ milestone: s.milestone, _id: { $ne: s._id } }).populate('team', 'name slug');
  const matches = others.map((o) => {
    const sh = shingles(text(o));
    return { submission: o._id, team: o.team, score: Math.round(jaccard(mine, sh) * 1000) / 10, shared: sharedPhrases(mine, sh) };
  }).sort((a, b) => b.score - a.score);
  const sharedLinks = others.filter((o) => o.links?.some((l) => s.links?.some((m) => m.url && m.url === l.url))).map((o) => o.team?.name);
  res.json({ words: mine.size, compared: others.length, matches, sharedLinks, verdict: matches[0]?.score >= 40 ? 'high' : matches[0]?.score >= 15 ? 'medium' : 'low' });
});

export default r;

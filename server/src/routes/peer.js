import { Router } from 'express';
import PeerReview, { PEER_CRITERIA } from '../models/PeerReview.js';
import Milestone from '../models/Milestone.js';
import Team from '../models/Team.js';
import { bad, forbidden, notFound } from '../middleware/error.js';
import { loadTeam } from '../utils/access.js';
import { isStudent } from '../roles.js';

const r = Router();

// What I (a student) still need to review for a milestone
r.get('/milestone/:id', async (req, res) => {
  if (!isStudent(req.user) || !req.user.team) throw forbidden('Only team members do peer reviews');
  const m = await Milestone.findById(req.params.id);
  if (!m) throw notFound('Milestone not found');
  const team = await Team.findById(req.user.team).populate('members', 'name username avatarColor');
  const mine = await PeerReview.find({ milestone: m._id, reviewer: req.user._id });
  const done = Object.fromEntries(mine.map((x) => [String(x.reviewee), x]));
  res.json({
    criteria: PEER_CRITERIA,
    teammates: team.members.filter((x) => String(x._id) !== String(req.user._id)).map((x) => ({ ...x.toObject(), review: done[String(x._id)] || null })),
  });
});

r.post('/', async (req, res) => {
  if (!isStudent(req.user) || !req.user.team) throw forbidden('Only team members do peer reviews');
  const { milestone, reviewee, ratings = {}, comment = '' } = req.body;
  const team = await Team.findById(req.user.team);
  if (!team.hasMember(reviewee) || String(reviewee) === String(req.user._id)) throw bad('Review a teammate (not yourself)');
  const m = await Milestone.findById(milestone);
  if (!m || String(m.batch) !== String(team.batch)) throw bad('Invalid milestone');
  for (const c of PEER_CRITERIA) if (!(ratings[c] >= 1 && ratings[c] <= 5)) throw bad(`Rate ${c} from 1 to 5`);
  const doc = await PeerReview.findOneAndUpdate(
    { milestone, reviewer: req.user._id, reviewee },
    { team: team._id, ratings: Object.fromEntries(PEER_CRITERIA.map((c) => [c, Number(ratings[c])])), comment },
    { upsert: true, new: true, runValidators: true }
  );
  res.status(201).json(doc);
});

// Aggregated, anonymous 360° summary for staff
r.get('/team/:teamId', async (req, res) => {
  const { team, role } = await loadTeam(req.user, req.params.teamId, { populate: { path: 'members', select: 'name username avatarColor' } });
  if (!['admin', 'guide'].includes(role)) throw forbidden('Peer feedback is visible to guides and admins only');
  const filter = { team: team._id };
  if (req.query.milestone) filter.milestone = req.query.milestone;
  const reviews = await PeerReview.find(filter);
  const summary = team.members.map((mem) => {
    const got = reviews.filter((x) => String(x.reviewee) === String(mem._id));
    const avg = Object.fromEntries(PEER_CRITERIA.map((c) => [c, got.length ? Math.round((got.reduce((a, x) => a + x.ratings[c], 0) / got.length) * 10) / 10 : null]));
    const overall = got.length ? Math.round((PEER_CRITERIA.reduce((a, c) => a + avg[c], 0) / PEER_CRITERIA.length) * 10) / 10 : null;
    return { member: mem, count: got.length, avg, overall, comments: got.map((x) => x.comment).filter(Boolean) };
  });
  const expected = team.members.length * (team.members.length - 1);
  res.json({ criteria: PEER_CRITERIA, summary, submitted: reviews.length, expected });
});

export default r;

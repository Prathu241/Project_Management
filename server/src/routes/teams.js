import { Router } from 'express';
import mongoose from 'mongoose';
import Team, { newInviteCode } from '../models/Team.js';
import User from '../models/User.js';
import Batch from '../models/Batch.js';
import ProblemStatement from '../models/ProblemStatement.js';
import Task from '../models/Task.js';
import WorkUpdate from '../models/WorkUpdate.js';
import Submission from '../models/Submission.js';
import Meeting from '../models/Meeting.js';
import Comment from '../models/Comment.js';
import Activity from '../models/Activity.js';
import { requireRole } from '../middleware/auth.js';
import { bad, forbidden, notFound } from '../middleware/error.js';
import { isAdmin, isStudent } from '../roles.js';
import { pick, slugify, escapeRegex } from '../utils/pick.js';
import { log } from '../utils/activity.js';
import { notify } from '../utils/notify.js';
import { loadTeam, teamRole, visibleTeamsFilter } from '../utils/access.js';
import { teamHealth } from '../utils/stats.js';

const r = Router();
const admins = requireRole('super_admin', 'admin');
const USER_SEL = 'name username email avatarColor role rollNo department';
const POP = [
  { path: 'lead', select: USER_SEL },
  { path: 'members', select: USER_SEL },
  { path: 'guide', select: USER_SEL },
  { path: 'problemStatement', select: 'code title domain difficulty' },
  { path: 'batch', select: 'name code minTeamSize maxTeamSize' },
];

async function uniqueSlug(name) {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; await Team.exists({ slug }); i += 1) slug = `${base}-${i}`;
  return slug;
}

async function assertProblemAvailable(psId, exceptTeam) {
  if (!psId) return null;
  const ps = await ProblemStatement.findById(psId);
  if (!ps || !ps.isActive) throw bad('That problem statement is not available');
  const taken = await Team.countDocuments({ problemStatement: ps._id, status: { $ne: 'rejected' }, _id: { $ne: exceptTeam } });
  if (taken >= ps.maxTeams) throw bad(`${ps.code} already has the maximum of ${ps.maxTeams} teams`);
  return ps;
}

const idOrSlug = (v) => (mongoose.isValidObjectId(v) ? { _id: v } : { slug: String(v).toLowerCase() });
async function resolveId(v) {
  const t = await Team.findOne(idOrSlug(v)).select('_id');
  if (!t) throw notFound('Team not found');
  return t._id;
}

r.get('/', async (req, res) => {
  const { batch, status, q, guide, health } = req.query;
  const filter = visibleTeamsFilter(req.user);
  if (batch) filter.batch = batch;
  if (status) filter.status = status;
  if (guide === 'none' && isAdmin(req.user)) filter.guide = null;
  else if (guide && isAdmin(req.user)) filter.guide = guide;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { 'project.title': rx }];
  }
  const teams = await Team.find(filter).sort({ createdAt: -1 }).populate(POP).select('-inviteCode');
  if (health !== 'true') return res.json(teams);
  const out = await Promise.all(teams.map(async (t) => ({ ...t.toObject(), health: await teamHealth(t) })));
  res.json(out);
});

r.post('/', async (req, res) => {
  const adminMode = isAdmin(req.user);
  if (!adminMode && req.user.role !== 'team_lead') throw forbidden('Only team leads can create a team. Members join with an invite code.');
  const lead = adminMode && req.body.lead ? await User.findById(req.body.lead) : req.user;
  if (!lead) throw bad('Lead not found');
  if (lead.team) throw bad(`${lead.name} is already in a team`);
  const batchId = req.body.batch || lead.batch;
  if (!batchId) throw bad('Pick a batch for the team');
  const batch = await Batch.findById(batchId);
  if (!batch || !batch.isActive) throw bad('Batch not found or closed');
  if (!batch.registrationOpen && !adminMode) throw bad('Team registration is closed for this batch');
  await assertProblemAvailable(req.body.problemStatement);
  const team = await Team.create({
    name: req.body.name,
    slug: await uniqueSlug(req.body.name || 'team'),
    batch: batch._id,
    lead: lead._id,
    members: [lead._id],
    problemStatement: req.body.problemStatement || null,
    project: pick(req.body.project || {}, ['title', 'abstract', 'techStack', 'repoUrl', 'demoUrl', 'readme']),
  });
  lead.team = team._id;
  if (!lead.batch) lead.batch = batch._id;
  if (isStudent(lead) && lead.role !== 'team_lead') lead.role = 'team_lead';
  await lead.save();
  await log(req, 'team.created', `${req.user.name} created team ${team.name}`, { team, entityType: 'team', entityId: team._id });
  const adminsList = await User.find({ role: { $in: ['admin', 'super_admin'] }, isActive: true }).select('_id');
  await notify(adminsList.map((a) => a._id), { type: 'team', title: `New team awaiting approval: ${team.name}`, link: `/teams/${team.slug}` }, req.user._id);
  res.status(201).json(await Team.findById(team._id).populate(POP));
});

r.post('/join', async (req, res) => {
  if (!isStudent(req.user)) throw forbidden('Only students can join teams');
  if (req.user.team) throw bad('You are already in a team. Leave it first.');
  const code = String(req.body.inviteCode || '').trim().toUpperCase();
  const team = await Team.findOne({ inviteCode: code }).populate('batch');
  if (!team) throw bad('Invalid invite code');
  if (team.locked) throw bad('This team is locked and not accepting members');
  if (team.status === 'rejected' || team.status === 'completed') throw bad(`This team is ${team.status}`);
  if (req.user.batch && String(req.user.batch) !== String(team.batch._id)) throw bad('This team belongs to a different batch');
  if (team.members.length >= team.batch.maxTeamSize) throw bad(`Team is full (max ${team.batch.maxTeamSize})`);
  team.members.push(req.user._id);
  await team.save();
  req.user.team = team._id;
  if (!req.user.batch) req.user.batch = team.batch._id;
  await req.user.save();
  await log(req, 'team.joined', `${req.user.name} joined ${team.name}`, { team, entityType: 'team', entityId: team._id });
  await notify([team.lead, team.guide], { type: 'team', title: `${req.user.name} joined ${team.name}`, link: `/teams/${team.slug}/members` }, req.user._id);
  res.json({ slug: team.slug, _id: team._id });
});

r.get('/:id', async (req, res) => {
  const { team, role } = await loadTeam(req.user, await resolveId(req.params.id), { populate: POP });
  const [health, submissions, openMeetings] = await Promise.all([
    teamHealth(team),
    Submission.countDocuments({ team: team._id }),
    Meeting.countDocuments({ team: team._id, status: 'scheduled', scheduledAt: { $gte: new Date() } }),
  ]);
  const out = team.toObject();
  if (!['admin', 'lead'].includes(role)) delete out.inviteCode;
  res.json({ ...out, myRole: role, health, counts: { submissions, upcomingMeetings: openMeetings } });
});

r.patch('/:id', async (req, res) => {
  const { team, role } = await loadTeam(req.user, req.params.id);
  if (!['admin', 'lead'].includes(role)) throw forbidden('Only the team lead can edit the team');
  if (req.body.name && req.body.name !== team.name) team.name = req.body.name;
  if (req.body.project) {
    const p = pick(req.body.project, ['title', 'abstract', 'techStack', 'repoUrl', 'demoUrl', 'readme']);
    Object.assign(team.project, p);
  }
  if (req.body.problemStatement !== undefined && String(req.body.problemStatement || '') !== String(team.problemStatement || '')) {
    if (role !== 'admin' && team.status !== 'pending') throw bad('Problem statement is frozen after approval. Ask an admin.');
    await assertProblemAvailable(req.body.problemStatement, team._id);
    team.problemStatement = req.body.problemStatement || null;
  }
  if (req.body.locked !== undefined) team.locked = !!req.body.locked;
  await team.save();
  await log(req, 'team.updated', `${req.user.name} updated team details`, { team, entityType: 'team', entityId: team._id });
  res.json(await Team.findById(team._id).populate(POP));
});

r.post('/:id/status', admins, async (req, res) => {
  const { status, note = '' } = req.body;
  if (!['pending', 'approved', 'rejected', 'completed'].includes(status)) throw bad('Invalid status');
  const team = await Team.findById(req.params.id);
  if (!team) throw notFound('Team not found');
  team.status = status;
  team.statusNote = note;
  if (status === 'approved') {
    team.approvedBy = req.user._id;
    team.approvedAt = new Date();
  }
  await team.save();
  await log(req, `team.${status}`, `${req.user.name} marked ${team.name} as ${status}`, { team, entityType: 'team', entityId: team._id, meta: { note } });
  await notify(team.members, { type: 'team', title: `Your team was ${status}`, message: note, link: `/teams/${team.slug}` });
  res.json(team);
});

r.post('/:id/guide', admins, async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) throw notFound('Team not found');
  let guide = null;
  if (req.body.guideId) {
    guide = await User.findById(req.body.guideId);
    if (!guide || guide.role !== 'guide') throw bad('Selected user is not a guide');
    const load = await Team.countDocuments({ guide: guide._id, _id: { $ne: team._id } });
    if (load >= guide.maxTeams && !req.body.force) throw bad(`${guide.name} already mentors ${load}/${guide.maxTeams} teams`);
  }
  team.guide = guide?._id || null;
  await team.save();
  await log(req, 'team.guide_assigned', guide ? `${req.user.name} assigned ${guide.name} as guide of ${team.name}` : `${req.user.name} removed the guide of ${team.name}`, { team, entityType: 'team', entityId: team._id });
  if (guide) {
    await notify(guide._id, { type: 'team', title: `You are now guiding ${team.name}`, link: `/teams/${team.slug}` });
    await notify(team.members, { type: 'team', title: `${guide.name} is your guide`, link: `/teams/${team.slug}` });
  }
  res.json(await Team.findById(team._id).populate(POP));
});

r.post('/:id/members', async (req, res) => {
  const { team, role } = await loadTeam(req.user, req.params.id);
  if (role !== 'admin') throw forbidden();
  const user = await User.findById(req.body.userId);
  if (!user || !isStudent(user)) throw bad('Only students can be added');
  if (user.team) throw bad(`${user.name} is already in a team`);
  team.members.push(user._id);
  await team.save();
  user.team = team._id;
  user.batch = user.batch || team.batch;
  await user.save();
  await log(req, 'team.member_added', `${req.user.name} added ${user.name} to ${team.name}`, { team });
  await notify(user._id, { type: 'team', title: `You were added to ${team.name}`, link: `/teams/${team.slug}` });
  res.json({ ok: true });
});

r.delete('/:id/members/:userId', async (req, res) => {
  const { team, role } = await loadTeam(req.user, req.params.id);
  const self = String(req.params.userId) === String(req.user._id);
  if (!self && !['admin', 'lead'].includes(role)) throw forbidden();
  if (String(team.lead) === String(req.params.userId)) throw bad('Transfer leadership before the lead leaves');
  if (!team.hasMember(req.params.userId)) throw bad('Not a member of this team');
  team.members.pull(req.params.userId);
  await team.save();
  const user = await User.findByIdAndUpdate(req.params.userId, { team: null }, { new: true });
  await Task.updateMany({ team: team._id }, { $pull: { assignees: user._id } });
  await log(req, 'team.member_removed', self ? `${user.name} left ${team.name}` : `${req.user.name} removed ${user.name} from ${team.name}`, { team });
  if (!self) await notify(user._id, { type: 'team', title: `You were removed from ${team.name}` });
  res.json({ ok: true });
});

r.post('/:id/transfer-lead', async (req, res) => {
  const { team, role } = await loadTeam(req.user, req.params.id);
  if (!['admin', 'lead'].includes(role)) throw forbidden();
  if (!team.hasMember(req.body.userId)) throw bad('New lead must be a team member');
  const [oldLead, newLead] = await Promise.all([User.findById(team.lead), User.findById(req.body.userId)]);
  team.lead = newLead._id;
  await team.save();
  if (newLead.role === 'member') newLead.role = 'team_lead';
  if (oldLead && oldLead.role === 'team_lead') oldLead.role = 'member';
  await Promise.all([newLead.save(), oldLead?.save()]);
  await log(req, 'team.lead_transferred', `${newLead.name} is now the lead of ${team.name}`, { team });
  await notify(team.members, { type: 'team', title: `${newLead.name} is now team lead`, link: `/teams/${team.slug}` }, req.user._id);
  res.json({ ok: true });
});

r.post('/:id/invite-code', async (req, res) => {
  const { team, role } = await loadTeam(req.user, req.params.id);
  if (!['admin', 'lead'].includes(role)) throw forbidden();
  team.inviteCode = newInviteCode();
  await team.save();
  res.json({ inviteCode: team.inviteCode });
});

r.get('/:id/activity', async (req, res) => {
  const { team } = await loadTeam(req.user, req.params.id);
  const items = await Activity.find({ team: team._id }).sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 50, 200)).populate('actor', 'name username avatarColor');
  res.json(items);
});

r.delete('/:id', admins, async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) throw notFound('Team not found');
  await Promise.all([
    User.updateMany({ team: team._id }, { team: null }),
    Task.deleteMany({ team: team._id }),
    WorkUpdate.deleteMany({ team: team._id }),
    Submission.deleteMany({ team: team._id }),
    Meeting.deleteMany({ team: team._id }),
    Comment.deleteMany({ team: team._id }),
  ]);
  await team.deleteOne();
  await log(req, 'team.deleted', `${req.user.name} deleted team ${team.name}`);
  res.json({ ok: true });
});

// Certificate data (printable on the client)
r.get('/:id/certificate', async (req, res) => {
  const { team, role } = await loadTeam(req.user, await resolveId(req.params.id), { populate: POP });
  if (!['approved', 'completed'].includes(team.status)) throw bad('Certificates are issued to approved or completed teams');
  const forUser = req.query.user && role === 'admin' ? req.query.user : req.user._id;
  const person = team.members.find((m) => String(m._id) === String(forUser));
  res.json({
    kind: team.status === 'completed' ? 'Completion' : 'Participation',
    recipients: role === 'admin' || role === 'guide' ? team.members : [person].filter(Boolean),
    team: { name: team.name, project: team.project?.title, problem: team.problemStatement, batch: team.batch, guide: team.guide?.name },
    issuedAt: team.updatedAt,
    certId: `PH-${String(team._id).slice(-6).toUpperCase()}`,
  });
});

export { teamRole };
export default r;

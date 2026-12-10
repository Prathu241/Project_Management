import { Router } from 'express';
import User from '../models/User.js';
import Team from '../models/Team.js';
import Task from '../models/Task.js';
import WorkUpdate from '../models/WorkUpdate.js';
import Milestone from '../models/Milestone.js';
import Submission from '../models/Submission.js';
import Meeting from '../models/Meeting.js';
import ProblemStatement from '../models/ProblemStatement.js';
import Activity from '../models/Activity.js';
import { requireRole } from '../middleware/auth.js';
import { isAdmin, isStudent } from '../roles.js';
import { dayStart, heatmap, streaks, teamHealth } from '../utils/stats.js';
import { toCSV } from '../utils/csv.js';

const r = Router();
const admins = requireRole('super_admin', 'admin');
const DAY = 86400000;
const ACTOR = { path: 'actor', select: 'name username avatarColor' };

const countBy = async (Model, field, match = {}) =>
  Object.fromEntries((await Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }])).map((x) => [x._id ?? 'none', x.n]));

async function upcoming(batch, teamIds) {
  const [milestones, meetings] = await Promise.all([
    Milestone.find({ ...(batch && { batch }), dueDate: { $gte: new Date(Date.now() - DAY) } }).sort({ dueDate: 1 }).limit(5).select('title dueDate weight'),
    Meeting.find({ ...(teamIds && { team: { $in: teamIds } }), status: 'scheduled', scheduledAt: { $gte: new Date(Date.now() - 3600000) } })
      .sort({ scheduledAt: 1 }).limit(5).populate('team', 'name slug'),
  ]);
  return { milestones, meetings };
}

async function updatesPerDay(match, days = 14) {
  const since = new Date(dayStart().getTime() - (days - 1) * DAY);
  const rows = await WorkUpdate.aggregate([
    { $match: { ...match, date: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, n: { $sum: 1 } } },
  ]);
  const m = Object.fromEntries(rows.map((x) => [x._id, x.n]));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(since.getTime() + i * DAY).toISOString().slice(0, 10);
    return { date: d, updates: m[d] || 0 };
  });
}

r.get('/dashboard', async (req, res) => {
  const u = req.user;
  if (isStudent(u)) {
    const team = u.team ? await Team.findById(u.team).populate('guide', 'name username avatarColor').populate('problemStatement', 'code title') : null;
    const days = await WorkUpdate.distinct('date', { user: u._id });
    const [myTasks, health, activity, map, weekUpdates, up] = await Promise.all([
      Task.find({ assignees: u._id, status: { $ne: 'done' } }).sort({ dueDate: 1 }).limit(8).select('number title status priority dueDate team'),
      team ? teamHealth(team) : null,
      team ? Activity.find({ team: team._id }).sort({ createdAt: -1 }).limit(12).populate(ACTOR) : [],
      heatmap({ user: u._id }),
      WorkUpdate.countDocuments({ user: u._id, date: { $gte: new Date(Date.now() - 7 * DAY) } }),
      upcoming(team?.batch || u.batch, team ? [team._id] : []),
    ]);
    const postedToday = days.some((d) => dayStart(d).getTime() === dayStart().getTime());
    return res.json({ kind: 'student', team, health, myTasks, activity, heatmap: map, streak: streaks(days.map((d) => new Date(d).toISOString().slice(0, 10))), weekUpdates, postedToday, ...up });
  }

  if (u.role === 'guide') {
    const teams = await Team.find({ guide: u._id }).populate('lead', 'name username avatarColor').populate('problemStatement', 'code title');
    const ids = teams.map((t) => t._id);
    const [withHealth, pendingUpdates, pendingSubs, activity, up, perDay] = await Promise.all([
      Promise.all(teams.map(async (t) => ({ ...t.toObject(), health: await teamHealth(t) }))),
      WorkUpdate.countDocuments({ team: { $in: ids }, status: 'submitted' }),
      Submission.countDocuments({ team: { $in: ids }, status: { $in: ['submitted', 'under_review'] } }),
      Activity.find({ team: { $in: ids } }).sort({ createdAt: -1 }).limit(15).populate(ACTOR),
      upcoming(null, ids),
      updatesPerDay({ team: { $in: ids } }),
    ]);
    return res.json({ kind: 'guide', teams: withHealth, pendingUpdates, pendingSubs, activity, updatesPerDay: perDay, ...up });
  }

  // admin / super admin
  const [usersByRole, teamsByStatus, subsByStatus, domains, problems, unassigned, activity, perDay, up, recentUsers, teams] = await Promise.all([
    countBy(User, 'role'),
    countBy(Team, 'status'),
    countBy(Submission, 'status'),
    Team.aggregate([
      { $match: { problemStatement: { $ne: null } } },
      { $lookup: { from: 'problemstatements', localField: 'problemStatement', foreignField: '_id', as: 'ps' } },
      { $unwind: '$ps' },
      { $group: { _id: '$ps.domain', n: { $sum: 1 } } },
      { $sort: { n: -1 } },
    ]),
    ProblemStatement.countDocuments({ isActive: true }),
    Team.countDocuments({ guide: null, status: { $ne: 'rejected' } }),
    Activity.find({ action: { $ne: 'user.login' } }).sort({ createdAt: -1 }).limit(15).populate(ACTOR),
    updatesPerDay({}),
    upcoming(null, null),
    User.find().sort({ createdAt: -1 }).limit(5).select('name username role avatarColor createdAt'),
    Team.find({ status: 'approved' }).select('name slug members batch guide'),
  ]);
  const healths = await Promise.all(teams.slice(0, 100).map(async (t) => ({ _id: t._id, name: t.name, slug: t.slug, health: await teamHealth(t) })));
  res.json({
    kind: 'admin',
    usersByRole,
    teamsByStatus,
    subsByStatus,
    domains: domains.map((d) => ({ domain: d._id, teams: d.n })),
    problems,
    unassigned,
    activity,
    updatesPerDay: perDay,
    recentUsers,
    atRisk: healths.filter((h) => h.health.label !== 'healthy').sort((a, b) => a.health.score - b.health.score).slice(0, 6),
    ...up,
  });
});

async function leaderboard(batch, includeUnpublished) {
  const teamFilter = { status: { $in: ['approved', 'completed'] }, ...(batch && { batch }) };
  const teams = await Team.find(teamFilter).populate('problemStatement', 'code title domain').populate('lead', 'name username avatarColor').populate('guide', 'name username').populate('batch', 'code');
  const milestones = await Milestone.find(batch ? { batch } : {});
  const visible = milestones.filter((m) => includeUnpublished || m.resultsPublished);
  const mIds = visible.map((m) => m._id);
  const mMap = Object.fromEntries(visible.map((m) => [String(m._id), m]));
  const subs = await Submission.find({ milestone: { $in: mIds }, status: 'graded' });
  const [taskDone, updates] = await Promise.all([
    Task.aggregate([{ $match: { status: 'done' } }, { $group: { _id: '$team', n: { $sum: 1 } } }]),
    WorkUpdate.aggregate([{ $group: { _id: '$team', n: { $sum: 1 } } }]),
  ]);
  const td = Object.fromEntries(taskDone.map((x) => [String(x._id), x.n]));
  const up = Object.fromEntries(updates.map((x) => [String(x._id), x.n]));
  const rows = teams.map((t) => {
    const mine = subs.filter((s) => String(s.team) === String(t._id));
    const breakdown = mine.map((s) => {
      const m = mMap[String(s.milestone)];
      return { milestone: m.title, total: s.evaluation.total, maxTotal: s.evaluation.maxTotal, weighted: (s.evaluation.total / s.evaluation.maxTotal) * m.weight };
    });
    const maxWeight = visible.filter((m) => String(m.batch) === String(t.batch._id)).reduce((a, m) => a + m.weight, 0);
    const score = breakdown.reduce((a, b) => a + b.weighted, 0);
    return {
      team: { _id: t._id, name: t.name, slug: t.slug, batch: t.batch?.code, project: t.project?.title, problem: t.problemStatement, lead: t.lead, guide: t.guide, members: t.members.length },
      score: Math.round(score * 100) / 100,
      percent: maxWeight ? Math.round((score / maxWeight) * 1000) / 10 : 0,
      graded: breakdown.length,
      breakdown,
      tasksDone: td[String(t._id)] || 0,
      updates: up[String(t._id)] || 0,
    };
  });
  rows.sort((a, b) => b.score - a.score || b.tasksDone - a.tasksDone || b.updates - a.updates);
  return rows.map((row, i) => ({ rank: i + 1, ...row }));
}

r.get('/leaderboard', async (req, res) => {
  const staff = isAdmin(req.user);
  res.json(await leaderboard(req.query.batch, staff && req.query.all === 'true'));
});

r.get('/export/results.csv', admins, async (req, res) => {
  const rows = await leaderboard(req.query.batch, true);
  const milestoneNames = [...new Set(rows.flatMap((r2) => r2.breakdown.map((b) => b.milestone)))].sort();
  const csv = toCSV(
    ['Rank', 'Team', 'Batch', 'Project', 'Problem', 'Lead', 'Guide', 'Members', ...milestoneNames, 'Weighted score', 'Percent', 'Tasks done', 'Updates'],
    rows.map((x) => [
      x.rank, x.team.name, x.team.batch, x.team.project, x.team.problem ? `${x.team.problem.code} ${x.team.problem.title}` : '', x.team.lead?.name, x.team.guide?.name || '', x.team.members,
      ...milestoneNames.map((n) => {
        const b = x.breakdown.find((y) => y.milestone === n);
        return b ? `${b.total}/${b.maxTotal}` : '';
      }),
      x.score, x.percent, x.tasksDone, x.updates,
    ])
  );
  res.type('text/csv').attachment('results.csv').send(csv);
});

r.get('/export/users.csv', admins, async (req, res) => {
  const users = await User.find(req.query.role ? { role: req.query.role } : {}).populate('team', 'name').populate('batch', 'code').sort({ role: 1, name: 1 });
  const csv = toCSV(
    ['Name', 'Username', 'Email', 'Role', 'Department', 'Roll No', 'Batch', 'Team', 'Active', 'Last login'],
    users.map((u) => [u.name, u.username, u.email, u.role, u.department, u.rollNo, u.batch?.code || '', u.team?.name || '', u.isActive ? 'yes' : 'no', u.lastLogin ? u.lastLogin.toISOString() : ''])
  );
  res.type('text/csv').attachment('users.csv').send(csv);
});

r.get('/export/attendance.csv', requireRole('super_admin', 'admin', 'guide'), async (req, res) => {
  const filter = { status: 'completed' };
  if (req.user.role === 'guide') filter.team = { $in: (await Team.find({ guide: req.user._id }).select('_id')).map((t) => t._id) };
  const meetings = await Meeting.find(filter).populate('team', 'name').populate('attendance.user', 'name rollNo').sort({ scheduledAt: 1 });
  const rows = meetings.flatMap((m) => m.attendance.map((a) => [m.team.name, m.title, m.scheduledAt.toISOString().slice(0, 16), a.user?.name, a.user?.rollNo, a.status]));
  res.type('text/csv').attachment('attendance.csv').send(toCSV(['Team', 'Meeting', 'When', 'Student', 'Roll No', 'Status'], rows));
});

export default r;

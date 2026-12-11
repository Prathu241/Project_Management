import { Router } from 'express';
import User from '../models/User.js';
import Team from '../models/Team.js';
import Task from '../models/Task.js';
import ProblemStatement from '../models/ProblemStatement.js';
import { isAdmin } from '../roles.js';
import { escapeRegex } from '../utils/pick.js';
import { visibleTeamsFilter } from '../utils/access.js';

const r = Router();

r.get('/', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ users: [], teams: [], tasks: [], problems: [] });
  const rx = new RegExp(escapeRegex(q), 'i');
  const visible = visibleTeamsFilter(req.user);
  const teamIds = (await Team.find(visible).select('_id')).map((t) => t._id);
  const taskFilter = { $or: [{ title: rx }, ...(/^#?\d+$/.test(q) ? [{ number: Number(q.replace('#', '')) }] : [])] };
  if (!isAdmin(req.user)) taskFilter.team = { $in: teamIds };
  const [users, teams, tasks, problems] = await Promise.all([
    User.find({ $or: [{ name: rx }, { username: rx }, { rollNo: rx }], isActive: true }).limit(6).select('name username role avatarColor'),
    Team.find({ ...visible, $or: [{ name: rx }, { 'project.title': rx }] }).limit(6).select('name slug status project.title'),
    Task.find(taskFilter).limit(6).select('number title status team').populate('team', 'slug name'),
    ProblemStatement.find({ $or: [{ title: rx }, { code: rx }, { tags: rx }] }).limit(6).select('code title domain'),
  ]);
  res.json({ users, teams, tasks, problems });
});

export default r;

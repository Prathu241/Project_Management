import { Router } from 'express';
import User from '../models/User.js';
import Team from '../models/Team.js';
import WorkUpdate from '../models/WorkUpdate.js';
import Task from '../models/Task.js';
import Activity from '../models/Activity.js';
import { requireRole } from '../middleware/auth.js';
import { bad, forbidden, notFound } from '../middleware/error.js';
import { isAdmin, isSuper, RANK, ROLES } from '../roles.js';
import { pick, escapeRegex } from '../utils/pick.js';
import { log } from '../utils/activity.js';
import { notify } from '../utils/notify.js';
import { heatmap, streaks } from '../utils/stats.js';
import { parseCSV } from '../utils/csv.js';

const r = Router();
const admins = requireRole('super_admin', 'admin');

// Only a super admin may create / promote to admin or super admin.
function assertCanAssign(actor, role) {
  if (!ROLES.includes(role)) throw bad('Unknown role');
  if ((role === 'admin' || role === 'super_admin') && !isSuper(actor)) throw forbidden('Only a super admin can manage admins');
}
function assertCanManage(actor, target) {
  if (RANK[target.role] >= RANK.admin && !isSuper(actor)) throw forbidden('Only a super admin can manage admins');
}

r.get('/', async (req, res) => {
  const { role, q, batch, active, page = 1, limit = 50, noTeam } = req.query;
  const filter = {};
  if (!isAdmin(req.user)) {
    // non-admins can only look up students and guides (for mentions / profiles)
    filter.role = { $in: ['guide', 'team_lead', 'member'] };
  }
  if (role) filter.role = role;
  if (batch) filter.batch = batch;
  if (active !== undefined) filter.isActive = active === 'true';
  if (noTeam === 'true') filter.team = null;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { username: rx }, { rollNo: rx }];
  }
  const lim = Math.min(Number(limit) || 50, 200);
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((Number(page) - 1) * lim).limit(lim).populate('team', 'name slug').populate('batch', 'name code'),
    User.countDocuments(filter),
  ]);
  res.json({ items, total });
});

r.get('/guides', async (_req, res) => {
  const guides = await User.find({ role: 'guide', isActive: true }).select('name username email department avatarColor maxTeams skills').lean();
  const counts = await Team.aggregate([{ $match: { guide: { $ne: null } } }, { $group: { _id: '$guide', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json(guides.map((g) => ({ ...g, teamCount: map[String(g._id)] || 0 })));
});

r.post('/', admins, async (req, res) => {
  const data = pick(req.body, ['name', 'username', 'email', 'password', 'role', 'department', 'rollNo', 'phone', 'batch', 'maxTeams']);
  data.role = data.role || 'member';
  assertCanAssign(req.user, data.role);
  if (!data.password) data.password = 'Welcome@123';
  if (!data.batch) delete data.batch;
  const user = await User.create(data);
  await log(req, 'user.created', `${req.user.name} created ${user.role.replace('_', ' ')} ${user.name}`, { entityType: 'user', entityId: user._id });
  res.status(201).json(user);
});

// Bulk import: CSV with headers name,email,username,role,department,rollno,password
r.post('/bulk', admins, async (req, res) => {
  const rows = parseCSV(String(req.body.csv || ''));
  if (!rows.length) throw bad('CSV is empty. Expected headers: name,email,username,role,department,rollno,password');
  const results = { created: 0, failed: [] };
  for (const [i, row] of rows.entries()) {
    try {
      const role = row.role || 'member';
      assertCanAssign(req.user, role);
      await User.create({
        name: row.name,
        email: row.email,
        username: row.username || row.email.split('@')[0].toLowerCase().replace(/[^a-z0-9-_.]/g, ''),
        role,
        department: row.department,
        rollNo: row.rollno || row.rollNo,
        password: row.password || 'Welcome@123',
        batch: req.body.batch || undefined,
      });
      results.created += 1;
    } catch (e) {
      results.failed.push({ row: i + 2, email: row.email, error: e.code === 11000 ? 'duplicate email/username' : e.message });
    }
  }
  await log(req, 'user.bulk_import', `${req.user.name} imported ${results.created} users`);
  res.json(results);
});

r.patch('/:id', admins, async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw notFound('User not found');
  assertCanManage(req.user, user);
  const data = pick(req.body, ['name', 'email', 'username', 'role', 'department', 'rollNo', 'phone', 'batch', 'isActive', 'maxTeams']);
  if (data.role && data.role !== user.role) {
    assertCanAssign(req.user, data.role);
    if (String(user._id) === String(req.user._id)) throw bad('You cannot change your own role');
  }
  if (data.isActive === false && String(user._id) === String(req.user._id)) throw bad('You cannot disable yourself');
  const oldRole = user.role;
  Object.assign(user, data);
  await user.save();
  if (data.role && data.role !== oldRole) {
    await notify(user._id, { type: 'role', title: `Your role changed to ${data.role.replace('_', ' ')}`, link: '/' });
    await log(req, 'user.role_changed', `${req.user.name} changed ${user.name}'s role ${oldRole} → ${user.role}`, { entityType: 'user', entityId: user._id });
  } else {
    await log(req, 'user.updated', `${req.user.name} updated ${user.name}`, { entityType: 'user', entityId: user._id });
  }
  res.json(user);
});

r.post('/:id/reset-password', admins, async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) throw notFound('User not found');
  assertCanManage(req.user, user);
  const pw = req.body.password || `Ph@${Math.random().toString(36).slice(2, 8)}`;
  if (pw.length < 6) throw bad('Password must be at least 6 characters');
  user.password = pw;
  await user.save();
  await log(req, 'user.password_reset', `${req.user.name} reset ${user.name}'s password`, { entityType: 'user', entityId: user._id });
  res.json({ password: pw });
});

r.delete('/:id', requireRole('super_admin'), async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw notFound('User not found');
  if (String(user._id) === String(req.user._id)) throw bad('You cannot delete yourself');
  if (await Team.exists({ lead: user._id })) throw bad('This user leads a team. Transfer leadership or delete the team first.');
  await Team.updateMany({ members: user._id }, { $pull: { members: user._id } });
  await Team.updateMany({ guide: user._id }, { $set: { guide: null } });
  await user.deleteOne();
  await log(req, 'user.deleted', `${req.user.name} deleted user ${user.name}`, { entityType: 'user', entityId: user._id });
  res.json({ ok: true });
});

// Public profile with contribution heatmap and stats (GitHub style)
r.get('/profile/:handle', async (req, res) => {
  const h = req.params.handle.toLowerCase();
  const user = await User.findOne(/^[0-9a-f]{24}$/.test(h) ? { _id: h } : { username: h })
    .populate({ path: 'team', select: 'name slug status project.title guide', populate: { path: 'guide', select: 'name username' } })
    .populate('batch', 'name code');
  if (!user) throw notFound('User not found');
  const [map, updatesTotal, tasksDone, tasksOpen, recent, mentoring] = await Promise.all([
    heatmap({ user: user._id }),
    WorkUpdate.countDocuments({ user: user._id }),
    Task.countDocuments({ assignees: user._id, status: 'done' }),
    Task.countDocuments({ assignees: user._id, status: { $ne: 'done' } }),
    Activity.find({ actor: user._id, action: { $nin: ['user.login'] } }).sort({ createdAt: -1 }).limit(15),
    user.role === 'guide' ? Team.find({ guide: user._id }).select('name slug status project.title') : [],
  ]);
  const allDays = await WorkUpdate.distinct('date', { user: user._id });
  res.json({
    user,
    heatmap: map,
    streak: streaks(allDays.map((d) => new Date(d).toISOString().slice(0, 10))),
    stats: { updatesTotal, tasksDone, tasksOpen },
    recent,
    mentoring,
  });
});

export default r;

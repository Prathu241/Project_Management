import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import Setting from '../models/Setting.js';
import Batch from '../models/Batch.js';
import { auth, signToken } from '../middleware/auth.js';
import { HttpError, bad, forbidden } from '../middleware/error.js';
import { pick } from '../utils/pick.js';
import { log } from '../utils/activity.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false });

const populateMe = (q) => q.populate('team', 'name slug status').populate('batch', 'name code');

r.post('/register', limiter, async (req, res) => {
  const settings = await Setting.get();
  if (!settings.allowSelfRegistration) throw forbidden('Self registration is disabled. Ask an admin for an account.');
  const role = req.body.role || 'member';
  if (!settings.selfRegisterRoles.includes(role)) throw bad(`You cannot register as ${role}`);
  const data = pick(req.body, ['name', 'username', 'email', 'password', 'department', 'rollNo', 'batch']);
  if (!data.password || data.password.length < 6) throw bad('Password must be at least 6 characters');
  const user = await User.create({ ...data, role, batch: data.batch || undefined });
  req.user = user;
  await log(req, 'user.registered', `${user.name} joined as ${role.replace('_', ' ')}`, { entityType: 'user', entityId: user._id });
  res.status(201).json({ token: signToken(user), user: await populateMe(User.findById(user._id)) });
});

r.post('/login', limiter, async (req, res) => {
  const { login, password } = req.body;
  if (!login || !password) throw bad('Enter your email/username and password');
  const id = String(login).toLowerCase().trim();
  const user = await User.findOne({ $or: [{ email: id }, { username: id }] }).select('+password');
  if (!user || !(await user.checkPassword(password))) throw new HttpError(401, 'Incorrect credentials');
  if (!user.isActive) throw forbidden('Your account is disabled');
  const settings = await Setting.get();
  if (settings.maintenanceMode && user.role !== 'super_admin') throw new HttpError(503, 'ProjectHub is under maintenance. Try again later.');
  user.lastLogin = new Date();
  await user.save();
  req.user = user;
  await log(req, 'user.login', `${user.name} signed in`);
  res.json({ token: signToken(user), user: await populateMe(User.findById(user._id)) });
});

r.get('/me', auth, async (req, res) => {
  res.json(await populateMe(User.findById(req.user._id)));
});

r.patch('/me', auth, async (req, res) => {
  const data = pick(req.body, ['name', 'bio', 'skills', 'github', 'linkedin', 'phone', 'department', 'avatarColor']);
  Object.assign(req.user, data);
  await req.user.save();
  res.json(await populateMe(User.findById(req.user._id)));
});

r.post('/change-password', auth, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.checkPassword(currentPassword || ''))) throw bad('Current password is incorrect');
  if (!newPassword || newPassword.length < 6) throw bad('New password must be at least 6 characters');
  user.password = newPassword;
  await user.save();
  await log(req, 'user.password_changed', `${user.name} changed their password`);
  res.json({ ok: true });
});

r.get('/batches', async (_req, res) => {
  res.json(await Batch.find({ isActive: true, registrationOpen: true }).select('name code').sort({ createdAt: -1 }));
});

r.get('/config', async (_req, res) => {
  const s = await Setting.get();
  res.json(pick(s.toObject(), ['siteName', 'allowSelfRegistration', 'selfRegisterRoles', 'banner', 'maintenanceMode', 'showcaseEnabled', 'gamificationEnabled']));
});

export default r;

import { Router } from 'express';
import mongoose from 'mongoose';
import FocusSession from '../models/FocusSession.js';
import Task from '../models/Task.js';
import { bad } from '../middleware/error.js';
import { dayStart } from '../utils/stats.js';
import { loadTeam } from '../utils/access.js';
import { log } from '../utils/activity.js';

const r = Router();

r.post('/', async (req, res) => {
  const minutes = Math.round(Number(req.body.minutes));
  if (!minutes || minutes < 1 || minutes > 240) throw bad('Focus session must be 1-240 minutes');
  let task = null;
  if (req.body.task) {
    task = await Task.findById(req.body.task);
    if (!task || String(task.team) !== String(req.user.team)) throw bad('Pick a task from your team');
  }
  const s = await FocusSession.create({
    user: req.user._id,
    team: req.user.team,
    task: task?._id || null,
    minutes,
    note: req.body.note || '',
    startedAt: new Date(Date.now() - minutes * 60000),
  });
  if (req.user.team) await log(req, 'focus.completed', `${req.user.name} completed a ${minutes}-min focus session${task ? ` on #${task.number}` : ''}`, { team: req.user.team, entityType: 'focus', entityId: s._id });
  res.status(201).json(s);
});

r.get('/me', async (req, res) => {
  const me = req.user._id;
  const today = dayStart();
  const week = new Date(today.getTime() - 6 * 86400000);
  const [todayAgg, weekAgg, byTask, recent] = await Promise.all([
    FocusSession.aggregate([{ $match: { user: me, createdAt: { $gte: today } } }, { $group: { _id: null, m: { $sum: '$minutes' }, n: { $sum: 1 } } }]),
    FocusSession.aggregate([{ $match: { user: me, createdAt: { $gte: week } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, m: { $sum: '$minutes' } } }]),
    FocusSession.aggregate([{ $match: { user: me, task: { $ne: null } } }, { $group: { _id: '$task', m: { $sum: '$minutes' } } }, { $sort: { m: -1 } }, { $limit: 5 }, { $lookup: { from: 'tasks', localField: '_id', foreignField: '_id', as: 't' } }, { $unwind: '$t' }, { $project: { m: 1, number: '$t.number', title: '$t.title' } }]),
    FocusSession.find({ user: me }).sort({ createdAt: -1 }).limit(10).populate('task', 'number title'),
  ]);
  const w = Object.fromEntries(weekAgg.map((x) => [x._id, x.m]));
  res.json({
    todayMinutes: todayAgg[0]?.m || 0,
    todaySessions: todayAgg[0]?.n || 0,
    week: Array.from({ length: 7 }, (_, i) => { const d = new Date(week.getTime() + i * 86400000).toISOString().slice(0, 10); return { date: d, minutes: w[d] || 0 }; }),
    byTask,
    recent,
  });
});

r.get('/team/:teamId', async (req, res) => {
  const { team } = await loadTeam(req.user, req.params.teamId);
  const since = new Date(Date.now() - 7 * 86400000);
  const rows = await FocusSession.aggregate([
    { $match: { team: new mongoose.Types.ObjectId(String(team._id)), createdAt: { $gte: since } } },
    { $group: { _id: '$user', minutes: { $sum: '$minutes' }, sessions: { $sum: 1 } } },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'u' } }, { $unwind: '$u' },
    { $project: { minutes: 1, sessions: 1, name: '$u.name', username: '$u.username', avatarColor: '$u.avatarColor' } },
    { $sort: { minutes: -1 } },
  ]);
  res.json(rows);
});

export default r;

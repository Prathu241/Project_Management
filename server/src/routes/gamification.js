import { Router } from 'express';
import User from '../models/User.js';
import Team from '../models/Team.js';
import { gamify, BADGES } from '../utils/gamify.js';
import { notFound } from '../middleware/error.js';

const r = Router();

r.get('/badges', (_req, res) => res.json(BADGES));

r.get('/user/:id', async (req, res) => {
  const u = await User.findById(req.params.id).select('_id');
  if (!u) throw notFound('User not found');
  res.json((await gamify([u._id]))[String(u._id)]);
});

// Individual XP leaderboard
r.get('/hall-of-fame', async (req, res) => {
  const filter = { role: { $in: ['member', 'team_lead'] }, isActive: true };
  if (req.query.batch) filter.batch = req.query.batch;
  const users = await User.find(filter).select('name username avatarColor role team').populate('team', 'name slug').limit(500);
  const g = await gamify(users.map((u) => u._id));
  const rows = users.map((u) => {
    const x = g[String(u._id)];
    return { user: u, xp: x.xp, level: x.level, title: x.title, badges: x.badges.filter((b) => b.earned).map((b) => b.icon), streak: x.stats.currentStreak, kudos: x.stats.kudosReceived, focusHours: x.stats.focusHours };
  }).sort((a, b) => b.xp - a.xp);
  res.json(rows.map((row, i) => ({ rank: i + 1, ...row })));
});

r.get('/team/:teamId', async (req, res) => {
  const team = await Team.findById(req.params.teamId).select('members');
  if (!team) throw notFound('Team not found');
  const g = await gamify(team.members);
  res.json(Object.fromEntries(Object.entries(g).map(([id, x]) => [id, { xp: x.xp, level: x.level, title: x.title }])));
});

export default r;

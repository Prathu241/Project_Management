import mongoose from 'mongoose';
import WorkUpdate from '../models/WorkUpdate.js';
import Task from '../models/Task.js';
import Kudos from '../models/Kudos.js';
import FocusSession from '../models/FocusSession.js';
import Submission from '../models/Submission.js';
import Milestone from '../models/Milestone.js';
import User from '../models/User.js';
import { streaks } from './stats.js';

export const TITLES = ['Rookie', 'Apprentice', 'Builder', 'Hacker', 'Architect', 'Wizard', 'Legend'];

export const BADGES = [
  { id: 'on_fire', icon: '🔥', name: 'On Fire', desc: '7-day update streak', stat: 'longestStreak', target: 7 },
  { id: 'unstoppable', icon: '🌋', name: 'Unstoppable', desc: '30-day update streak', stat: 'longestStreak', target: 30 },
  { id: 'chronicler', icon: '📜', name: 'Chronicler', desc: 'Post 50 work updates', stat: 'updates', target: 50 },
  { id: 'closer', icon: '✅', name: 'Closer', desc: 'Finish 10 tasks', stat: 'tasksDone', target: 10 },
  { id: 'deep_focus', icon: '🧠', name: 'Deep Focus', desc: 'Complete 10 focus sessions', stat: 'focusSessions', target: 10 },
  { id: 'marathoner', icon: '⏱️', name: 'Marathoner', desc: 'Log 20 hours of focus time', stat: 'focusHours', target: 20 },
  { id: 'team_player', icon: '💛', name: 'Team Player', desc: 'Receive 5 kudos', stat: 'kudosReceived', target: 5 },
  { id: 'cheerleader', icon: '📣', name: 'Cheerleader', desc: 'Give 5 kudos', stat: 'kudosGiven', target: 5 },
  { id: 'star', icon: '⭐', name: 'Star Performer', desc: 'Average guide rating ≥ 4.5 over 5+ reviews', stat: 'starScore', target: 1 },
  { id: 'shipper', icon: '🚢', name: 'Shipper', desc: '2 on-time milestone submissions', stat: 'onTime', target: 2 },
];

export function levelFor(xp) {
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  const base = 100 * (level - 1) ** 2;
  const next = 100 * level ** 2;
  return { level, title: TITLES[Math.min(level - 1, TITLES.length - 1)], base, next, progress: Math.round(((xp - base) / (next - base)) * 100) };
}

const toMap = (rows, key = 'n') => Object.fromEntries(rows.map((r) => [String(r._id), r[key]]));

/** XP, level and badges for many users at once. */
export async function gamify(userIds) {
  const ids = userIds.map((x) => new mongoose.Types.ObjectId(String(x)));
  const users = await User.find({ _id: { $in: ids } }).select('team');
  const teamIds = [...new Set(users.map((u) => u.team && String(u.team)).filter(Boolean))].map((x) => new mongoose.Types.ObjectId(x));

  const [upd, tasks, kRecv, kGiven, focus, days, subs, published] = await Promise.all([
    WorkUpdate.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: '$user', n: { $sum: 1 }, ratingSum: { $sum: { $ifNull: ['$review.rating', 0] } }, rated: { $sum: { $cond: [{ $gt: ['$review.rating', 0] }, 1, 0] } } } }]),
    Task.aggregate([{ $match: { status: 'done', assignees: { $in: ids } } }, { $unwind: '$assignees' }, { $match: { assignees: { $in: ids } } }, { $group: { _id: '$assignees', n: { $sum: 1 } } }]),
    Kudos.aggregate([{ $match: { to: { $in: ids } } }, { $group: { _id: '$to', n: { $sum: 1 } } }]),
    Kudos.aggregate([{ $match: { from: { $in: ids } } }, { $group: { _id: '$from', n: { $sum: 1 } } }]),
    FocusSession.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: '$user', n: { $sum: 1 }, minutes: { $sum: '$minutes' } } }]),
    WorkUpdate.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: '$user', days: { $addToSet: { $dateToString: { format: '%Y-%m-%d', date: '$date' } } } } }]),
    Submission.find({ team: { $in: teamIds } }).select('team isLate status evaluation.total evaluation.maxTotal milestone'),
    Milestone.find({ resultsPublished: true }).select('_id'),
  ]);
  const pub = new Set(published.map((m) => String(m._id)));
  const U = Object.fromEntries(upd.map((r) => [String(r._id), r]));
  const T = toMap(tasks);
  const KR = toMap(kRecv);
  const KG = toMap(kGiven);
  const F = Object.fromEntries(focus.map((r) => [String(r._id), r]));
  const D = Object.fromEntries(days.map((r) => [String(r._id), r.days]));

  const out = {};
  for (const u of users) {
    const id = String(u._id);
    const teamSubs = subs.filter((s) => u.team && String(s.team) === String(u.team));
    const onTime = teamSubs.filter((s) => !s.isLate).length;
    const gradedPct = teamSubs.filter((s) => s.status === 'graded' && pub.has(String(s.milestone)) && s.evaluation?.maxTotal).reduce((a, s) => a + s.evaluation.total / s.evaluation.maxTotal, 0);
    const st = streaks(D[id] || []);
    const stats = {
      updates: U[id]?.n || 0,
      avgRating: U[id]?.rated ? Math.round((U[id].ratingSum / U[id].rated) * 10) / 10 : 0,
      rated: U[id]?.rated || 0,
      tasksDone: T[id] || 0,
      kudosReceived: KR[id] || 0,
      kudosGiven: KG[id] || 0,
      focusSessions: F[id]?.n || 0,
      focusHours: Math.round(((F[id]?.minutes || 0) / 60) * 10) / 10,
      onTime,
      currentStreak: st.current,
      longestStreak: st.longest,
    };
    stats.starScore = stats.rated >= 5 && stats.avgRating >= 4.5 ? 1 : 0;
    const breakdown = {
      updates: stats.updates * 10,
      reviews: (U[id]?.ratingSum || 0) * 2,
      tasks: stats.tasksDone * 15,
      kudos: stats.kudosReceived * 20 + stats.kudosGiven * 5,
      focus: Math.floor((F[id]?.minutes || 0) / 25) * 5,
      milestones: onTime * 50 + Math.round(gradedPct * 100),
      streak: stats.longestStreak * 5,
    };
    const xp = Object.values(breakdown).reduce((a, b) => a + b, 0);
    const badges = BADGES.map((b) => ({ ...b, value: stats[b.stat], earned: stats[b.stat] >= b.target, progress: Math.min(100, Math.round((stats[b.stat] / b.target) * 100)) }));
    out[id] = { xp, ...levelFor(xp), stats, breakdown, badges };
  }
  return out;
}

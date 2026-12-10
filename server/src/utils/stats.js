import WorkUpdate from '../models/WorkUpdate.js';
import Task from '../models/Task.js';
import Submission from '../models/Submission.js';
import Milestone from '../models/Milestone.js';

export const dayStart = (d = new Date()) => {
  const x = new Date(d);
  x.setUTCHours(0, 0, 0, 0);
  return x;
};
const DAY = 86400000;

/** GitHub-style heatmap: {date: count} for the last `days` days. */
export async function heatmap(match, days = 365) {
  const since = new Date(dayStart().getTime() - (days - 1) * DAY);
  const rows = await WorkUpdate.aggregate([
    { $match: { ...match, date: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id, r.count]));
}

/** Current and longest daily streak from a set of 'YYYY-MM-DD' keys. */
export function streaks(dayKeys) {
  const set = new Set(dayKeys);
  const key = (t) => new Date(t).toISOString().slice(0, 10);
  let current = 0;
  let t = dayStart().getTime();
  if (!set.has(key(t))) t -= DAY; // today not posted yet doesn't break the streak
  while (set.has(key(t))) {
    current += 1;
    t -= DAY;
  }
  const sorted = [...set].sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const k of sorted) {
    const ms = new Date(k).getTime();
    run = prev !== null && ms - prev === DAY ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = ms;
  }
  return { current, longest };
}

/** Team health 0-100 from update cadence, task flow, overdue work and on-time submissions. */
export async function teamHealth(team) {
  const since = new Date(Date.now() - 7 * DAY);
  const memberCount = Math.max(team.members.length, 1);
  const [recentUpdates, taskAgg, overdue, subs, milestonesDue] = await Promise.all([
    WorkUpdate.aggregate([
      { $match: { team: team._id, date: { $gte: dayStart(since) } } },
      { $group: { _id: { u: '$user', d: '$date' } } },
      { $count: 'n' },
    ]),
    Task.aggregate([{ $match: { team: team._id } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Task.countDocuments({ team: team._id, status: { $ne: 'done' }, dueDate: { $lt: new Date() } }),
    Submission.find({ team: team._id }).select('isLate status'),
    Milestone.countDocuments({ batch: team.batch, dueDate: { $lt: new Date() } }),
  ]);
  const updateDays = recentUpdates[0]?.n || 0;
  const cadence = Math.min(1, updateDays / (memberCount * 5)); // target: 5 update-days / member / week
  const byStatus = Object.fromEntries(taskAgg.map((t) => [t._id, t.n]));
  const totalTasks = taskAgg.reduce((s, t) => s + t.n, 0);
  const done = byStatus.done || 0;
  const flow = totalTasks ? done / totalTasks : 0.5;
  const open = totalTasks - done;
  const overdueScore = open ? 1 - Math.min(1, overdue / open) : 1;
  const onTime = subs.filter((s) => !s.isLate).length;
  const delivery = milestonesDue ? Math.min(1, onTime / milestonesDue) : subs.length ? onTime / subs.length : 1;
  const score = Math.round(100 * (0.35 * cadence + 0.25 * flow + 0.2 * overdueScore + 0.2 * delivery));
  return {
    score,
    label: score >= 70 ? 'healthy' : score >= 40 ? 'at_risk' : 'critical',
    factors: {
      cadence: Math.round(cadence * 100),
      taskFlow: Math.round(flow * 100),
      overdue: Math.round(overdueScore * 100),
      delivery: Math.round(delivery * 100),
    },
    tasks: { total: totalTasks, done, overdue, byStatus },
    updatesThisWeek: updateDays,
  };
}

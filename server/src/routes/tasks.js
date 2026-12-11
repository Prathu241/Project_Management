import { Router } from 'express';
import Task, { TASK_STATUSES } from '../models/Task.js';
import Team from '../models/Team.js';
import Comment from '../models/Comment.js';
import { bad, forbidden, notFound } from '../middleware/error.js';
import { pick } from '../utils/pick.js';
import { log } from '../utils/activity.js';
import { notify } from '../utils/notify.js';
import { loadTeam } from '../utils/access.js';
import { emitToTeam } from '../socket.js';

const r = Router();
const FIELDS = ['title', 'description', 'status', 'priority', 'labels', 'assignees', 'dueDate', 'estimateHours', 'milestone', 'order'];
const POP = [{ path: 'assignees', select: 'name username avatarColor' }, { path: 'createdBy', select: 'name username avatarColor' }];

function checkAssignees(team, ids = []) {
  for (const id of ids) if (!team.hasMember(id)) throw bad('Assignees must be team members');
}

r.get('/team/:teamId', async (req, res) => {
  const { team } = await loadTeam(req.user, req.params.teamId);
  const filter = { team: team._id };
  if (req.query.assignee) filter.assignees = req.query.assignee === 'me' ? req.user._id : req.query.assignee;
  if (req.query.status) filter.status = req.query.status;
  const tasks = await Task.find(filter).sort({ order: 1, number: -1 }).populate(POP).lean();
  const counts = await Comment.aggregate([
    { $match: { entityType: 'task', entityId: { $in: tasks.map((t) => t._id) } } },
    { $group: { _id: '$entityId', n: { $sum: 1 } } },
  ]);
  const c = Object.fromEntries(counts.map((x) => [String(x._id), x.n]));
  res.json(tasks.map((t) => ({ ...t, commentCount: c[String(t._id)] || 0 })));
});

r.get('/mine', async (req, res) => {
  const tasks = await Task.find({ assignees: req.user._id, status: { $ne: 'done' } }).sort({ dueDate: 1 }).populate('team', 'name slug').limit(50);
  res.json(tasks);
});

r.post('/team/:teamId', async (req, res) => {
  const { team, role } = await loadTeam(req.user, req.params.teamId);
  if (role === 'guide' && !req.body.allowGuide) {
    // guides may create tasks (e.g. suggestions), which is allowed
  }
  const data = pick(req.body, FIELDS);
  if (data.status && !TASK_STATUSES.includes(data.status)) throw bad('Invalid status');
  checkAssignees(team, data.assignees);
  const updated = await Team.findByIdAndUpdate(team._id, { $inc: { taskSeq: 1 } }, { new: true });
  const task = await Task.create({ ...data, team: team._id, number: updated.taskSeq, createdBy: req.user._id, milestone: data.milestone || null });
  await log(req, 'task.created', `${req.user.name} opened #${task.number} ${task.title}`, { team, entityType: 'task', entityId: task._id });
  await notify(task.assignees, { type: 'task', title: `Assigned: #${task.number} ${task.title}`, link: `/teams/${team.slug}/board?task=${task._id}` }, req.user._id);
  const out = await Task.findById(task._id).populate(POP);
  emitToTeam(team._id, 'task:changed', out);
  res.status(201).json(out);
});

r.get('/:id', async (req, res) => {
  const task = await Task.findById(req.params.id).populate(POP).populate('milestone', 'title');
  if (!task) throw notFound('Task not found');
  await loadTeam(req.user, task.team);
  res.json(task);
});

r.patch('/:id', async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw notFound('Task not found');
  const { team } = await loadTeam(req.user, task.team);
  const data = pick(req.body, FIELDS);
  if (data.status && !TASK_STATUSES.includes(data.status)) throw bad('Invalid status');
  if (data.assignees) checkAssignees(team, data.assignees);
  const before = task.status;
  const newAssignees = (data.assignees || []).filter((a) => !task.assignees.map(String).includes(String(a)));
  Object.assign(task, data);
  if (data.milestone === '') task.milestone = null;
  if (data.status && data.status !== before) {
    task.completedAt = data.status === 'done' ? new Date() : undefined;
    await log(req, 'task.moved', `${req.user.name} moved #${task.number} to ${data.status.replace('_', ' ')}`, { team, entityType: 'task', entityId: task._id, meta: { from: before, to: data.status } });
  }
  await task.save();
  if (newAssignees.length) await notify(newAssignees, { type: 'task', title: `Assigned: #${task.number} ${task.title}`, link: `/teams/${team.slug}/board?task=${task._id}` }, req.user._id);
  const out = await Task.findById(task._id).populate(POP);
  emitToTeam(team._id, 'task:changed', out);
  res.json(out);
});

r.delete('/:id', async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw notFound('Task not found');
  const { team, role } = await loadTeam(req.user, task.team);
  if (!['admin', 'lead'].includes(role) && String(task.createdBy) !== String(req.user._id)) throw forbidden('Only the lead or the author can delete a task');
  await task.deleteOne();
  await Comment.deleteMany({ entityType: 'task', entityId: task._id });
  await log(req, 'task.deleted', `${req.user.name} deleted #${task.number} ${task.title}`, { team });
  emitToTeam(team._id, 'task:deleted', { _id: task._id });
  res.json({ ok: true });
});

export default r;

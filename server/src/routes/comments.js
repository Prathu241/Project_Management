import { Router } from 'express';
import Comment, { COMMENTABLE } from '../models/Comment.js';
import Task from '../models/Task.js';
import WorkUpdate from '../models/WorkUpdate.js';
import Submission from '../models/Submission.js';
import Team from '../models/Team.js';
import User from '../models/User.js';
import { bad, forbidden, notFound } from '../middleware/error.js';
import { isAdmin } from '../roles.js';
import { loadTeam } from '../utils/access.js';
import { notify, mentions } from '../utils/notify.js';
import { log } from '../utils/activity.js';

const r = Router();
const MODELS = { task: Task, update: WorkUpdate, submission: Submission, team: Team };

async function resolve(user, entityType, entityId) {
  if (!COMMENTABLE.includes(entityType)) throw bad('Invalid entity type');
  const entity = await MODELS[entityType].findById(entityId);
  if (!entity) throw notFound();
  const teamId = entityType === 'team' ? entity._id : entity.team;
  const { team } = await loadTeam(user, teamId);
  return { entity, team };
}

r.get('/', async (req, res) => {
  const { entityType, entityId } = req.query;
  await resolve(req.user, entityType, entityId);
  res.json(await Comment.find({ entityType, entityId }).sort({ createdAt: 1 }).populate('author', 'name username avatarColor role'));
});

r.post('/', async (req, res) => {
  const { entityType, entityId, body } = req.body;
  if (!body?.trim()) throw bad('Comment cannot be empty');
  const { entity, team } = await resolve(req.user, entityType, entityId);
  const c = await Comment.create({ entityType, entityId, body, team: team._id, author: req.user._id });
  const link = { task: `/teams/${team.slug}/board?task=${entityId}`, update: `/updates/${entityId}`, submission: `/submissions/${entityId}`, team: `/teams/${team.slug}/discussion` }[entityType];
  const label = entityType === 'task' ? `#${entity.number}` : entityType;

  const handles = mentions(body);
  const mentioned = handles.length ? await User.find({ username: { $in: handles } }).select('_id') : [];
  await notify(mentioned.map((m) => m._id), { type: 'mention', title: `${req.user.name} mentioned you on ${label}`, message: body.slice(0, 140), link }, req.user._id);
  const watchers = [entity.user, entity.createdBy, entity.submittedBy, ...(entity.assignees || [])].filter(Boolean);
  await notify(watchers.filter((w) => !mentioned.some((m) => String(m._id) === String(w))), { type: 'comment', title: `${req.user.name} commented on ${label}`, message: body.slice(0, 140), link }, req.user._id);
  await log(req, 'comment.created', `${req.user.name} commented on ${label}`, { team, entityType, entityId });
  res.status(201).json(await c.populate('author', 'name username avatarColor role'));
});

r.delete('/:id', async (req, res) => {
  const c = await Comment.findById(req.params.id);
  if (!c) throw notFound();
  if (String(c.author) !== String(req.user._id) && !isAdmin(req.user)) throw forbidden();
  await c.deleteOne();
  res.json({ ok: true });
});

export default r;

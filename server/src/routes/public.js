import { Router } from 'express';
import Team from '../models/Team.js';
import User from '../models/User.js';
import ProblemStatement from '../models/ProblemStatement.js';
import WorkUpdate from '../models/WorkUpdate.js';
import Task from '../models/Task.js';
import Setting from '../models/Setting.js';
import { forbidden } from '../middleware/error.js';

const r = Router();

// Public project gallery (no login) — only approved/completed teams, no emails
r.get('/showcase', async (_req, res) => {
  const s = await Setting.get();
  if (!s.showcaseEnabled) throw forbidden('Showcase is disabled');
  const [teams, students, problems, updates, tasksDone] = await Promise.all([
    Team.find({ status: { $in: ['approved', 'completed'] } })
      .select('name slug status project problemStatement members guide batch')
      .populate('problemStatement', 'code title domain sdg')
      .populate('members', 'name avatarColor')
      .populate('guide', 'name')
      .populate('batch', 'code name'),
    User.countDocuments({ role: { $in: ['member', 'team_lead'] } }),
    ProblemStatement.countDocuments({ isActive: true }),
    WorkUpdate.estimatedDocumentCount(),
    Task.countDocuments({ status: 'done' }),
  ]);
  res.json({
    siteName: s.siteName,
    stats: { teams: teams.length, students, problems, updates, tasksDone },
    projects: teams.map((t) => ({
      slug: t.slug, name: t.name, status: t.status, batch: t.batch?.code,
      title: t.project?.title, abstract: t.project?.abstract, techStack: t.project?.techStack, demoUrl: t.project?.demoUrl, repoUrl: t.project?.repoUrl,
      problem: t.problemStatement, guide: t.guide?.name, members: t.members.map((m) => ({ name: m.name, avatarColor: m.avatarColor })),
    })),
  });
});

export default r;

/* Seeds a demo workspace. Usage: npm run seed  (wipes the projecthub database!) */
import mongoose from 'mongoose';
import { config } from './config.js';
import { connectDB } from './db.js';
import User from './models/User.js';
import Batch from './models/Batch.js';
import ProblemStatement from './models/ProblemStatement.js';
import Team from './models/Team.js';
import Task from './models/Task.js';
import WorkUpdate from './models/WorkUpdate.js';
import Milestone from './models/Milestone.js';
import Submission from './models/Submission.js';
import Meeting from './models/Meeting.js';
import Announcement from './models/Announcement.js';
import Activity from './models/Activity.js';
import Comment from './models/Comment.js';
import Setting from './models/Setting.js';
import Kudos from './models/Kudos.js';
import FocusSession from './models/FocusSession.js';
import PeerReview from './models/PeerReview.js';
import Message from './models/Message.js';
import { dayStart } from './utils/stats.js';

if (config.isProd && !process.argv.includes('--force')) {
  console.error('Refusing to seed in production without --force');
  process.exit(1);
}

const DAY = 86400000;
const daysAgo = (n, h = 10) => new Date(dayStart().getTime() - n * DAY + h * 3600000);
const rand = (a) => a[Math.floor(Math.random() * a.length)];

async function main() {
  await connectDB();
  await mongoose.connection.db.dropDatabase();
  console.log('Database cleared');
  await Setting.create({ _id: 'global' });

  const batch = await Batch.create({
    name: 'Social Impact Projects 2026', code: 'SIP26', academicYear: '2026-27',
    description: 'Final-year capstone: build technology that solves real societal problems.',
    startDate: daysAgo(70), endDate: daysAgo(-90), minTeamSize: 2, maxTeamSize: 5,
  });

  const mk = (name, username, role, password, extra = {}) => ({ name, username, email: `${username}@projecthub.dev`, role, password, department: 'Computer Science', ...extra });
  const users = await User.create([
    mk('Super Admin', 'superadmin', 'super_admin', 'Super@123', { department: 'IT Cell' }),
    mk('Priya Admin', 'admin', 'admin', 'Admin@123', { department: 'Projects Office' }),
    mk('Dr. Ananya Rao', 'guide1', 'guide', 'Guide@123', { skills: ['Machine Learning', 'Healthcare AI'], bio: 'Associate Professor. Loves applied ML.' }),
    mk('Prof. Vikram Mehta', 'guide2', 'guide', 'Guide@123', { skills: ['IoT', 'Embedded', 'Cloud'], bio: 'Professor, IoT & smart systems lab.' }),
    mk('Aarav Sharma', 'lead1', 'team_lead', 'Lead@123', { rollNo: 'CS2201', batch: batch._id, skills: ['React', 'Node.js'] }),
    mk('Diya Patel', 'lead2', 'team_lead', 'Lead@123', { rollNo: 'CS2202', batch: batch._id, skills: ['Python', 'FastAPI'] }),
    mk('Kabir Singh', 'lead3', 'team_lead', 'Lead@123', { rollNo: 'CS2203', batch: batch._id, skills: ['Flutter', 'Firebase'] }),
    mk('Ishita Verma', 'member1', 'member', 'Member@123', { rollNo: 'CS2204', batch: batch._id, skills: ['UI/UX', 'Figma'] }),
    mk('Rohan Gupta', 'member2', 'member', 'Member@123', { rollNo: 'CS2205', batch: batch._id, skills: ['MongoDB', 'Express'] }),
    mk('Sneha Iyer', 'member3', 'member', 'Member@123', { rollNo: 'CS2206', batch: batch._id, skills: ['TensorFlow'] }),
    mk('Arjun Nair', 'member4', 'member', 'Member@123', { rollNo: 'CS2207', batch: batch._id, skills: ['Arduino', 'C++'] }),
    mk('Meera Joshi', 'member5', 'member', 'Member@123', { rollNo: 'CS2208', batch: batch._id, skills: ['Data Analysis'] }),
    mk('Vivaan Reddy', 'member6', 'member', 'Member@123', { rollNo: 'CS2209', batch: batch._id, skills: ['Java', 'Spring'] }),
    mk('Anika Das', 'member7', 'member', 'Member@123', { rollNo: 'CS2210', batch: batch._id }),
  ]);
  const U = Object.fromEntries(users.map((u) => [u.username, u]));

  const problems = await ProblemStatement.create([
    { code: 'PS001', title: 'Early detection of malnutrition in rural children', domain: 'Healthcare', sdg: 'SDG 2, SDG 3', difficulty: 'hard', tags: ['computer vision', 'mobile'], description: 'Anganwadi workers lack tools to screen children for malnutrition. Build a low-cost mobile solution that estimates risk from photos and basic measurements, working offline.', expectedOutcome: 'Offline-first app with screening workflow and dashboard for health officers.', maxTeams: 2, createdBy: U.admin._id },
    { code: 'PS002', title: 'Smart waste segregation and collection tracking', domain: 'Environment', sdg: 'SDG 11, SDG 12', difficulty: 'medium', tags: ['iot', 'maps'], description: 'Municipal waste collection is untracked and segregation at source is poor. Design a system to track collection vehicles, bin fill-levels and reward households that segregate.', expectedOutcome: 'IoT bin prototype + citizen app + municipal dashboard.', maxTeams: 2, createdBy: U.admin._id },
    { code: 'PS003', title: 'Women safety: community-powered SOS network', domain: 'Women Safety', sdg: 'SDG 5', difficulty: 'medium', tags: ['mobile', 'realtime'], description: 'Create a safety app that alerts nearby verified volunteers and family during emergencies, with safe-route suggestions using crowd-reported data.', expectedOutcome: 'Realtime SOS with geofencing and safe routes.', maxTeams: 3, createdBy: U.admin._id },
    { code: 'PS004', title: 'Vernacular learning assistant for government schools', domain: 'Education', sdg: 'SDG 4', difficulty: 'hard', tags: ['nlp', 'llm'], description: 'Students in government schools struggle with English-only content. Build an assistant that explains textbook concepts in regional languages with voice support.', expectedOutcome: 'Voice-enabled multilingual tutor for grades 6-10.', maxTeams: 2, createdBy: U.admin._id },
    { code: 'PS005', title: 'Crop disease prediction and advisory for farmers', domain: 'Agriculture', sdg: 'SDG 2', difficulty: 'medium', tags: ['ml', 'weather'], description: 'Farmers lose yield to late disease detection. Predict outbreaks from weather and leaf images and push advisories via SMS/WhatsApp.', expectedOutcome: 'Leaf-image classifier + advisory service.', maxTeams: 3, createdBy: U.admin._id },
    { code: 'PS006', title: 'Accessible public transport for the visually impaired', domain: 'Accessibility', sdg: 'SDG 10, SDG 11', difficulty: 'hard', tags: ['accessibility', 'gps'], description: 'Help visually impaired commuters identify the right bus and stop using audio cues, BLE beacons and crowd assistance.', expectedOutcome: 'Audio-first navigation prototype.', maxTeams: 2, createdBy: U.admin._id },
    { code: 'PS007', title: 'Flood early-warning system for low-lying areas', domain: 'Disaster Management', sdg: 'SDG 13', difficulty: 'medium', tags: ['iot', 'alerts'], description: 'Combine river-level sensors and rainfall forecasts to warn residents early and guide them to shelters.', expectedOutcome: 'Sensor network sim + alerting + shelter map.', maxTeams: 2, createdBy: U.admin._id },
    { code: 'PS008', title: 'Transparent grievance redressal for local bodies', domain: 'Governance', sdg: 'SDG 16', difficulty: 'easy', tags: ['web', 'civic'], description: 'Citizens cannot track complaints to municipal bodies. Build a public portal with SLA tracking, escalation and analytics.', expectedOutcome: 'Portal with SLA engine and public dashboard.', maxTeams: 3, createdBy: U.admin._id },
  ]);

  const teamDefs = [
    { name: 'Team Nourish', slug: 'team-nourish', lead: U.lead1, members: [U.member1, U.member2, U.member3], guide: U.guide1, ps: problems[0], status: 'approved', project: { title: 'NutriScan', abstract: 'Offline-first mobile app that screens children for malnutrition risk using photos and MUAC measurements.', techStack: ['React Native', 'TensorFlow Lite', 'Node.js', 'MongoDB'], repoUrl: 'https://github.com/example/nutriscan', readme: '# NutriScan\n\nOffline-first malnutrition screening for Anganwadi workers.\n\n## Features\n- Photo + MUAC based risk estimate\n- Works without internet, syncs later\n- Dashboard for health officers\n\n## Architecture\n`React Native` app → `Node.js` API → `MongoDB`' } },
    { name: 'GreenLoop', slug: 'greenloop', lead: U.lead2, members: [U.member4, U.member5], guide: U.guide2, ps: problems[1], status: 'approved', project: { title: 'BinSense', abstract: 'IoT smart bins + citizen rewards for segregated waste.', techStack: ['ESP32', 'FastAPI', 'React', 'MongoDB'], repoUrl: 'https://github.com/example/binsense', readme: '# BinSense\n\nSmart bins that report fill levels and reward households for segregating waste.' } },
    { name: 'SafeCircle', slug: 'safecircle', lead: U.lead3, members: [U.member6], guide: null, ps: problems[2], status: 'pending', project: { title: 'SafeCircle SOS', abstract: 'Community-powered SOS network with safe routes.', techStack: ['Flutter', 'Firebase'], readme: '# SafeCircle\n\nWork in progress.' } },
  ];
  const teams = [];
  for (const d of teamDefs) {
    const t = await Team.create({ name: d.name, slug: d.slug, batch: batch._id, lead: d.lead._id, members: [d.lead._id, ...d.members.map((m) => m._id)], guide: d.guide?._id || null, problemStatement: d.ps._id, status: d.status, project: d.project, approvedBy: d.status === 'approved' ? U.admin._id : undefined, approvedAt: d.status === 'approved' ? daysAgo(55) : undefined });
    await User.updateMany({ _id: { $in: t.members } }, { team: t._id });
    teams.push({ t, d });
  }

  const taskTitles = ['Set up repository & CI', 'Design database schema', 'Build authentication', 'Create wireframes in Figma', 'Collect dataset', 'Train baseline model', 'Build REST API', 'Integrate maps', 'Write unit tests', 'Deploy staging server', 'Prepare mid-term presentation', 'User testing with 10 people', 'Optimize model for mobile', 'Write project report', 'Record demo video'];
  const statuses = ['done', 'done', 'done', 'done', 'done', 'in_progress', 'in_progress', 'review', 'todo', 'todo', 'backlog', 'todo', 'backlog', 'backlog', 'backlog'];
  for (const { t, d } of teams) {
    const people = [d.lead, ...d.members];
    const n = d.status === 'approved' ? taskTitles.length : 4;
    const tasks = [];
    for (let i = 0; i < n; i += 1) {
      tasks.push({ team: t._id, number: i + 1, title: taskTitles[i], description: `Details for **${taskTitles[i]}**.`, status: statuses[i], priority: rand(['low', 'medium', 'medium', 'high', 'urgent']), labels: [rand(['frontend', 'backend', 'ml', 'docs', 'devops'])], assignees: [people[i % people.length]._id], dueDate: daysAgo(30 - i * 4), estimateHours: 2 + (i % 6), createdBy: d.lead._id, completedAt: statuses[i] === 'done' ? daysAgo(40 - i * 3) : undefined, order: i });
    }
    await Task.insertMany(tasks);
    await Team.updateOne({ _id: t._id }, { taskSeq: n });

    // ~60 days of work updates for heatmaps & streaks
    const updates = [];
    for (const p of people) {
      for (let day = 0; day < 60; day += 1) {
        const consistency = p.username === 'lead1' ? 0.92 : d.status === 'approved' ? 0.6 : 0.25;
        if (Math.random() > consistency && day !== 0) continue;
        if (day === 0 && p.username !== 'lead1') continue;
        const reviewed = day > 3 && d.guide && Math.random() < 0.7;
        updates.push({
          user: p._id, team: t._id, date: dayStart(daysAgo(day)),
          title: rand(['Worked on API endpoints', 'Model training experiments', 'UI polish & bug fixes', 'Research & literature review', 'Integrated maps module', 'Wrote tests', 'Field survey notes', 'Refactored database layer']),
          workDone: '- Implemented the planned changes\n- Pushed commits and opened a PR\n- Synced with the team on next steps',
          blockers: Math.random() < 0.12 ? 'Waiting for dataset access from the partner NGO.' : '',
          nextPlan: 'Continue with the next task on the board.', hours: 1 + Math.floor(Math.random() * 6), mood: rand(['great', 'good', 'good', 'okay', 'stuck']),
          status: reviewed ? 'reviewed' : 'submitted',
          review: reviewed ? { by: d.guide._id, feedback: rand(['Good progress, keep it up.', 'Please add more detail on testing.', 'Nice work!', 'Focus on the core feature first.']), rating: 3 + Math.floor(Math.random() * 3), at: daysAgo(day - 1) } : undefined,
          createdAt: new Date(Math.min(daysAgo(day, 18).getTime(), Date.now() - 3600000)),
        });
      }
    }
    await WorkUpdate.insertMany(updates);
  }

  const rubric = (items) => items.map(([criterion, maxScore]) => ({ criterion, maxScore }));
  const milestones = await Milestone.create([
    { batch: batch._id, order: 1, title: 'M1 · Problem analysis & synopsis', description: 'Submit the synopsis: problem understanding, stakeholders, proposed solution and feasibility.', startDate: daysAgo(60), dueDate: daysAgo(45), weight: 15, deliverables: ['Synopsis PDF', 'Stakeholder map'], rubric: rubric([['Problem understanding', 10], ['Solution approach', 10], ['Feasibility', 5]]), resultsPublished: true, createdBy: U.admin._id },
    { batch: batch._id, order: 2, title: 'M2 · Design & architecture review', description: 'System architecture, data model, UI wireframes and tech choices.', startDate: daysAgo(44), dueDate: daysAgo(20), weight: 20, deliverables: ['Architecture diagram', 'Wireframes', 'DB schema'], rubric: rubric([['Architecture', 10], ['UI/UX design', 10], ['Technical depth', 10]]), resultsPublished: false, createdBy: U.admin._id },
    { batch: batch._id, order: 3, title: 'M3 · Mid-term prototype demo', description: 'Working prototype of the core flow with a live demo.', startDate: daysAgo(19), dueDate: daysAgo(-10), weight: 25, deliverables: ['Demo video', 'Repository link', 'Progress report'], rubric: rubric([['Functionality', 15], ['Code quality', 10], ['Presentation', 5]]), createdBy: U.admin._id },
    { batch: batch._id, order: 4, title: 'M4 · Final product & report', description: 'Final product, documentation, impact assessment and viva.', startDate: daysAgo(-11), dueDate: daysAgo(-60), weight: 40, deliverables: ['Final report', 'Deployed app', 'Poster'], rubric: rubric([['Impact', 15], ['Completeness', 15], ['Innovation', 10], ['Viva', 10]]), allowLate: false, createdBy: U.admin._id },
  ]);

  const [nourish, green] = [teams[0], teams[1]];
  const contrib = (t, d) => {
    const ppl = [d.lead, ...d.members];
    const base = Math.floor(100 / ppl.length);
    return ppl.map((p, i) => ({ user: p._id, percent: i === 0 ? 100 - base * (ppl.length - 1) : base }));
  };
  const grade = (m, pcts, by) => {
    const scores = m.rubric.map((r, i) => ({ criterion: r.criterion, score: Math.round(r.maxScore * pcts[i % pcts.length]), maxScore: r.maxScore, comment: '' }));
    return { scores, total: scores.reduce((a, b) => a + b.score, 0), maxTotal: scores.reduce((a, b) => a + b.maxScore, 0), feedback: 'Solid work. See comments per criterion.', gradedBy: by, gradedAt: daysAgo(30) };
  };
  await Submission.create([
    { milestone: milestones[0]._id, team: nourish.t._id, batch: batch._id, submittedBy: U.lead1._id, content: 'Synopsis attached. We interviewed 6 Anganwadi workers in two villages.', links: [{ label: 'Synopsis', url: 'https://example.com/nutriscan-synopsis.pdf' }], contributions: contrib(nourish.t, nourish.d), reflection: 'Field visits changed our understanding of connectivity constraints.', status: 'graded', evaluation: grade(milestones[0], [0.9, 0.8, 0.8], U.guide1._id), history: [{ status: 'submitted', by: U.lead1._id, at: daysAgo(46) }, { status: 'graded', by: U.guide1._id, at: daysAgo(30) }], createdAt: daysAgo(46) },
    { milestone: milestones[0]._id, team: green.t._id, batch: batch._id, submittedBy: U.lead2._id, content: 'Synopsis with survey of 40 households.', links: [{ label: 'Synopsis', url: 'https://example.com/binsense-synopsis.pdf' }], contributions: contrib(green.t, green.d), status: 'graded', isLate: true, evaluation: grade(milestones[0], [0.7, 0.8, 0.6], U.guide2._id), history: [{ status: 'submitted', by: U.lead2._id, at: daysAgo(44) }, { status: 'graded', by: U.guide2._id, at: daysAgo(30) }], createdAt: daysAgo(44) },
    { milestone: milestones[1]._id, team: nourish.t._id, batch: batch._id, submittedBy: U.lead1._id, content: 'Architecture + wireframes. Model runs on-device with TFLite.', links: [{ label: 'Figma', url: 'https://figma.com/file/example' }], contributions: contrib(nourish.t, nourish.d), status: 'graded', evaluation: grade(milestones[1], [0.8, 0.9, 0.7], U.guide1._id), history: [{ status: 'submitted', by: U.lead1._id, at: daysAgo(21) }, { status: 'graded', by: U.guide1._id, at: daysAgo(12) }], createdAt: daysAgo(21) },
    { milestone: milestones[1]._id, team: green.t._id, batch: batch._id, submittedBy: U.lead2._id, content: 'Architecture diagram and DB schema.', contributions: contrib(green.t, green.d), status: 'submitted', history: [{ status: 'submitted', by: U.lead2._id, at: daysAgo(20) }], createdAt: daysAgo(20) },
  ]);

  await Meeting.create([
    { team: nourish.t._id, title: 'Weekly sync #8', agenda: 'Demo model accuracy, plan M3', scheduledAt: daysAgo(-2, 15), durationMins: 45, mode: 'online', location: 'https://meet.example.com/nourish', createdBy: U.guide1._id },
    { team: nourish.t._id, title: 'Weekly sync #7', agenda: 'Review M2 feedback', scheduledAt: daysAgo(5, 15), mode: 'offline', location: 'Lab 3', status: 'completed', minutes: 'Discussed M2 feedback. Decided to compress model further.', actionItems: ['Quantize model', 'Fix sync bug'], attendance: [nourish.d.lead, ...nourish.d.members].map((p, i) => ({ user: p._id, status: i === 3 ? 'absent' : 'present' })), createdBy: U.guide1._id },
    { team: green.t._id, title: 'Hardware review', agenda: 'ESP32 sensor calibration', scheduledAt: daysAgo(-1, 11), mode: 'offline', location: 'IoT Lab', createdBy: U.guide2._id },
  ]);

  await Announcement.create([
    { title: 'Mid-term demo schedule released', body: 'M3 demos happen next week. Each team gets **15 minutes** (10 demo + 5 Q&A). Upload your demo video before the slot.', priority: 'important', pinned: true, author: U.admin._id },
    { title: 'Welcome to ProjectHub 🎉', body: 'Post daily work updates, keep your board current and submit milestones on time. Your guide reviews every update.', author: U.superadmin._id },
    { title: 'Team Nourish: dataset access approved', body: 'The partner NGO has shared the anonymised dataset. Check the drive link in the team discussion.', author: U.guide1._id, audience: { roles: [], teams: [nourish.t._id] } },
  ]);

  await Comment.create([
    { entityType: 'team', entityId: nourish.t._id, team: nourish.t._id, author: U.guide1._id, body: 'Great start everyone. @lead1 please share the field-visit notes here.' },
    { entityType: 'team', entityId: nourish.t._id, team: nourish.t._id, author: U.lead1._id, body: 'Uploaded to the drive. Summary: connectivity is the biggest constraint.' },
  ]);

  // ---- kudos, focus sessions, peer reviews, chat ----
  const kudosNotes = ['Fixed the build at midnight before the demo', 'Amazing wireframes, the guide loved them', 'Explained the model so clearly', 'Unblocked me on the API bug', 'Ran the user survey like a pro', 'Clean PR, great tests'];
  const kd = [];
  for (const { d, t } of teams) {
    const ppl = [d.lead, ...d.members];
    ppl.forEach((p, i) => {
      const to = ppl[(i + 1) % ppl.length];
      if (to._id.equals(p._id)) return;
      kd.push({ from: p._id, to: to._id, team: t._id, emoji: rand(['🙌', '🚀', '🧠', '🛠️', '💡', '🤝', '🔥', '🏆']), message: rand(kudosNotes), createdAt: daysAgo(Math.floor(Math.random() * 20)) });
    });
  }
  kd.push({ from: U.guide1._id, to: U.lead1._id, team: nourish.t._id, emoji: '🏆', message: 'Outstanding leadership during the M2 review', createdAt: daysAgo(3) });
  kd.push({ from: U.member2._id, to: U.lead1._id, team: nourish.t._id, emoji: '🤝', message: 'Always there to pair-program', createdAt: daysAgo(6) });
  kd.push({ from: U.member3._id, to: U.lead1._id, team: nourish.t._id, emoji: '💡', message: 'The offline-sync idea was genius', createdAt: daysAgo(9) });
  await Kudos.insertMany(kd);

  const allTasks = await Task.find({ team: { $in: [nourish.t._id, green.t._id] } }).select('_id team assignees');
  const fs = [];
  for (const task of allTasks) {
    for (const a of task.assignees) {
      const n = 1 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i += 1) {
        const when = daysAgo(Math.floor(Math.random() * 30), 9 + Math.floor(Math.random() * 8));
        const minutes = rand([25, 25, 25, 50]);
        fs.push({ user: a, team: task.team, task: task._id, minutes, startedAt: new Date(when.getTime() - minutes * 60000), createdAt: when });
      }
    }
  }
  for (let i = 0; i < 14; i += 1) fs.push({ user: U.lead1._id, team: nourish.t._id, task: null, minutes: 50, note: 'Deep work', startedAt: daysAgo(i, 7), createdAt: daysAgo(i, 8) });
  await FocusSession.insertMany(fs);

  const pr = [];
  for (const { d, t } of [nourish, green]) {
    const ppl = [d.lead, ...d.members];
    for (const a of ppl) for (const b of ppl) {
      if (a._id.equals(b._id)) continue;
      const r = () => 3 + Math.floor(Math.random() * 3);
      pr.push({ milestone: milestones[0]._id, team: t._id, reviewer: a._id, reviewee: b._id, ratings: { technical: r(), communication: r(), reliability: r(), teamwork: r() }, comment: rand(['Great teammate', 'Could communicate blockers earlier', 'Very reliable', '']) });
    }
  }
  await PeerReview.insertMany(pr);

  const chat = [
    [U.lead1, 'Morning team! Stand-up in 10 mins 🚀', 0.2],
    [U.member1, 'On it. Finished the new onboarding screens yesterday', 0.19],
    [U.member2, 'Sync queue retry logic is done, PR is up', 0.18],
    [U.member3, 'Model accuracy is now 91% on the validation set 🎯', 0.15],
    [U.guide1, 'Excellent progress. @lead1 please add the accuracy chart to the M3 report.', 0.1],
    [U.lead1, 'Will do! Thanks ma\'am', 0.09],
  ];
  await Message.insertMany(chat.map(([u, body, dAgo]) => ({ team: nourish.t._id, user: u._id, body, createdAt: new Date(Date.now() - dAgo * 86400000) })));
  await Message.insertMany([
    { team: green.t._id, user: U.lead2._id, body: 'ESP32 sensor calibration done ✅', createdAt: daysAgo(1, 9) },
    { team: green.t._id, user: U.member4._id, body: 'Nice! I will wire up the MQTT bridge today', createdAt: daysAgo(1, 10) },
  ]);

  const acts = [];
  for (const { t, d } of teams) {
    acts.push({ actor: d.lead._id, action: 'team.created', message: `${d.lead.name} created team ${t.name}`, team: t._id, createdAt: daysAgo(58) });
    if (d.guide) acts.push({ actor: U.admin._id, action: 'team.guide_assigned', message: `Priya Admin assigned ${d.guide.name} as guide of ${t.name}`, team: t._id, createdAt: daysAgo(55) });
    for (const m of d.members) acts.push({ actor: m._id, action: 'team.joined', message: `${m.name} joined ${t.name}`, team: t._id, createdAt: daysAgo(57) });
    acts.push({ actor: d.lead._id, action: 'task.moved', message: `${d.lead.name} moved #3 to done`, team: t._id, createdAt: daysAgo(2) });
  }
  await Activity.insertMany(acts);

  console.log('\nSeed complete. Demo logins (email or username):');
  console.table([
    ['Super admin', 'superadmin', 'Super@123'], ['Admin', 'admin', 'Admin@123'], ['Guide', 'guide1 / guide2', 'Guide@123'],
    ['Team lead', 'lead1 / lead2 / lead3', 'Lead@123'], ['Member', 'member1 … member7', 'Member@123'],
  ].map(([role, login, password]) => ({ role, login, password })));
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

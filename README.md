# ProjectHub

A project-management platform for student programs: teams pick societal problem statements, post daily work updates, run a Kanban board, and submit milestones. Guides review the updates and grade the milestones with rubrics, and admins run the whole program. The UI follows GitHub's design (dark and light themes).

**Stack:** MongoDB · Express 5 · React 18 (Vite) · Node.js · Socket.IO (real-time)

---

## Roles

| Role | What they can do |
|---|---|
| **Super Admin** | Everything an admin can do, plus: create/promote admins, system settings (branding, site banner, self-registration, maintenance mode), system health (DB collections, memory, uptime), delete users and batches |
| **Admin** | Manage users (create, CSV bulk import, reset password, disable, export), batches, problem statements, and milestones with rubrics. Approve or reject teams, assign guides (with capacity checks), publish results, post announcements, view analytics and the audit log, export CSVs |
| **Guide** | Mentor the assigned teams: review queue, rate work updates (★1–5, approve or request revision), grade submissions with the rubric, request redos, schedule meetings, take attendance and minutes, announce to their teams |
| **Team Lead** | Create a team, pick a problem statement, invite members with a code, edit the project README and links, manage the board, submit milestones (with the contribution split and a reflection), transfer leadership |
| **Member** | Join a team with an invite code, work tasks, post daily work updates, comment, @mention people, react to updates |

## Features

- **Dashboards for each role.** Streaks, team health, assigned tasks, upcoming deadlines and meetings, activity, and charts.
- **Team workspace, laid out like a GitHub repo.** Tabs for README, Board, Work updates, Submissions, Meetings, Members, Discussion, Activity and Settings.
- **Kanban board.** Drag and drop across Backlog → Todo → In Progress → Review → Done, with priorities, labels, assignees, due dates, comments, and live sync between teammates.
- **Work updates.** Daily logs with blockers (the guide and lead are notified instantly), hours, mood and links. Guides review them with ratings.
- **Contribution heatmap and streaks.** GitHub-style yearly graph with current and longest streak.
- **Team health score (0–100).** Computed from update cadence, task completion, overdue tasks and on-time milestone delivery. Teams are flagged Healthy, At risk or Critical.
- **Milestones.** Open and due dates, weights, deliverables, rubrics, and a late flag or late block. Submissions take files, links, a contribution % split and a reflection. Each submission keeps a version history.
- **Evaluation.** Sliders for each rubric criterion with a comment on each one, a redo workflow, and results hidden until an admin **publishes** them.
- **Leaderboard.** Weighted scores with a podium, and a CSV export of results.
- **Meetings.** Agenda, online link or room, minutes, action items, attendance (present/late/absent/excused), and an attendance CSV.
- **Announcements.** Targeted by role, batch or team, with priority and pinning.
- **Real-time notifications.** Delivered over Socket.IO, plus an inbox page.
- **Command palette** (`⌘K` / `Ctrl+K` / `/`). Searches teams, people, tasks and problems, and jumps to any page.
- **Audit log.** Records every action, including the IP address.
- **Analytics.** Health radar, mentor load, teams by domain, team status, and the users mix.

---

## Run locally with MongoDB Compass

### 1. Install the prerequisites
- **Node.js 18+**: https://nodejs.org
- **MongoDB Community Server**, which is the database itself: https://www.mongodb.com/try/download/community
  Windows: tick *"Install MongoD as a Service"*. macOS: `brew tap mongodb/brew && brew install mongodb-community && brew services start mongodb-community`.
- **MongoDB Compass**, the GUI: https://www.mongodb.com/try/download/compass

> Compass only *views* the database. The MongoDB server has to be running too. Without installing anything, you can run it with Docker: `docker run -d -p 27017:27017 --name mongo mongo:7`

### 2. Connect Compass
Open Compass → **New connection** → URI `mongodb://localhost:27017` → **Connect**. The `projecthub` database shows up after the next step.

### 3. Install, seed and run
```bash
cd projecthub
npm run setup                          # installs root, server and client deps
cp server/.env.example server/.env     # Windows: copy server\.env.example server\.env
npm run seed                           # demo data (WIPES the projecthub database)
npm run dev                            # API on :5000, web app on :5173
```
Open **http://localhost:5173**. In Compass, refresh to browse the `projecthub` collections (users, teams, tasks, workupdates, submissions…).

**Full step-by-step guide (Windows/macOS, troubleshooting, deployment): [SETUP_GUIDE.md](SETUP_GUIDE.md)**

### Demo accounts
Sign in with a username or email. The login page also has one-click demo buttons.

| Role | Username | Password |
|---|---|---|
| Super Admin | `superadmin` | `Super@123` |
| Admin | `admin` | `Admin@123` |
| Guide | `guide1`, `guide2` | `Guide@123` |
| Team Lead | `lead1`, `lead2`, `lead3` (pending team) | `Lead@123` |
| Member | `member1` … `member7` (`member7` has no team) | `Member@123` |

New members can join a team with the invite code shown at **Team → Members** (log in as the lead).

---

## Deploy online

The server also serves the built React app, so it deploys as **one web service plus one MongoDB**.

### Option A: Render / Railway + MongoDB Atlas (free tiers)
1. Create a free cluster on **MongoDB Atlas**. Add a database user, allow network access `0.0.0.0/0`, and copy the connection string (`mongodb+srv://…/projecthub`).
2. Push this folder to GitHub and create a **Web Service** on Render (or Railway) from it:
   - Root directory: `projecthub`
   - Build command: `npm run setup && npm run build`
   - Start command: `npm start`
3. Set these environment variables:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | your Atlas URI |
| `JWT_SECRET` | a long random string (`openssl rand -hex 32`) |
| `CLIENT_URL` | your public URL, e.g. `https://projecthub.onrender.com` |

4. Optional demo data: open the service shell and run `cd server && node src/seed.js --force`.
   Otherwise, create the first super admin in Atlas/Compass, or seed and then change the passwords.

> Uploaded files are stored on local disk (`server/uploads`). On hosts with ephemeral disks, attach a persistent disk mounted at `server/uploads` (set `UPLOAD_DIR` to its path).

### Option B: any VPS with Docker
```bash
JWT_SECRET=$(openssl rand -hex 32) docker compose up -d --build
docker compose exec app node src/seed.js --force    # optional demo data
```
The app runs on `:5000`, and MongoDB is exposed on `:27017` so Compass can connect. Put Nginx or Caddy in front for HTTPS.

---

## Project structure
```
projecthub/
├── server/                 Express API + Socket.IO
│   └── src/
│       ├── models/         User, Batch, ProblemStatement, Team, Task, WorkUpdate,
│       │                   Milestone, Submission, Meeting, Announcement, Comment,
│       │                   Notification, Activity (audit), Setting
│       ├── routes/         auth, users, batches, problems, teams, tasks, updates,
│       │                   milestones, submissions, meetings, announcements,
│       │                   comments, notifications, analytics, admin, search
│       ├── utils/          access control, health score, streaks, CSV, notifications
│       └── seed.js         demo data
└── client/                 React + Vite
    └── src/
        ├── pages/          dashboards, team workspace, admin console, …
        ├── components/     layout, command palette, heatmap, board, comments, …
        └── styles/app.css  GitHub Primer–style theme (dark + light)
```

## Security notes
- Passwords are hashed with bcrypt. Auth uses JWT bearer tokens, and the login and register endpoints are rate-limited.
- Every endpoint checks the user's role *and* their relationship to the team: a guide only sees their own teams, and students only see their own team.
- Only a super admin can create or promote admins. Production refuses to start without a real `JWT_SECRET`.
- CSV exports neutralise spreadsheet formulas. Uploads are type- and size-limited, with random file names.

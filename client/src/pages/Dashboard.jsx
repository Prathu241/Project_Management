import { Link } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, PieChart, Pie } from 'recharts';
import { FlameIcon, PulseIcon, IssueOpenedIcon, PeopleIcon, ChecklistIcon, StackIcon, CalendarIcon, PersonIcon, LightBulbIcon, AlertIcon, MegaphoneIcon, PlusIcon, KeyIcon } from '@primer/octicons-react';
import { useAuth } from '../lib/auth';
import { useFetch } from '../lib/useFetch';
import { Spinner, ErrorBox, HealthRing, HealthLabel, Label, Avatar, Blank, StatusLabel } from '../components/ui';
import { ActivityFeed, Upcoming } from '../components/Feed';
import Heatmap from '../components/Heatmap';
import InactivityRadar from '../components/Radar';
import { XpBar, LevelChip } from '../components/Gamify';
import { fmtDate, TEAM_STATUS, TASK_COLS, DOMAIN_COLORS, label, timeAgo, ROLE_LABEL } from '../lib/utils';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const tip = { contentStyle: { background: 'var(--bg-overlay)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--fg)' }, cursor: { fill: 'var(--bg-hover)' } };

export const Stat = ({ icon: Icon, k, v, d, color }) => (
  <div className="stat">
    <div className="k"><Icon size={14} /> {k}</div>
    <div className="v" style={{ color }}>{v}</div>
    {d && <div className="d">{d}</div>}
  </div>
);

function Announcements() {
  const { data } = useFetch('/announcements', { params: { limit: 3 }, initial: [] });
  if (!data?.length) return null;
  return (
    <div className="box">
      <div className="box-header"><h4 className="row"><MegaphoneIcon /> Announcements</h4><Link to="/announcements" className="small">View all</Link></div>
      {data.map((a) => (
        <div key={a._id} className="box-row" style={{ display: 'block' }}>
          <div className="row"><b className="small">{a.title}</b>{a.priority !== 'normal' && <Label color={a.priority === 'urgent' ? 'red' : 'yellow'}>{a.priority}</Label>}</div>
          <div className="small muted">{a.author?.name} · {timeAgo(a.createdAt)}</div>
        </div>
      ))}
    </div>
  );
}

export function UpdatesChart({ data, height = 180 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <defs><linearGradient id="g1" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#00e676" stopOpacity={0.9} /><stop offset="100%" stopColor="#00e676" stopOpacity={0.3} /></linearGradient></defs>
        <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} stroke="var(--fg-subtle)" fontSize={11} />
        <YAxis allowDecimals={false} stroke="var(--fg-subtle)" fontSize={11} />
        <Tooltip {...tip} />
        <Area type="monotone" dataKey="updates" stroke="#00e676" strokeWidth={3} fill="url(#g1)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function XpStrip({ user }) {
  const { config } = useAuth();
  const { data: g } = useFetch(config.gamificationEnabled === false ? null : `/gamification/user/${user._id}`);
  if (!g) return null;
  return (
    <div className="box mb-3">
      <div className="box-body row wrap" style={{ gap: 16 }}>
        <LevelChip level={g.level} title={g.title} />
        <div className="grow" style={{ minWidth: 220 }}><XpBar g={g} /></div>
        <span style={{ fontSize: 22 }} title="Badges earned">{g.badges.filter((b) => b.earned).map((b) => b.icon).join(' ') || '—'}</span>
        <Link to="/hall-of-fame" className="btn btn-sm">Hall of fame →</Link>
      </div>
    </div>
  );
}

function StudentDash({ d, user }) {
  const team = d.team;
  return (
    <>
      <XpStrip user={user} />
      {!team && (
        <div className="flash info">
          <PeopleIcon />
          <div className="grow">{user.role === 'team_lead' ? 'You are not leading a team yet. Create one and pick a problem statement.' : 'You are not in a team yet. Ask your team lead for the invite code.'}</div>
          <Link to="/team" className="btn btn-sm btn-primary">{user.role === 'team_lead' ? 'Create team' : 'Join team'}</Link>
        </div>
      )}
      {team && !d.postedToday && (
        <div className="flash warn">
          <PulseIcon />
          <div className="grow">You haven't posted today's work update{d.streak.current ? ` — keep your ${d.streak.current}-day streak alive! 🔥` : '.'}</div>
          <Link to="/updates?new=1" className="btn btn-sm btn-primary"><PlusIcon /> Post update</Link>
        </div>
      )}
      <div className="grid grid-4 mb-3">
        <Stat icon={FlameIcon} k="Current streak" v={`${d.streak.current} 🔥`} d={`Longest: ${d.streak.longest} days`}  />
        <Stat icon={PulseIcon} k="Updates this week" v={d.weekUpdates} d="Target: 5 per week" />
        <Stat icon={IssueOpenedIcon} k="My open tasks" v={d.myTasks.length} d={`${d.myTasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date()).length} overdue`} />
        <Stat icon={ChecklistIcon} k="Team health" v={d.health ? `${d.health.score}/100` : '—'} d={d.health && <HealthLabel health={d.health} />} />
      </div>
      <div className="layout-side">
        <div className="col gap-3">
          {team && (
            <div className="box">
              <div className="box-header">
                <h4 className="row"><PeopleIcon /> <Link to="/team">{team.name}</Link> <StatusLabel map={TEAM_STATUS} value={team.status} /></h4>
                <Link to="/team/board" className="btn btn-sm">Open board</Link>
              </div>
              <div className="box-body row gap-3" style={{ alignItems: 'flex-start' }}>
                <HealthRing health={d.health} size={72} />
                <div className="grow">
                  <h3 style={{ margin: 0 }}>{team.project?.title || 'Untitled project'}</h3>
                  <p className="muted small mt-1">{team.project?.abstract || 'Add an abstract from team settings.'}</p>
                  <div className="row wrap small muted">
                    {team.problemStatement && <span className="row"><LightBulbIcon size={12} /> {team.problemStatement.code}</span>}
                    <span className="row"><PersonIcon size={12} /> Guide: {team.guide ? <Link to={`/u/${team.guide.username}`}>{team.guide.name}</Link> : 'not assigned yet'}</span>
                  </div>
                  {d.health && (
                    <div className="grid grid-4 mt-2" style={{ gap: 8 }}>
                      {Object.entries(d.health.factors).map(([k, v]) => (
                        <div key={k}><div className="small muted">{label(k.replace(/([A-Z])/g, ' $1').toLowerCase())}</div><div className="progress"><span style={{ width: `${v}%`, background: v >= 70 ? 'var(--success)' : v >= 40 ? 'var(--attention)' : 'var(--danger)' }} /></div></div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          <div className="box">
            <div className="box-header"><h4 className="row"><IssueOpenedIcon /> Assigned to me</h4></div>
            {!d.myTasks.length && <Blank>No open tasks. Nice!</Blank>}
            {d.myTasks.map((t) => {
              const col = TASK_COLS.find((c) => c.key === t.status);
              return (
                <Link key={t._id} to={`/team/board?task=${t._id}`} className="box-row" style={{ color: 'var(--fg)' }}>
                  <IssueOpenedIcon fill={col.color} />
                  <span className="grow truncate"><span className="muted">#{t.number}</span> {t.title}</span>
                  <Label>{col.label}</Label>
                  {t.dueDate && <span className={`small ${new Date(t.dueDate) < new Date() ? 'prio-urgent' : 'muted'}`}>{fmtDate(t.dueDate)}</span>}
                </Link>
              );
            })}
          </div>
          <div className="box">
            <div className="box-header"><h4>Your contributions</h4><Link className="small" to={`/u/${user.username}`}>Profile</Link></div>
            <div className="box-body"><Heatmap data={d.heatmap} /></div>
          </div>
        </div>
        <div className="col gap-3">
          <InactivityRadar />
          <Upcoming milestones={d.milestones} meetings={d.meetings} />
          <Announcements />
          <div className="box"><div className="box-header"><h4>Team activity</h4></div><div className="box-body"><ActivityFeed items={d.activity} /></div></div>
        </div>
      </div>
    </>
  );
}

function GuideDash({ d }) {
  return (
    <>
      <div className="grid grid-4 mb-3">
        <Stat icon={PeopleIcon} k="Teams mentored" v={d.teams.length} d={`${d.teams.filter((t) => t.health.label !== 'healthy').length} need attention`} />
        <Stat icon={PulseIcon} k="Updates to review" v={d.pendingUpdates} d={<Link to="/reviews">Open review queue →</Link>} color={d.pendingUpdates ? 'var(--attention)' : undefined} />
        <Stat icon={StackIcon} k="Submissions to evaluate" v={d.pendingSubs} d={<Link to="/reviews?tab=submissions">Evaluate →</Link>} color={d.pendingSubs ? 'var(--accent)' : undefined} />
        <Stat icon={CalendarIcon} k="Upcoming meetings" v={d.meetings.length} d={<Link to="/meetings?new=1">Schedule →</Link>} />
      </div>
      <div className="layout-side">
        <div className="col gap-3">
          <div className="box">
            <div className="box-header"><h4>Your teams</h4><Link to="/teams" className="small">All teams</Link></div>
            {!d.teams.length && <Blank icon={PeopleIcon}>No teams assigned yet. An admin will assign teams to you.</Blank>}
            {d.teams.map((t) => (
              <Link key={t._id} to={`/teams/${t.slug}`} className="box-row" style={{ color: 'var(--fg)' }}>
                <HealthRing health={t.health} size={44} />
                <div className="grow">
                  <div className="row"><b>{t.name}</b><StatusLabel map={TEAM_STATUS} value={t.status} /></div>
                  <div className="small muted truncate">{t.project?.title} · {t.problemStatement?.code} · lead {t.lead?.name}</div>
                </div>
                <div className="small muted hide-mobile" style={{ textAlign: 'right' }}>{t.health.tasks.done}/{t.health.tasks.total} tasks<br />{t.health.updatesThisWeek} update-days this week</div>
              </Link>
            ))}
          </div>
          <div className="box"><div className="box-header"><h4>Updates from your teams (14 days)</h4></div><div className="box-body"><UpdatesChart data={d.updatesPerDay} /></div></div>
        </div>
        <div className="col gap-3">
          <Upcoming milestones={d.milestones} meetings={d.meetings} />
          <Announcements />
          <div className="box"><div className="box-header"><h4>Recent activity</h4></div><div className="box-body"><ActivityFeed items={d.activity} /></div></div>
        </div>
      </div>
    </>
  );
}

function AdminDash({ d }) {
  const users = Object.values(d.usersByRole).reduce((a, b) => a + b, 0);
  const teams = Object.values(d.teamsByStatus).reduce((a, b) => a + b, 0);
  const subs = Object.entries(d.subsByStatus).map(([k, v]) => ({ name: label(k), value: v }));
  return (
    <>
      {d.teamsByStatus.pending > 0 && (
        <div className="flash warn"><AlertIcon /><div className="grow"><b>{d.teamsByStatus.pending}</b> team(s) waiting for approval{d.unassigned ? `, ${d.unassigned} without a guide` : ''}.</div><Link to="/teams?status=pending" className="btn btn-sm">Review teams</Link></div>
      )}
      <div className="grid grid-4 mb-3">
        <Stat icon={PersonIcon} k="Users" v={users} d={Object.entries(d.usersByRole).map(([r, n]) => `${n} ${ROLE_LABEL[r]}`).join(' · ')} />
        <Stat icon={PeopleIcon} k="Teams" v={teams} d={`${d.teamsByStatus.approved || 0} approved · ${d.teamsByStatus.pending || 0} pending`} />
        <Stat icon={LightBulbIcon} k="Active problem statements" v={d.problems} d={<Link to="/problems">Manage →</Link>} />
        <Stat icon={StackIcon} k="Submissions awaiting review" v={(d.subsByStatus.submitted || 0) + (d.subsByStatus.under_review || 0)} d={<Link to="/submissions">Open →</Link>} />
      </div>
      <div className="layout-side">
        <div className="col gap-3">
          <div className="box"><div className="box-header"><h4>Work updates across the program (14 days)</h4></div><div className="box-body"><UpdatesChart data={d.updatesPerDay} height={200} /></div></div>
          <div className="grid grid-2">
            <div className="box">
              <div className="box-header"><h4>Teams by domain</h4></div>
              <div className="box-body">
                {!d.domains.length ? <Blank>No data yet</Blank> : (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={d.domains} layout="vertical" margin={{ left: 10 }}>
                      <XAxis type="number" allowDecimals={false} stroke="var(--fg-subtle)" fontSize={11} />
                      <YAxis type="category" dataKey="domain" width={110} stroke="var(--fg-subtle)" fontSize={11} />
                      <Tooltip {...tip} />
                      <Bar dataKey="teams" stroke="#000" strokeWidth={2}>{d.domains.map((_, i) => <Cell key={i} fill={DOMAIN_COLORS[i % DOMAIN_COLORS.length]} />)}</Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
            <div className="box">
              <div className="box-header"><h4>Submissions</h4></div>
              <div className="box-body">
                {!subs.length ? <Blank>No submissions yet</Blank> : (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={subs} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                        {subs.map((_, i) => <Cell key={i} fill={['#4d6bff', '#ffe600', '#ff3d3d', '#ff6ac1'][i % 4]} />)}
                      </Pie>
                      <Tooltip {...tip} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
          <div className="box">
            <div className="box-header"><h4 className="row"><AlertIcon /> Teams needing attention</h4><Link to="/analytics" className="small">Analytics</Link></div>
            {!d.atRisk.length && <Blank>All approved teams are healthy 💚</Blank>}
            {d.atRisk.map((t) => (
              <Link key={t._id} to={`/teams/${t.slug}`} className="box-row" style={{ color: 'var(--fg)' }}>
                <HealthRing health={t.health} size={36} />
                <b className="grow">{t.name}</b>
                <span className="small muted hide-mobile">cadence {t.health.factors.cadence}% · tasks {t.health.factors.taskFlow}% · overdue {t.health.tasks.overdue}</span>
                <HealthLabel health={t.health} />
              </Link>
            ))}
          </div>
        </div>
        <div className="col gap-3">
          <div className="box">
            <div className="box-header"><h4>Quick actions</h4></div>
            <div className="box-body col">
              <Link className="btn btn-block" to="/admin/users?new=1"><PersonIcon /> Add users</Link>
              <Link className="btn btn-block" to="/problems?new=1"><LightBulbIcon /> New problem statement</Link>
              <Link className="btn btn-block" to="/milestones?new=1"><ChecklistIcon /> New milestone</Link>
              <Link className="btn btn-block" to="/announcements?new=1"><MegaphoneIcon /> Announce</Link>
              <Link className="btn btn-block" to="/teams?guide=none"><KeyIcon /> Assign guides ({d.unassigned})</Link>
            </div>
          </div>
          <Upcoming milestones={d.milestones} meetings={d.meetings} />
          <div className="box">
            <div className="box-header"><h4>New users</h4></div>
            {d.recentUsers.map((u) => (
              <Link to={`/u/${u.username}`} key={u._id} className="box-row" style={{ color: 'var(--fg)' }}><Avatar user={u} size={24} /><span className="grow small">{u.name}</span><span className="small muted">{timeAgo(u.createdAt)}</span></Link>
            ))}
          </div>
          <div className="box"><div className="box-header"><h4>Recent activity</h4><Link className="small" to="/admin/audit">Audit log</Link></div><div className="box-body"><ActivityFeed items={d.activity} /></div></div>
        </div>
      </div>
    </>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/analytics/dashboard');
  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>{greet()}, {user.name.split(' ')[0]} 👋</h1>
          <div className="sub">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} · signed in as <b>{ROLE_LABEL[user.role]}</b></div>
        </div>
      </div>
      <ErrorBox error={error} />
      {loading || !data ? <Spinner /> : data.kind === 'student' ? <StudentDash d={data} user={user} /> : data.kind === 'guide' ? <GuideDash d={data} /> : <AdminDash d={data} />}
    </div>
  );
}


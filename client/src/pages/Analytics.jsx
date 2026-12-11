import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { GraphIcon, DownloadIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { download } from '../lib/api';
import { Spinner, HealthRing, HealthLabel, StatusLabel } from '../components/ui';
import { UpdatesChart } from './Dashboard';
import { ROLE_LABEL, TEAM_STATUS, DOMAIN_COLORS, label } from '../lib/utils';

const tip = { contentStyle: { background: 'var(--bg-overlay)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--fg)' }, cursor: { fill: 'var(--bg-hover)' } };
const Box = ({ title, children, action }) => <div className="box"><div className="box-header"><h4>{title}</h4>{action}</div><div className="box-body">{children}</div></div>;

export default function Analytics() {
  const { data: d, loading } = useFetch('/analytics/dashboard');
  const { data: teams } = useFetch('/teams', { params: { health: true }, initial: [] });
  const { data: guides } = useFetch('/users/guides', { initial: [] });
  if (loading || !d) return <Spinner />;
  const roles = Object.entries(d.usersByRole).map(([k, v]) => ({ name: ROLE_LABEL[k], value: v }));
  const statuses = Object.entries(d.teamsByStatus).map(([k, v]) => ({ name: k, value: v }));
  const approved = teams.filter((t) => t.status === 'approved');
  const healthBuckets = ['healthy', 'at_risk', 'critical'].map((k) => ({ name: label(k), value: approved.filter((t) => t.health.label === k).length }));
  const avg = (k) => (approved.length ? Math.round(approved.reduce((a, t) => a + t.health.factors[k], 0) / approved.length) : 0);
  const radar = [{ k: 'Cadence', v: avg('cadence') }, { k: 'Task flow', v: avg('taskFlow') }, { k: 'On-time', v: avg('overdue') }, { k: 'Delivery', v: avg('delivery') }];
  return (
    <div className="container">
      <div className="page-head">
        <div><h1><GraphIcon size={24} /> Program analytics</h1><div className="sub">Live health of every team, mentor load and delivery across the program.</div></div>
        <div className="row wrap">
          <button className="btn btn-sm" onClick={() => download('/analytics/export/results.csv', 'results.csv')}><DownloadIcon /> Results</button>
          <button className="btn btn-sm" onClick={() => download('/analytics/export/users.csv', 'users.csv')}><DownloadIcon /> Users</button>
          <button className="btn btn-sm" onClick={() => download('/analytics/export/attendance.csv', 'attendance.csv')}><DownloadIcon /> Attendance</button>
        </div>
      </div>
      <div className="grid grid-2 mb-3">
        <Box title="Daily work updates (14 days)"><UpdatesChart data={d.updatesPerDay} height={220} /></Box>
        <Box title="Average team health factors">
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radar}><PolarGrid stroke="var(--border)" /><PolarAngleAxis dataKey="k" stroke="var(--fg-muted)" fontSize={12} /><Radar dataKey="v" stroke="var(--accent)" fill="var(--cyan)" fillOpacity={0.35} /><Tooltip {...tip} /></RadarChart>
          </ResponsiveContainer>
        </Box>
      </div>
      <div className="grid grid-3 mb-3">
        <Box title="Users by role">
          <ResponsiveContainer width="100%" height={200}><PieChart><Pie data={roles} dataKey="value" nameKey="name" outerRadius={70} innerRadius={40}>{roles.map((_, i) => <Cell key={i} fill={DOMAIN_COLORS[i]} />)}</Pie><Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} /></PieChart></ResponsiveContainer>
        </Box>
        <Box title="Teams by status">
          <ResponsiveContainer width="100%" height={200}><BarChart data={statuses}><XAxis dataKey="name" stroke="var(--fg-subtle)" fontSize={11} /><YAxis allowDecimals={false} stroke="var(--fg-subtle)" fontSize={11} /><Tooltip {...tip} /><Bar dataKey="value" stroke="var(--border)" strokeWidth={2}>{statuses.map((s, i) => <Cell key={i} fill={{ approved: 'var(--success-emph)', pending: 'var(--cyan)', rejected: 'var(--danger-emph)', completed: 'var(--accent)' }[s.name]} />)}</Bar></BarChart></ResponsiveContainer>
        </Box>
        <Box title="Health of approved teams">
          <ResponsiveContainer width="100%" height={200}><PieChart><Pie data={healthBuckets} dataKey="value" nameKey="name" outerRadius={70} innerRadius={40}>{['var(--success-emph)', 'var(--cyan)', 'var(--danger-emph)'].map((c) => <Cell key={c} fill={c} />)}</Pie><Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} /></PieChart></ResponsiveContainer>
        </Box>
      </div>
      <div className="grid grid-2 mb-3">
        <Box title="Mentor load" action={<Link to="/teams?guide=none" className="small">{d.unassigned} unassigned teams</Link>}>
          <ResponsiveContainer width="100%" height={Math.max(160, guides.length * 36)}>
            <BarChart data={guides.map((g) => ({ name: g.name, teams: g.teamCount, capacity: g.maxTeams }))} layout="vertical" margin={{ left: 20 }}>
              <XAxis type="number" allowDecimals={false} stroke="var(--fg-subtle)" fontSize={11} /><YAxis type="category" dataKey="name" width={130} stroke="var(--fg-subtle)" fontSize={11} /><Tooltip {...tip} />
              <Bar dataKey="capacity" fill="var(--bg-muted)" stroke="var(--border)" strokeWidth={2} /><Bar dataKey="teams" fill="var(--accent)" stroke="var(--border)" strokeWidth={2} />
            </BarChart>
          </ResponsiveContainer>
        </Box>
        <Box title="Teams by domain">
          <ResponsiveContainer width="100%" height={Math.max(160, d.domains.length * 32)}>
            <BarChart data={d.domains} layout="vertical" margin={{ left: 20 }}><XAxis type="number" allowDecimals={false} stroke="var(--fg-subtle)" fontSize={11} /><YAxis type="category" dataKey="domain" width={130} stroke="var(--fg-subtle)" fontSize={11} /><Tooltip {...tip} /><Bar dataKey="teams" stroke="var(--border)" strokeWidth={2}>{d.domains.map((_, i) => <Cell key={i} fill={DOMAIN_COLORS[i % DOMAIN_COLORS.length]} />)}</Bar></BarChart>
          </ResponsiveContainer>
        </Box>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Team</th><th>Status</th><th>Health</th><th>Cadence</th><th>Task flow</th><th>On-time</th><th>Delivery</th><th>Tasks</th><th>Guide</th></tr></thead>
          <tbody>
            {[...teams].sort((a, b) => a.health.score - b.health.score).map((t) => (
              <tr key={t._id}>
                <td><Link to={`/teams/${t.slug}`} className="bold">{t.name}</Link><div className="small muted">{t.batch?.code}</div></td>
                <td><StatusLabel map={TEAM_STATUS} value={t.status} /></td>
                <td><div className="row"><HealthRing health={t.health} size={32} /><HealthLabel health={t.health} /></div></td>
                {['cadence', 'taskFlow', 'overdue', 'delivery'].map((k) => <td key={k} className="mono" style={{ color: t.health.factors[k] >= 70 ? 'var(--success)' : t.health.factors[k] >= 40 ? 'var(--attention)' : 'var(--danger)' }}>{t.health.factors[k]}%</td>)}
                <td className="small">{t.health.tasks.done}/{t.health.tasks.total}{t.health.tasks.overdue > 0 && <span className="prio-urgent"> · {t.health.tasks.overdue} late</span>}</td>
                <td className="small">{t.guide?.name || <span className="prio-high">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

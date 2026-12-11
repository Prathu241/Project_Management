import { Link, useParams } from 'react-router-dom';
import { PeopleIcon, MailIcon, MarkGithubIcon, LinkIcon, OrganizationIcon, FlameIcon, CheckCircleIcon, IssueOpenedIcon, PulseIcon, CalendarIcon, HeartIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { Spinner, ErrorBox, Avatar, RoleLabel, StatusLabel } from '../components/ui';
import Heatmap from '../components/Heatmap';
import { ActivityFeed } from '../components/Feed';
import { useState } from 'react';
import { TEAM_STATUS, fmtDate } from '../lib/utils';
import { XpCard, KudosWall, KudosModal } from '../components/Gamify';

export default function Profile() {
  const { handle } = useParams();
  const { user: me, config } = useAuth();
  const [kudos, setKudos] = useState(false);
  const { data, loading, error } = useFetch(`/users/profile/${handle}`);
  if (loading) return <Spinner />;
  if (error) return <div className="container"><ErrorBox error={error} /></div>;
  const { user: u, heatmap, streak, stats, recent, mentoring } = data;
  const student = ['member', 'team_lead'].includes(u.role);
  return (
    <div className="container">
      <div className="layout-side" style={{ gridTemplateColumns: '296px minmax(0,1fr)' }}>
        <div>
          <Avatar user={u} size={260} />
          <h1 className="mt-3" style={{ marginBottom: 0 }}>{u.name}</h1>
          <div className="muted" style={{ fontSize: 20, fontWeight: 300 }}>{u.username}</div>
          <div className="mt-2"><RoleLabel role={u.role} /></div>
          {u.bio && <p className="mt-2">{u.bio}</p>}
          {me._id === u._id ? <Link to="/settings" className="btn btn-block mt-2">Edit profile</Link> : <button className="btn btn-primary btn-block mt-2" onClick={() => setKudos(true)}><HeartIcon /> Give kudos</button>}
          <div className="col small mt-3" style={{ gap: 6 }}>
            {u.department && <span className="row"><OrganizationIcon /> {u.department}</span>}
            {u.team && <span className="row"><PeopleIcon /> <Link to={`/teams/${u.team.slug}`}>{u.team.name}</Link> <StatusLabel map={TEAM_STATUS} value={u.team.status} /></span>}
            {u.batch && <span className="row"><CalendarIcon /> {u.batch.name}</span>}
            {u.email && <span className="row"><MailIcon /> {u.email}</span>}
            {u.github && <a className="row" href={u.github.startsWith('http') ? u.github : `https://github.com/${u.github}`} target="_blank" rel="noreferrer"><MarkGithubIcon /> {u.github.replace(/^https?:\/\/(www\.)?github\.com\//, '')}</a>}
            {u.linkedin && <a className="row" href={u.linkedin} target="_blank" rel="noreferrer"><LinkIcon /> LinkedIn</a>}
            <span className="muted">Joined {fmtDate(u.createdAt)}</span>
          </div>
          {u.skills?.length > 0 && <><hr /><h4>Skills</h4><div className="row wrap">{u.skills.map((s) => <span key={s} className="topic">{s}</span>)}</div></>}
        </div>
        <div className="col gap-3">
          {student && (
            <div className="grid grid-4">
              <div className="stat"><div className="k"><FlameIcon /> Current streak</div><div className="v" >{streak.current}</div></div>
              <div className="stat"><div className="k"><FlameIcon /> Longest streak</div><div className="v">{streak.longest}</div></div>
              <div className="stat"><div className="k"><PulseIcon /> Updates</div><div className="v">{stats.updatesTotal}</div></div>
              <div className="stat"><div className="k"><CheckCircleIcon /> Tasks done</div><div className="v">{stats.tasksDone}</div><div className="d"><IssueOpenedIcon size={12} /> {stats.tasksOpen} open</div></div>
            </div>
          )}
          {u.role === 'guide' && (
            <div className="box"><div className="box-header"><h4>Mentoring {mentoring.length} team(s)</h4></div>
              {mentoring.map((t) => <Link key={t._id} to={`/teams/${t.slug}`} className="box-row" style={{ color: 'var(--fg)' }}><PeopleIcon /><b className="grow">{t.name}</b><span className="small muted">{t.project?.title}</span><StatusLabel map={TEAM_STATUS} value={t.status} /></Link>)}
            </div>
          )}
          {student && config.gamificationEnabled !== false && <XpCard userId={u._id} />}
          {student && <div className="box"><div className="box-header"><h4>Contribution activity</h4></div><div className="box-body"><Heatmap data={heatmap} /></div></div>}
          <KudosWall key={kudos ? 1 : 0} params={{ user: u._id }} title={`Kudos received`} limit={6} />
          <div className="box"><div className="box-header"><h4>Recent activity</h4></div><div className="box-body"><ActivityFeed items={recent} /></div></div>
        </div>
      </div>
      {kudos && <KudosModal to={u} onClose={() => setKudos(false)} />}
    </div>
  );
}

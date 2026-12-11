import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  BookIcon, ProjectIcon, PulseIcon, StackIcon, CalendarIcon, PeopleIcon, CommentDiscussionIcon, HistoryIcon, GearIcon, FlameIcon,
  LinkExternalIcon, MarkGithubIcon, LightBulbIcon, PersonIcon, CopyIcon, SyncIcon, LockIcon, UnlockIcon, PlusIcon, TrashIcon,
} from '@primer/octicons-react';
import { api, errMsg } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useAuth } from '../../lib/auth';
import { useToast } from '../../lib/toast';
import { getSocket } from '../../lib/socket';
import { Spinner, ErrorBox, Markdown, MarkdownEditor, Avatar, StatusLabel, HealthRing, HealthLabel, RoleLabel, Field, ChipInput, Label, Blank, Confirm } from '../../components/ui';
import { AssignGuideModal, StatusModal } from '../../components/TeamAdmin';
import Board from './Board';
import UpdatesFeed from '../../components/UpdatesFeed';
import MeetingsList from '../../components/MeetingsList';
import SubmissionsTable from '../../components/SubmissionsTable';
import Comments from '../../components/Comments';
import { ActivityFeed } from '../../components/Feed';
import Heatmap from '../../components/Heatmap';
import Burndown from '../../components/Burndown';
import { KudosWall } from '../../components/Gamify';
import { PeerSummary } from '../../components/PeerReview';
import Chat from './Chat';
import { TEAM_STATUS, DOMAIN_COLORS, fmtDate, isAdmin } from '../../lib/utils';

function Overview({ team }) {
  const { data: heat } = useFetch('/updates/heatmap', { params: { team: team._id }, initial: {} });
  const h = team.health;
  return (
    <div className="layout-side">
      <div className="col gap-3">
        {team.statusNote && team.status !== 'approved' && <div className={`flash ${team.status === 'rejected' ? 'error' : 'info'}`}>{team.statusNote}</div>}
        <div className="box">
          <div className="box-header"><h4 className="row"><BookIcon /> README</h4></div>
          <div className="box-body">{team.project?.readme ? <Markdown>{team.project.readme}</Markdown> : <Blank>No README yet. {['lead', 'admin'].includes(team.myRole) && <Link to={`/teams/${team.slug}/settings`}>Add one</Link>}</Blank>}</div>
        </div>
        <div className="box"><div className="box-header"><h4>Team contributions</h4></div><div className="box-body"><Heatmap data={heat} /></div></div>
        <div className="box"><div className="box-header"><h4 className="row"><FlameIcon size={15} /> Burndown (30 days)</h4></div><div className="box-body"><Burndown teamId={team._id} /></div></div>
        <KudosWall params={{ team: team._id }} title="Team kudos" limit={6} />
      </div>
      <div className="col gap-3">
        <div>
          <h3>About</h3>
          <p className="muted">{team.project?.abstract || 'No abstract.'}</p>
          {team.project?.demoUrl && <a href={team.project.demoUrl} target="_blank" rel="noreferrer" className="row bold mb-2"><LinkExternalIcon /> {team.project.demoUrl.replace(/^https?:\/\//, '')}</a>}
          {team.project?.repoUrl && <a href={team.project.repoUrl} target="_blank" rel="noreferrer" className="row mb-2"><MarkGithubIcon /> Repository</a>}
          <div className="row wrap mt-2">{team.project?.techStack?.map((t) => <span key={t} className="topic">{t}</span>)}</div>
        </div>
        <hr style={{ margin: 0 }} />
        {team.problemStatement && (
          <div>
            <h4 className="row"><LightBulbIcon /> Problem statement</h4>
            <Link to={`/problems?open=${team.problemStatement._id}`} className="bold">{team.problemStatement.code}</Link> <span>{team.problemStatement.title}</span>
            <div className="row mt-1"><Label color="blue">{team.problemStatement.domain}</Label><Label>{team.problemStatement.difficulty}</Label></div>
          </div>
        )}
        <hr style={{ margin: 0 }} />
        <div>
          <h4 className="row">Team health <HealthLabel health={h} /></h4>
          <div className="row gap-3"><HealthRing health={h} size={64} />
            <div className="grow col small" style={{ gap: 4 }}>
              {Object.entries(h.factors).map(([k, v]) => (
                <div key={k}><div className="row between"><span className="muted">{{ cadence: 'Update cadence', taskFlow: 'Task completion', overdue: 'On-time tasks', delivery: 'Milestone delivery' }[k]}</span><span>{v}%</span></div>
                  <div className="progress" style={{ height: 6 }}><span style={{ width: `${v}%`, background: v >= 70 ? 'var(--success)' : v >= 40 ? 'var(--attention)' : 'var(--danger)' }} /></div></div>
              ))}
            </div>
          </div>
        </div>
        <hr style={{ margin: 0 }} />
        <div>
          <h4>Tasks</h4>
          <div className="progress mb-2">
            {[['done', 'var(--done)'], ['review', 'var(--accent)'], ['in_progress', 'var(--attention)'], ['todo', 'var(--success)'], ['backlog', 'var(--fg-subtle)']].map(([k, c]) => <span key={k} title={k} style={{ width: `${h.tasks.total ? ((h.tasks.byStatus[k] || 0) / h.tasks.total) * 100 : 0}%`, background: c }} />)}
          </div>
          <div className="row wrap small">{[['done', 'var(--done)'], ['in_progress', 'var(--attention)'], ['todo', 'var(--success)']].map(([k, c]) => <span key={k} className="row" style={{ gap: 4 }}><span className="dot" style={{ background: c }} /><b>{k.replace('_', ' ')}</b> <span className="muted">{h.tasks.byStatus[k] || 0}</span></span>)}{h.tasks.overdue > 0 && <span className="prio-urgent">{h.tasks.overdue} overdue</span>}</div>
        </div>
        <hr style={{ margin: 0 }} />
        <div>
          <h4>People <span className="Counter">{team.members.length + (team.guide ? 1 : 0)}</span></h4>
          {team.guide && <Link to={`/u/${team.guide.username}`} className="row mb-2" style={{ color: 'var(--fg)' }}><Avatar user={team.guide} size={28} /><span className="grow">{team.guide.name}</span><RoleLabel role="guide" /></Link>}
          {team.members.map((m, i) => <Link key={m._id} to={`/u/${m.username}`} className="row mb-2" style={{ color: 'var(--fg)' }}><Avatar user={m} size={28} /><span className="grow">{m.name}</span>{m._id === team.lead._id && <Label color="blue">lead</Label>}<span className="lang-dot" style={{ background: DOMAIN_COLORS[i] }} /></Link>)}
        </div>
      </div>
    </div>
  );
}

function Members({ team, reload }) {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [code, setCode] = useState(team.inviteCode);
  const [confirm, setConfirm] = useState(null);
  const [addId, setAddId] = useState('');
  const { data: free } = useFetch(isAdmin(user) ? '/users' : null, { params: { noTeam: true, limit: 200 }, initial: { items: [] } });
  const canManage = ['lead', 'admin'].includes(team.myRole);
  const regen = async () => { const { data } = await api.post(`/teams/${team._id}/invite-code`); setCode(data.inviteCode); toast('New invite code generated'); };
  const remove = async (m) => { await api.delete(`/teams/${team._id}/members/${m._id}`); toast(`${m.name} removed`); reload(); };
  const leave = async () => { await api.delete(`/teams/${team._id}/members/${user._id}`); await refresh(); nav('/'); };
  const makeLead = async (m) => { await api.post(`/teams/${team._id}/transfer-lead`, { userId: m._id }); toast(`${m.name} is now the lead`); await refresh(); reload(); };
  const add = async () => { try { await api.post(`/teams/${team._id}/members`, { userId: addId }); setAddId(''); reload(); } catch (e) { toast(errMsg(e), 'error'); } };
  const toggleLock = async () => { await api.patch(`/teams/${team._id}`, { locked: !team.locked }); reload(); };

  return (
    <div className="container-md" style={{ margin: 0 }}>
      {canManage && (
        <div className="box mb-3">
          <div className="box-header"><h4>Invite members</h4><button className="btn btn-sm" onClick={toggleLock}>{team.locked ? <><UnlockIcon /> Unlock team</> : <><LockIcon /> Lock team</>}</button></div>
          <div className="box-body">
            {team.locked ? <div className="muted">Team is locked — nobody can join with the invite code.</div> : (
              <div className="row wrap">
                <span className="muted">Share this invite code:</span>
                <code style={{ fontSize: 20, letterSpacing: 4, padding: '4px 12px', border: '1px dashed var(--border)', borderRadius: 6 }}>{code}</code>
                <button className="btn btn-sm" onClick={() => { navigator.clipboard?.writeText(code); toast('Copied'); }}><CopyIcon /> Copy</button>
                <button className="btn btn-sm" onClick={regen}><SyncIcon /> Regenerate</button>
                <span className="small muted">Max {team.batch?.maxTeamSize} members · min {team.batch?.minTeamSize}</span>
              </div>
            )}
            {isAdmin(user) && (
              <div className="row mt-3"><select value={addId} onChange={(e) => setAddId(e.target.value)}><option value="">Add a student without a team…</option>{free.items.filter((u) => ['member', 'team_lead'].includes(u.role)).map((u) => <option key={u._id} value={u._id}>{u.name} (@{u.username})</option>)}</select><button className="btn" disabled={!addId} onClick={add}><PlusIcon /> Add</button></div>
            )}
          </div>
        </div>
      )}
      <div className="box">
        <div className="box-header"><h4>Members <span className="Counter">{team.members.length}</span></h4></div>
        {team.members.map((m) => (
          <div key={m._id} className="box-row">
            <Avatar user={m} size={36} />
            <div className="grow"><Link to={`/u/${m.username}`} className="bold">{m.name}</Link> <span className="muted">@{m.username}</span><div className="small muted">{m.rollNo} {m.email}</div></div>
            {m._id === team.lead._id ? <Label color="blue">Team lead</Label> : <Label>Member</Label>}
            {canManage && m._id !== team.lead._id && <>
              <button className="btn btn-sm" onClick={() => setConfirm({ title: 'Transfer leadership', message: `Make ${m.name} the team lead? You will become a member.`, onConfirm: () => makeLead(m) })}>Make lead</button>
              <button className="btn btn-sm btn-danger" onClick={() => setConfirm({ title: 'Remove member', danger: true, message: `Remove ${m.name} from ${team.name}?`, onConfirm: () => remove(m) })}><TrashIcon /></button>
            </>}
          </div>
        ))}
      </div>
      {team.myRole === 'member' && <button className="btn btn-danger mt-3" onClick={() => setConfirm({ title: 'Leave team', danger: true, message: `Leave ${team.name}? Your tasks will be unassigned.`, onConfirm: leave })}>Leave team</button>}
      {confirm && <Confirm {...confirm} confirmText={confirm.title} onClose={() => setConfirm(null)} />}
    </div>
  );
}

function Settings({ team, reload }) {
  const toast = useToast();
  const nav = useNavigate();
  const { user } = useAuth();
  const { data: problems } = useFetch('/problems', { initial: [] });
  const [f, setF] = useState({ name: team.name, problemStatement: team.problemStatement?._id || '', project: { ...team.project, techStack: team.project?.techStack || [] } });
  const [confirm, setConfirm] = useState(false);
  const setP = (k, v) => setF({ ...f, project: { ...f.project, [k]: v } });
  const save = async () => {
    try { await api.patch(`/teams/${team._id}`, f); toast('Team saved'); reload(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const del = async () => { await api.delete(`/teams/${team._id}`); toast('Team deleted'); nav('/teams'); };
  const psLocked = team.status !== 'pending' && !isAdmin(user);
  return (
    <div className="container-md" style={{ margin: 0 }}>
      <h2>General</h2>
      <Field label="Team name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Problem statement" hint={psLocked ? 'Locked after approval. Contact an admin to change it.' : 'Only statements with free slots can be selected.'}>
        <select disabled={psLocked} value={f.problemStatement} onChange={(e) => setF({ ...f, problemStatement: e.target.value })}><option value="">None</option>{problems.map((p) => <option key={p._id} value={p._id} disabled={p._id !== f.problemStatement && p.teamsTaken >= p.maxTeams}>{p.code} · {p.title} ({p.teamsTaken}/{p.maxTeams})</option>)}</select>
      </Field>
      <h2 className="mt-4">Project</h2>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <Field label="Project title"><input value={f.project.title || ''} onChange={(e) => setP('title', e.target.value)} /></Field>
        <Field label="Live demo URL"><input value={f.project.demoUrl || ''} onChange={(e) => setP('demoUrl', e.target.value)} /></Field>
      </div>
      <Field label="Repository URL"><input value={f.project.repoUrl || ''} onChange={(e) => setP('repoUrl', e.target.value)} /></Field>
      <Field label="Abstract"><textarea value={f.project.abstract || ''} onChange={(e) => setP('abstract', e.target.value)} /></Field>
      <Field label="Tech stack"><ChipInput value={f.project.techStack} onChange={(v) => setP('techStack', v)} /></Field>
      <Field label="README"><MarkdownEditor rows={14} value={f.project.readme || ''} onChange={(v) => setP('readme', v)} /></Field>
      <button className="btn btn-primary" onClick={save}>Save changes</button>
      {isAdmin(user) && (
        <div className="box mt-4" style={{ borderColor: 'var(--danger-emph)' }}>
          <div className="box-header" style={{ background: 'transparent' }}><h4 style={{ color: 'var(--danger)' }}>Danger zone</h4></div>
          <div className="box-row"><div className="grow"><b>Delete this team</b><div className="small muted">Deletes tasks, updates, submissions and meetings. Members are released.</div></div><button className="btn btn-danger" onClick={() => setConfirm(true)}>Delete team</button></div>
        </div>
      )}
      {confirm && <Confirm title="Delete team" danger message={`Permanently delete ${team.name} and all its data?`} confirmText="Delete" onConfirm={del} onClose={() => setConfirm(false)} />}
    </div>
  );
}

export default function TeamPage() {
  const { slug, tab = 'overview' } = useParams();
  const [sp] = useSearchParams();
  const { user } = useAuth();
  const { data: team, loading, error, reload } = useFetch(`/teams/${slug}`);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    if (!team?._id) return undefined;
    const s = getSocket();
    s?.emit('team:join', team._id);
    return () => s?.emit('team:leave', team._id);
  }, [team?._id]);

  if (loading) return <Spinner />;
  if (error) return <div className="container"><ErrorBox error={error} /></div>;

  const tabs = [
    { key: 'overview', label: 'Overview', icon: BookIcon },
    { key: 'board', label: 'Board', icon: ProjectIcon, count: team.health.tasks.total - team.health.tasks.done },
    { key: 'updates', label: 'Work updates', icon: PulseIcon },
    { key: 'submissions', label: 'Submissions', icon: StackIcon, count: team.counts.submissions },
    { key: 'meetings', label: 'Meetings', icon: CalendarIcon, count: team.counts.upcomingMeetings },
    { key: 'members', label: 'Members', icon: PeopleIcon, count: team.members.length },
    { key: 'chat', label: 'Chat', icon: CommentDiscussionIcon },
    { key: 'discussion', label: 'Discussion', icon: CommentDiscussionIcon },
    { key: 'activity', label: 'Activity', icon: HistoryIcon },
    ...(['lead', 'admin'].includes(team.myRole) ? [{ key: 'settings', label: 'Settings', icon: GearIcon }] : []),
  ];
  const base = `/teams/${team.slug}`;

  return (
    <div className="container">
      <div className="row between wrap mb-3">
        <h2 className="row" style={{ fontWeight: 400, margin: 0 }}>
          <PeopleIcon size={20} />
          <span className="muted">{team.batch?.code}</span><span className="muted">/</span>
          <Link to={base} className="bold" style={{ color: 'var(--accent)' }}>{team.name}</Link>
          <StatusLabel map={TEAM_STATUS} value={team.status} />
        </h2>
        <div className="row wrap">
          {['approved', 'completed'].includes(team.status) && <Link className="btn btn-sm" to={`/certificate/${team.slug}`}>Certificate</Link>}
          {team.guide ? <span className="row small muted"><PersonIcon /> Guide <Link to={`/u/${team.guide.username}`}>{team.guide.name}</Link></span> : <span className="Label yellow">No guide yet</span>}
          {isAdmin(user) && <>
            {team.status !== 'approved' && <button className="btn btn-sm btn-primary" onClick={() => setModal({ k: 'status', status: 'approved' })}>Approve</button>}
            {team.status === 'pending' && <button className="btn btn-sm btn-danger" onClick={() => setModal({ k: 'status', status: 'rejected' })}>Reject</button>}
            {team.status === 'approved' && <button className="btn btn-sm" onClick={() => setModal({ k: 'status', status: 'completed' })}>Mark completed</button>}
            <button className="btn btn-sm" onClick={() => setModal({ k: 'guide' })}>{team.guide ? 'Change guide' : 'Assign guide'}</button>
          </>}
        </div>
      </div>
      <div className="small muted mb-3">{team.project?.title && <b style={{ color: 'var(--fg)' }}>{team.project.title}</b>} · created {fmtDate(team.createdAt)} · lead <Link to={`/u/${team.lead.username}`}>{team.lead.name}</Link></div>
      <nav className="tabs">
        {tabs.map((t) => (
          <NavLink key={t.key} to={t.key === 'overview' ? base : `${base}/${t.key}`} end className={() => `tab ${tab === t.key ? 'active' : ''}`}>
            <t.icon /> {t.label} {t.count > 0 && <span className="Counter">{t.count}</span>}
          </NavLink>
        ))}
      </nav>
      {tab === 'overview' && <Overview team={team} />}
      {tab === 'board' && <Board team={team} />}
      {tab === 'updates' && <TeamUpdates team={team} />}
      {tab === 'submissions' && <TeamSubmissions team={team} />}
      {tab === 'meetings' && <MeetingsList teamId={team._id} autoNew={!!sp.get('new')} />}
      {tab === 'members' && <Members team={team} reload={reload} />}
      {tab === 'chat' && <Chat team={team} />}
      {tab === 'discussion' && <div className="container-md" style={{ margin: 0 }}><Comments entityType="team" entityId={team._id} title="Team discussion" /></div>}
      {tab === 'activity' && <TeamActivity team={team} />}
      {tab === 'settings' && <Settings team={team} reload={reload} />}
      {modal?.k === 'guide' && <AssignGuideModal team={team} onClose={() => setModal(null)} onDone={reload} />}
      {modal?.k === 'status' && <StatusModal team={team} status={modal.status} onClose={() => setModal(null)} onDone={reload} />}
    </div>
  );
}

function TeamUpdates({ team }) {
  const [member, setMember] = useState('');
  return (
    <div className="container-md" style={{ margin: 0 }}>
      <div className="subnav">
        <select style={{ width: 'auto' }} value={member} onChange={(e) => setMember(e.target.value)}><option value="">All members</option>{team.members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}</select>
        {team.myRole !== 'guide' && team.myRole !== 'admin' && <Link to="/updates?new=1" className="btn btn-primary btn-sm"><PlusIcon /> Post update</Link>}
      </div>
      <UpdatesFeed key={member} params={{ team: team._id, user: member || undefined }} showTeam={false} />
    </div>
  );
}

function TeamSubmissions({ team }) {
  const { data, loading } = useFetch('/submissions', { params: { team: team._id }, initial: [] });
  return (
    <div>
      <div className="subnav"><span className="muted">Submit milestones from the <Link to="/milestones">Milestones</Link> page (team lead only).</span></div>
      {loading ? <Spinner /> : <SubmissionsTable items={data} showTeam={false} />}
      {['guide', 'admin'].includes(team.myRole) && <PeerSummary teamId={team._id} />}
    </div>
  );
}

function TeamActivity({ team }) {
  const { data, loading, setData } = useFetch(`/teams/${team._id}/activity`, { params: { limit: 100 }, initial: [] });
  useEffect(() => {
    const s = getSocket();
    const on = (a) => setData((l) => [a, ...(l || [])]);
    s?.on('activity', on);
    return () => s?.off('activity', on);
  }, [setData]);
  return <div className="container-md box box-body" style={{ margin: 0 }}>{loading ? <Spinner /> : <ActivityFeed items={data} />}<div className="small subtle mt-2">● Live — new activity appears instantly</div></div>;
}

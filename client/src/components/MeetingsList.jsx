import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarIcon, DeviceCameraVideoIcon, LocationIcon, ChecklistIcon, PlusIcon, XCircleIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Modal, Field, Spinner, Blank, Label, Avatar, Markdown, MarkdownEditor, ChipInput } from './ui';
import { fmtDateTime, toInputDateTime, isAdmin, timeAgo } from '../lib/utils';

export function MeetingForm({ teams, defaultTeam, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({ team: defaultTeam || teams?.[0]?._id || '', title: '', agenda: '', scheduledAt: toInputDateTime(new Date(Date.now() + 86400000)), durationMins: 30, mode: 'online', location: '' });
  const save = async () => {
    try {
      const { data } = await api.post('/meetings', { ...f, scheduledAt: new Date(f.scheduledAt) });
      toast('Meeting scheduled — team notified');
      onSaved(data);
      onClose();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <Modal title="Schedule a meeting" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!f.title || !f.team} onClick={save}>Schedule</button></>}>
      {!defaultTeam && <Field label="Team"><select value={f.team} onChange={(e) => setF({ ...f, team: e.target.value })}>{teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</select></Field>}
      <Field label="Title"><input autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Weekly sync" /></Field>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <Field label="When"><input type="datetime-local" value={f.scheduledAt} onChange={(e) => setF({ ...f, scheduledAt: e.target.value })} /></Field>
        <Field label="Duration (min)"><input type="number" min="5" step="5" value={f.durationMins} onChange={(e) => setF({ ...f, durationMins: Number(e.target.value) })} /></Field>
      </div>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <Field label="Mode"><select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}><option value="online">Online</option><option value="offline">In person</option></select></Field>
        <Field label={f.mode === 'online' ? 'Meeting link' : 'Room / location'}><input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
      </div>
      <Field label="Agenda"><textarea value={f.agenda} onChange={(e) => setF({ ...f, agenda: e.target.value })} /></Field>
    </Modal>
  );
}

function MinutesModal({ meeting, canAttend, onClose, onSaved }) {
  const toast = useToast();
  const members = meeting.team.members || [];
  const { data: team } = useFetch(`/teams/${meeting.team._id}`);
  const people = team?.members || [];
  const existing = Object.fromEntries((meeting.attendance || []).map((a) => [a.user?._id || a.user, a.status]));
  const [att, setAtt] = useState(existing);
  const [f, setF] = useState({ minutes: meeting.minutes || '', actionItems: meeting.actionItems || [] });
  const save = async () => {
    try {
      const body = { ...f, status: 'completed' };
      if (canAttend) body.attendance = people.map((p) => ({ user: p._id, status: att[p._id] || 'present' }));
      const { data } = await api.patch(`/meetings/${meeting._id}`, body);
      toast('Meeting completed');
      onSaved(data);
      onClose();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <Modal size="lg" title={`Minutes · ${meeting.title}`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save & mark completed</button></>}>
      {canAttend && (
        <Field label={`Attendance (${members.length})`}>
          <div className="box">
            {!team ? <Spinner /> : people.map((p) => (
              <div key={p._id} className="box-row">
                <Avatar user={p} size={24} /><span className="grow">{p.name}</span>
                <div className="btn-group">{['present', 'late', 'absent', 'excused'].map((s) => <button key={s} type="button" className={`btn btn-xs ${(att[p._id] || 'present') === s ? 'selected' : ''}`} onClick={() => setAtt({ ...att, [p._id]: s })}>{s}</button>)}</div>
              </div>
            ))}
          </div>
        </Field>
      )}
      <Field label="Minutes"><MarkdownEditor value={f.minutes} onChange={(v) => setF({ ...f, minutes: v })} placeholder="Discussion summary, decisions…" /></Field>
      <Field label="Action items"><ChipInput value={f.actionItems} onChange={(v) => setF({ ...f, actionItems: v })} placeholder="Add action item + Enter" /></Field>
    </Modal>
  );
}

export default function MeetingsList({ teamId, teams, autoNew }) {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('upcoming');
  const { data, loading, setData, reload } = useFetch('/meetings', { params: { team: teamId, upcoming: tab === 'upcoming' ? 'true' : undefined }, initial: [] });
  const [form, setForm] = useState(!!autoNew);
  const [minutes, setMinutes] = useState(null);
  const canSchedule = ['guide', 'team_lead', 'admin', 'super_admin'].includes(user.role);
  const canAttend = isAdmin(user) || user.role === 'guide';
  const list = tab === 'upcoming' ? data.filter((m) => m.status === 'scheduled') : data.filter((m) => m.status !== 'scheduled' || new Date(m.scheduledAt) < new Date());
  const cancel = async (m) => {
    if (!window.confirm('Cancel this meeting? The team will be notified.')) return;
    try { await api.patch(`/meetings/${m._id}`, { status: 'cancelled' }); reload(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <div>
      <div className="subnav">
        <div className="pill-tabs"><button className={tab === 'upcoming' ? 'on' : ''} onClick={() => setTab('upcoming')}>Upcoming</button><button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>History</button></div>
        <div className="grow" />
        {canSchedule && <button className="btn btn-primary btn-sm" onClick={() => setForm(true)}><PlusIcon /> Schedule meeting</button>}
      </div>
      {loading ? <Spinner /> : !list.length ? <div className="box"><Blank icon={CalendarIcon} title="No meetings">{tab === 'upcoming' ? 'Nothing scheduled.' : 'No past meetings.'}</Blank></div> : (
        <div className="box">
          {list.map((m) => {
            const present = m.attendance?.filter((a) => a.status === 'present' || a.status === 'late').length;
            return (
              <div key={m._id} className="box-row" style={{ alignItems: 'flex-start' }}>
                <div className="center" style={{ width: 52, flexShrink: 0, border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                  <div className="small" style={{ background: 'var(--accent-muted)', color: 'var(--accent)', fontWeight: 600 }}>{new Date(m.scheduledAt).toLocaleString(undefined, { month: 'short' })}</div>
                  <div style={{ fontSize: 20, fontWeight: 600 }}>{new Date(m.scheduledAt).getDate()}</div>
                </div>
                <div className="grow">
                  <div className="row wrap"><b>{m.title}</b>{!teamId && <Link to={`/teams/${m.team?.slug}/meetings`} className="Label blue">{m.team?.name}</Link>}<Label color={{ scheduled: 'blue', completed: 'green', cancelled: 'red' }[m.status]}>{m.status}</Label></div>
                  <div className="row wrap small muted mt-1">
                    <span>{fmtDateTime(m.scheduledAt)} · {m.durationMins} min</span>
                    <span className="row" style={{ gap: 4 }}>{m.mode === 'online' ? <DeviceCameraVideoIcon size={12} /> : <LocationIcon size={12} />}{m.mode === 'online' && m.location?.startsWith('http') ? <a href={m.location} target="_blank" rel="noreferrer">Join link</a> : m.location || m.mode}</span>
                    {m.status === 'scheduled' && <span>{timeAgo(m.scheduledAt)}</span>}
                    {m.status === 'completed' && m.attendance?.length > 0 && <span>· attendance {present}/{m.attendance.length}</span>}
                  </div>
                  {m.agenda && <div className="small mt-1">{m.agenda}</div>}
                  {m.minutes && <details className="mt-2"><summary className="small" style={{ cursor: 'pointer' }}>Minutes & action items</summary><div className="box box-body mt-1 small"><Markdown>{m.minutes}</Markdown>{m.actionItems?.length > 0 && <ul>{m.actionItems.map((a) => <li key={a}>{a}</li>)}</ul>}</div></details>}
                </div>
                {canSchedule && m.status === 'scheduled' && (
                  <div className="row">
                    <button className="btn btn-sm" onClick={() => setMinutes(m)}><ChecklistIcon /> Complete</button>
                    <button className="btn btn-sm btn-invisible" title="Cancel meeting" onClick={() => cancel(m)}><XCircleIcon /></button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {form && <MeetingForm teams={teams || []} defaultTeam={teamId} onClose={() => setForm(false)} onSaved={(m) => setData([m, ...data])} />}
      {minutes && <MinutesModal meeting={minutes} canAttend={canAttend} onClose={() => setMinutes(null)} onSaved={() => reload()} />}
    </div>
  );
}

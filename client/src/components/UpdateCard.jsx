import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClockIcon, AlertIcon, StarFillIcon, CheckCircleIcon, LinkIcon, CommentIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Avatar, Markdown, Label, Modal, Field, MarkdownEditor, ChipInput } from './ui';
import { MOODS, fmtDate, timeAgo } from '../lib/utils';

const EMOJIS = ['👍', '🎉', '🚀', '❤️', '👀', '🔥'];

export function Stars({ value }) {
  return <span className="row" style={{ gap: 1 }}>{[1, 2, 3, 4, 5].map((i) => <StarFillIcon key={i} size={12} fill={i <= value ? 'var(--accent)' : 'var(--bg-muted)'} />)}</span>;
}

export function ReviewModal({ update, onClose, onDone }) {
  const toast = useToast();
  const [f, setF] = useState({ feedback: update.review?.feedback || '', rating: update.review?.rating || 4, status: 'reviewed' });
  const save = async () => {
    try {
      const { data } = await api.post(`/updates/${update._id}/review`, f);
      toast(f.status === 'reviewed' ? 'Update reviewed' : 'Revision requested');
      onDone(data);
      onClose();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <Modal title={`Review: ${update.title}`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Submit review</button></>}>
      <div className="box box-body mb-3 small"><Markdown>{update.workDone}</Markdown></div>
      <Field label="Decision">
        <div className="btn-group">
          <button className={`btn ${f.status === 'reviewed' ? 'selected' : ''}`} onClick={() => setF({ ...f, status: 'reviewed' })}><CheckCircleIcon fill="var(--success)" /> Approve</button>
          <button className={`btn ${f.status === 'needs_revision' ? 'selected' : ''}`} onClick={() => setF({ ...f, status: 'needs_revision' })}><AlertIcon fill="var(--attention)" /> Needs revision</button>
        </div>
      </Field>
      <Field label="Rating">
        <div className="row">{[1, 2, 3, 4, 5].map((i) => <button key={i} className="btn btn-invisible btn-sm" onClick={() => setF({ ...f, rating: i })}><StarFillIcon size={20} fill={i <= f.rating ? 'var(--accent)' : 'var(--bg-muted)'} /></button>)}</div>
      </Field>
      <Field label="Feedback"><textarea value={f.feedback} onChange={(e) => setF({ ...f, feedback: e.target.value })} placeholder="What went well, what to improve…" /></Field>
    </Modal>
  );
}

export function UpdateForm({ initial, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = !!initial?._id;
  const [f, setF] = useState({
    title: initial?.title || '', workDone: initial?.workDone || '', blockers: initial?.blockers || '', nextPlan: initial?.nextPlan || '',
    hours: initial?.hours ?? 2, mood: initial?.mood || 'good', links: initial?.links || [], date: new Date().toISOString().slice(0, 10),
  });
  const save = async () => {
    try {
      const { data } = isEdit ? await api.patch(`/updates/${initial._id}`, f) : await api.post('/updates', f);
      toast(isEdit ? 'Update saved' : 'Update posted');
      onSaved(data);
      onClose();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <Modal size="lg" title={isEdit ? 'Edit work update' : 'Post a work update'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!f.title.trim() || !f.workDone.trim()} onClick={save}>{isEdit ? 'Save' : 'Post update'}</button></>}>
      <div className="grid grid-3" style={{ gap: 12 }}>
        <div style={{ gridColumn: 'span 2' }}><Field label="Headline *"><input autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Finished the login API and wrote tests" /></Field></div>
        {!isEdit && <Field label="Work date" hint="Up to 7 days back"><input type="date" value={f.date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>}
      </div>
      <Field label="What did you work on? *"><MarkdownEditor value={f.workDone} onChange={(v) => setF({ ...f, workDone: v })} placeholder={'- Implemented …\n- Fixed …'} /></Field>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <Field label="Blockers" hint="Your guide and lead get notified instantly."><textarea rows={3} style={{ minHeight: 70 }} value={f.blockers} onChange={(e) => setF({ ...f, blockers: e.target.value })} /></Field>
        <Field label="Plan for next"><textarea rows={3} style={{ minHeight: 70 }} value={f.nextPlan} onChange={(e) => setF({ ...f, nextPlan: e.target.value })} /></Field>
      </div>
      <div className="grid grid-3" style={{ gap: 12 }}>
        <Field label="Hours spent"><input type="number" min="0" max="24" step="0.5" value={f.hours} onChange={(e) => setF({ ...f, hours: Number(e.target.value) })} /></Field>
        <Field label="How did it go?"><div className="btn-group">{Object.entries(MOODS).map(([k, v]) => <button key={k} type="button" title={k} className={`btn ${f.mood === k ? 'selected' : ''}`} onClick={() => setF({ ...f, mood: k })}>{v}</button>)}</div></Field>
        <Field label="Links (PRs, docs)"><ChipInput value={f.links} onChange={(v) => setF({ ...f, links: v })} placeholder="Paste URL + Enter" /></Field>
      </div>
    </Modal>
  );
}

export default function UpdateCard({ u, onChange, showTeam = true, canReview }) {
  const { user } = useAuth();
  const [review, setReview] = useState(false);
  const [edit, setEdit] = useState(false);
  const react = async (emoji) => {
    const { data } = await api.post(`/updates/${u._id}/react`, { emoji });
    onChange?.({ ...u, reactions: data });
  };
  const grouped = EMOJIS.map((e) => ({ e, n: u.reactions?.filter((r) => r.emoji === e).length || 0, mine: u.reactions?.some((r) => r.emoji === e && (r.user === user._id || r.user?._id === user._id)) }));
  const mine = u.user?._id === user._id;
  return (
    <div className="comment">
      <Avatar user={u.user} size={36} />
      <div className="bubble">
        <div className="head">
          <span className="truncate"><Link to={`/u/${u.user?.username}`} style={{ color: 'var(--fg)', fontWeight: 600 }}>{u.user?.name}</Link> logged work for <b style={{ color: 'var(--fg)' }}>{fmtDate(u.date)}</b>{showTeam && u.team && <> in <Link to={`/teams/${u.team.slug}/updates`}>{u.team.name}</Link></>} · {timeAgo(u.createdAt)}</span>
          <span className="row">
            <span className="mood" title={u.mood}>{MOODS[u.mood]}</span>
            {u.status === 'reviewed' ? <Label color="green">reviewed</Label> : u.status === 'needs_revision' ? <Label color="yellow">needs revision</Label> : <Label>awaiting review</Label>}
          </span>
        </div>
        <div className="content">
          <Link to={`/updates/${u._id}`} style={{ color: 'var(--fg)' }}><h4 style={{ marginBottom: 6 }}>{u.title}</h4></Link>
          <Markdown>{u.workDone}</Markdown>
          {u.blockers && <div className="flash warn mt-2 small" style={{ marginBottom: 0 }}><AlertIcon /> <div><b>Blocker:</b> {u.blockers}</div></div>}
          {u.nextPlan && <div className="small mt-2"><b>Next:</b> <span className="muted">{u.nextPlan}</span></div>}
          {u.links?.length > 0 && <div className="row wrap small mt-2">{u.links.map((l) => <a key={l} href={l} target="_blank" rel="noreferrer" className="row" style={{ gap: 4 }}><LinkIcon size={12} />{l.replace(/^https?:\/\//, '').slice(0, 40)}</a>)}</div>}
          {u.review?.at && (
            <div className="box mt-2" style={{ background: 'var(--bg-subtle)' }}>
              <div className="box-body small">
                <div className="row"><CheckCircleIcon fill="var(--success)" /> <b>{u.review.by?.name}</b> reviewed {timeAgo(u.review.at)} {u.review.rating && <Stars value={u.review.rating} />}</div>
                {u.review.feedback && <div className="mt-1">{u.review.feedback}</div>}
              </div>
            </div>
          )}
          <div className="row between mt-2 wrap">
            <div className="reactions">
              {grouped.map((g) => <button key={g.e} className={`reaction ${g.mine ? 'mine' : ''}`} onClick={() => react(g.e)} style={{ opacity: g.n || g.mine ? 1 : 0.55 }}>{g.e}{g.n > 0 && ` ${g.n}`}</button>)}
            </div>
            <div className="row small muted">
              <span className="row" style={{ gap: 4 }}><ClockIcon size={12} />{u.hours}h</span>
              <Link to={`/updates/${u._id}`} className="row" style={{ gap: 4 }}><CommentIcon size={12} /> discuss</Link>
              {mine && u.status !== 'reviewed' && <button className="btn btn-xs" onClick={() => setEdit(true)}>Edit</button>}
              {canReview && <button className="btn btn-xs btn-blue" onClick={() => setReview(true)}>{u.status === 'submitted' ? 'Review' : 'Re-review'}</button>}
            </div>
          </div>
        </div>
      </div>
      {review && <ReviewModal update={u} onClose={() => setReview(false)} onDone={(d) => onChange?.(d)} />}
      {edit && <UpdateForm initial={u} onClose={() => setEdit(false)} onSaved={(d) => onChange?.(d)} />}
    </div>
  );
}

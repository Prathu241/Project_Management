import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon, FileIcon, LinkExternalIcon, CheckIcon, SyncIcon, EyeIcon, HistoryIcon, LockIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { useToast } from '../lib/toast';
import { Spinner, ErrorBox, Markdown, Avatar, StatusLabel, Label, Field, Modal } from '../components/ui';
import Comments from '../components/Comments';
import Similarity from '../components/Similarity';
import { SUB_STATUS, fmtDateTime, timeAgo, fileSize, label, DOMAIN_COLORS } from '../lib/utils';

function GradePanel({ sub, onDone }) {
  const toast = useToast();
  const rubric = sub.milestone.rubric;
  const prev = Object.fromEntries((sub.evaluation?.scores || []).map((s) => [s.criterion, s]));
  const [scores, setScores] = useState(Object.fromEntries(rubric.map((r) => [r.criterion, { score: prev[r.criterion]?.score ?? Math.round(r.maxScore * 0.7), comment: prev[r.criterion]?.comment || '' }])));
  const [feedback, setFeedback] = useState(sub.evaluation?.feedback || '');
  const total = Object.values(scores).reduce((a, b) => a + Number(b.score), 0);
  const max = rubric.reduce((a, r) => a + r.maxScore, 0);
  const save = async () => {
    try {
      await api.post(`/submissions/${sub._id}/grade`, { scores: rubric.map((r) => ({ criterion: r.criterion, ...scores[r.criterion] })), feedback });
      toast('Evaluation saved');
      onDone();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <div className="box">
      <div className="box-header"><h4>Evaluate with rubric</h4><b style={{ fontSize: 18 }}>{total}<span className="muted">/{max}</span></b></div>
      <div className="box-body">
        {rubric.map((r) => (
          <div key={r.criterion} className="mb-3">
            <div className="row between"><b>{r.criterion}</b><span className="mono">{scores[r.criterion].score}/{r.maxScore}</span></div>
            {r.description && <div className="small muted">{r.description}</div>}
            <div className="score-input mt-1">
              <input type="range" min="0" max={r.maxScore} step="0.5" value={scores[r.criterion].score} onChange={(e) => setScores({ ...scores, [r.criterion]: { ...scores[r.criterion], score: Number(e.target.value) } })} />
              <input type="number" min="0" max={r.maxScore} step="0.5" value={scores[r.criterion].score} onChange={(e) => setScores({ ...scores, [r.criterion]: { ...scores[r.criterion], score: Number(e.target.value) } })} />
            </div>
            <input className="mt-1" placeholder="Comment (optional)" value={scores[r.criterion].comment} onChange={(e) => setScores({ ...scores, [r.criterion]: { ...scores[r.criterion], comment: e.target.value } })} />
          </div>
        ))}
        <Field label="Overall feedback"><textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Field>
        <button className="btn btn-primary btn-block" onClick={save}><CheckIcon /> {sub.status === 'graded' ? 'Update evaluation' : 'Submit evaluation'}</button>
      </div>
    </div>
  );
}

export default function SubmissionDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { data: s, loading, error, reload } = useFetch(`/submissions/${id}`);
  const [redo, setRedo] = useState(false);
  const [note, setNote] = useState('');
  if (loading) return <Spinner />;
  if (error) return <div className="container"><ErrorBox error={error} /></div>;
  const staff = ['guide', 'admin'].includes(s.myRole);
  const setStatus = async (status, n = '') => {
    try { await api.post(`/submissions/${s._id}/status`, { status, note: n }); toast(`Marked ${label(status)}`); setRedo(false); reload(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const ev = s.evaluation?.gradedAt ? s.evaluation : null;

  return (
    <div className="container">
      <Link to={staff ? '/submissions' : '/milestones'} className="row small mb-3"><ArrowLeftIcon /> Back</Link>
      <div className="page-head">
        <div>
          <h1>{s.milestone.title} <span className="muted" style={{ fontWeight: 300 }}>v{s.version}</span></h1>
          <div className="row wrap sub"><StatusLabel map={SUB_STATUS} value={s.status} />{s.isLate && <Label color="red">late</Label>}<span><Link to={`/teams/${s.team.slug}`} className="bold">{s.team.name}</Link> · submitted by {s.submittedBy?.name} {timeAgo(s.updatedAt)} · due {fmtDateTime(s.milestone.dueDate)}</span></div>
        </div>
        {staff && s.status !== 'graded' && (
          <div className="row">
            {s.status === 'submitted' && <button className="btn" onClick={() => setStatus('under_review')}><EyeIcon /> Start review</button>}
            <button className="btn btn-danger" onClick={() => setRedo(true)}><SyncIcon /> Request redo</button>
          </div>
        )}
      </div>
      <div className="layout-side" style={{ gridTemplateColumns: staff ? 'minmax(0,1fr) 380px' : undefined }}>
        <div className="col gap-3">
          <div className="box"><div className="box-header"><h4>Submission</h4></div><div className="box-body">{s.content ? <Markdown>{s.content}</Markdown> : <span className="muted">No description.</span>}</div>
            {(s.links?.length > 0 || s.files?.length > 0) && (
              <div className="box-footer col" style={{ padding: 16 }}>
                {s.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="row"><LinkExternalIcon /> {l.label || l.url}</a>)}
                {s.files.map((f) => <a key={f.filename} href={f.url} target="_blank" rel="noreferrer" className="row"><FileIcon /> {f.originalName} <span className="small muted">{fileSize(f.size)}</span></a>)}
              </div>
            )}
          </div>
          {s.contributions?.length > 0 && (
            <div className="box"><div className="box-header"><h4>Contribution split</h4></div><div className="box-body">
              <div className="progress mb-2" style={{ height: 10 }}>{s.contributions.map((c, i) => <span key={c.user?._id} title={`${c.user?.name}: ${c.percent}%`} style={{ width: `${c.percent}%`, background: DOMAIN_COLORS[i] }} />)}</div>
              <div className="row wrap">{s.contributions.map((c, i) => <span key={c.user?._id} className="row small" style={{ gap: 4 }}><span className="dot" style={{ background: DOMAIN_COLORS[i] }} /><Avatar user={c.user} size={16} />{c.user?.name} <b>{c.percent}%</b></span>)}</div>
            </div></div>
          )}
          {s.reflection && <div className="box"><div className="box-header"><h4>Team reflection</h4></div><div className="box-body">{s.reflection}</div></div>}
          {ev ? (
            <div className="box" style={{ borderColor: 'var(--done)' }}>
              <div className="box-header"><h4>Evaluation</h4><b style={{ fontSize: 20 }}>{ev.total}<span className="muted">/{ev.maxTotal}</span></b></div>
              <table className="table">
                <tbody>{ev.scores.map((x) => <tr key={x.criterion}><td className="bold">{x.criterion}</td><td style={{ width: '40%' }}><div className="progress"><span style={{ width: `${(x.score / x.maxScore) * 100}%`, background: 'var(--done)' }} /></div></td><td className="mono">{x.score}/{x.maxScore}</td><td className="small muted">{x.comment}</td></tr>)}</tbody>
              </table>
              {ev.feedback && <div className="box-footer" style={{ padding: 16 }}><b>Feedback:</b> {ev.feedback}<div className="small muted mt-1">— {ev.gradedBy?.name}, {timeAgo(ev.gradedAt)}</div></div>}
            </div>
          ) : s.resultsHidden && <div className="flash info"><LockIcon /> This submission has been evaluated. Scores will be visible once the admin publishes results.</div>}
          <div className="box"><div className="box-header"><h4 className="row"><HistoryIcon /> History</h4></div><div className="box-body">
            <div className="timeline">{[...s.history].reverse().map((h, i) => <div key={i} className="tl-item small"><span className="tl-badge"><HistoryIcon size={12} /></span><b>{label(h.status)}</b> by {h.by?.name || 'someone'} · {timeAgo(h.at)}{h.note && <div className="muted">{h.note}</div>}</div>)}</div>
          </div></div>
          <Comments entityType="submission" entityId={s._id} title="Review discussion" />
        </div>
        {staff && <div><GradePanel sub={s} onDone={reload} /><Similarity submissionId={s._id} /></div>}
      </div>
      {redo && (
        <Modal title="Request a redo" onClose={() => setRedo(false)} footer={<><button className="btn" onClick={() => setRedo(false)}>Cancel</button><button className="btn btn-danger" disabled={!note.trim()} onClick={() => setStatus('redo_requested', note)}>Request redo</button></>}>
          <Field label="What needs to change?" hint="The team is notified and can resubmit."><textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </Modal>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MilestoneIcon, PlusIcon, UploadIcon, PencilIcon, TrashIcon, EyeIcon, EyeClosedIcon, XIcon, FileIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Spinner, Blank, Label, Modal, Field, ChipInput, StatusLabel, Avatar, MarkdownEditor, Markdown } from '../components/ui';
import { PeerReviewModal } from '../components/PeerReview';
import { confetti } from '../lib/confetti';
import { isAdmin, isStudent, fmtDate, daysLeft, toInputDate, SUB_STATUS, fileSize } from '../lib/utils';

function MilestoneForm({ initial, batches, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({
    batch: initial?.batch?._id || initial?.batch || batches[0]?._id || '', title: initial?.title || '', description: initial?.description || '', order: initial?.order || 1,
    startDate: toInputDate(initial?.startDate), dueDate: toInputDate(initial?.dueDate), weight: initial?.weight ?? 10, deliverables: initial?.deliverables || [],
    rubric: initial?.rubric?.map(({ criterion, description, maxScore }) => ({ criterion, description, maxScore })) || [{ criterion: 'Quality', description: '', maxScore: 10 }], allowLate: initial?.allowLate ?? true,
  });
  const setR = (i, k, v) => setF({ ...f, rubric: f.rubric.map((r, j) => (j === i ? { ...r, [k]: v } : r)) });
  const save = async () => {
    try {
      const body = { ...f, startDate: f.startDate || null };
      const { data } = initial?._id ? await api.patch(`/milestones/${initial._id}`, body) : await api.post('/milestones', body);
      toast('Milestone saved');
      onSaved(data);
      onClose();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  const total = f.rubric.reduce((a, r) => a + Number(r.maxScore || 0), 0);
  return (
    <Modal size="lg" title={initial?._id ? 'Edit milestone' : 'New milestone'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!f.title || !f.dueDate || !f.batch} onClick={save}>Save</button></>}>
      <div className="grid grid-3" style={{ gap: 12 }}>
        <div style={{ gridColumn: 'span 2' }}><Field label="Title *"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="M1 · Synopsis" /></Field></div>
        <Field label="Batch *"><select value={f.batch} onChange={(e) => setF({ ...f, batch: e.target.value })}>{batches.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}</select></Field>
      </div>
      <Field label="Description"><textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <div className="grid grid-4" style={{ gap: 12 }}>
        <Field label="Opens"><input type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
        <Field label="Due *"><input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></Field>
        <Field label="Weight %"><input type="number" min="0" max="100" value={f.weight} onChange={(e) => setF({ ...f, weight: Number(e.target.value) })} /></Field>
        <Field label="Order"><input type="number" min="1" value={f.order} onChange={(e) => setF({ ...f, order: Number(e.target.value) })} /></Field>
      </div>
      <Field label="Deliverables"><ChipInput value={f.deliverables} onChange={(v) => setF({ ...f, deliverables: v })} placeholder="Report PDF…" /></Field>
      <Field label={`Evaluation rubric (total ${total} marks)`}>
        <div className="box">
          {f.rubric.map((r, i) => (
            <div key={i} className="box-row">
              <input style={{ flex: 2 }} placeholder="Criterion" value={r.criterion} onChange={(e) => setR(i, 'criterion', e.target.value)} />
              <input style={{ flex: 3 }} placeholder="What evaluators look for" value={r.description} onChange={(e) => setR(i, 'description', e.target.value)} />
              <input style={{ width: 80 }} type="number" min="1" value={r.maxScore} onChange={(e) => setR(i, 'maxScore', Number(e.target.value))} />
              <button className="btn btn-invisible btn-sm" disabled={f.rubric.length === 1} onClick={() => setF({ ...f, rubric: f.rubric.filter((_, j) => j !== i) })}><XIcon /></button>
            </div>
          ))}
          <div className="box-footer"><button className="btn btn-sm" onClick={() => setF({ ...f, rubric: [...f.rubric, { criterion: '', description: '', maxScore: 10 }] })}><PlusIcon /> Add criterion</button></div>
        </div>
      </Field>
      <label className="check"><input type="checkbox" checked={f.allowLate} onChange={(e) => setF({ ...f, allowLate: e.target.checked })} /> Accept late submissions (flagged as late)</label>
    </Modal>
  );
}

export function SubmitModal({ milestone, onClose, onDone }) {
  const toast = useToast();
  const { user } = useAuth();
  const { data: team } = useFetch(`/teams/${user.team?._id}`);
  const prev = milestone.mySubmission;
  const [f, setF] = useState({ content: '', reflection: '', links: [{ label: 'Repository', url: '' }] });
  const [files, setFiles] = useState([]);
  const [contrib, setContrib] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (team) setContrib(Object.fromEntries(team.members.map((m, i, a) => [m._id, Math.floor(100 / a.length) + (i === 0 ? 100 % a.length : 0)])));
  }, [team]);
  const sum = Object.values(contrib).reduce((a, b) => a + Number(b), 0);
  const submit = async () => {
    setBusy(true);
    const fd = new FormData();
    fd.append('content', f.content);
    fd.append('reflection', f.reflection);
    fd.append('links', JSON.stringify(f.links.filter((l) => l.url)));
    fd.append('contributions', JSON.stringify(Object.entries(contrib).map(([u, p]) => ({ user: u, percent: Number(p) }))));
    files.forEach((x) => fd.append('files', x));
    try {
      await api.post(`/submissions/milestone/${milestone._id}`, fd);
      toast(prev ? 'Resubmitted!' : 'Submitted! Your guide has been notified.');
      confetti();
      onDone();
      onClose();
    } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); }
  };
  const late = daysLeft(milestone.dueDate) < 0;
  return (
    <Modal size="lg" title={`${prev ? 'Resubmit' : 'Submit'}: ${milestone.title}`} onClose={onClose} footer={<><span className="grow small muted">{late && <span className="prio-urgent">Deadline passed — will be marked late. </span>}Sum of contributions: <b style={{ color: sum === 100 ? 'var(--success)' : 'var(--danger)' }}>{sum}%</b></span><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy || sum !== 100} onClick={submit}><UploadIcon /> {busy ? 'Uploading…' : 'Submit'}</button></>}>
      {milestone.deliverables?.length > 0 && <div className="flash info small">Expected: {milestone.deliverables.join(' · ')}</div>}
      <Field label="Summary of the work"><MarkdownEditor value={f.content} onChange={(v) => setF({ ...f, content: v })} placeholder="What are you submitting? Key results, how to run it…" /></Field>
      <Field label="Links">
        {f.links.map((l, i) => (
          <div key={i} className="row mb-2">
            <input style={{ width: 160 }} placeholder="Label" value={l.label} onChange={(e) => setF({ ...f, links: f.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
            <input placeholder="https://" value={l.url} onChange={(e) => setF({ ...f, links: f.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
            <button className="btn btn-invisible btn-sm" onClick={() => setF({ ...f, links: f.links.filter((_, j) => j !== i) })}><XIcon /></button>
          </div>
        ))}
        <button className="btn btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setF({ ...f, links: [...f.links, { label: '', url: '' }] })}><PlusIcon /> Add link</button>
      </Field>
      <Field label="Files" hint="Up to 5 files, 25 MB each (PDF, images, zip, docs).">
        <input type="file" multiple onChange={(e) => setFiles([...e.target.files].slice(0, 5))} />
        {files.map((x) => <div key={x.name} className="small row"><FileIcon size={12} /> {x.name} <span className="muted">{fileSize(x.size)}</span></div>)}
      </Field>
      <Field label="Contribution split" hint="How much did each member contribute to this milestone? Must total 100%.">
        <div className="box">
          {!team ? <Spinner /> : team.members.map((m) => (
            <div key={m._id} className="box-row">
              <Avatar user={m} size={24} /><span style={{ width: 160 }} className="truncate">{m.name}</span>
              <input type="range" min="0" max="100" value={contrib[m._id] || 0} onChange={(e) => setContrib({ ...contrib, [m._id]: Number(e.target.value) })} className="grow" />
              <input type="number" min="0" max="100" style={{ width: 70 }} value={contrib[m._id] || 0} onChange={(e) => setContrib({ ...contrib, [m._id]: Number(e.target.value) })} />%
            </div>
          ))}
        </div>
      </Field>
      <Field label="Reflection" hint="What did you learn? What would you do differently?"><textarea rows={3} style={{ minHeight: 70 }} value={f.reflection} onChange={(e) => setF({ ...f, reflection: e.target.value })} /></Field>
    </Modal>
  );
}

export default function Milestones() {
  const { user } = useAuth();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const admin = isAdmin(user);
  const { data: batches } = useFetch(!isStudent(user) ? '/batches' : null, { initial: [] });
  const [batch, setBatch] = useState('');
  const { data, loading, reload } = useFetch('/milestones', { params: { batch: batch || undefined }, initial: [] });
  const [edit, setEdit] = useState(null);
  const [submit, setSubmit] = useState(null);
  const [peer, setPeer] = useState(null);
  useEffect(() => { if (sp.get('new') && admin && batches.length) setEdit({}); }, [sp, admin, batches.length]);
  const publish = async (m) => {
    try { await api.post(`/milestones/${m._id}/publish`, { published: !m.resultsPublished }); toast(m.resultsPublished ? 'Results hidden' : 'Results published — teams notified'); reload(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const del = async (m) => { if (!window.confirm(`Delete ${m.title}?`)) return; try { await api.delete(`/milestones/${m._id}`); reload(); } catch (e) { toast(errMsg(e), 'error'); } };
  const isLead = user.role === 'team_lead' && user.team;

  return (
    <div className="container-md">
      <div className="page-head">
        <div><h1><MilestoneIcon size={24} /> Milestones</h1><div className="sub">Time-bound deliverables evaluated with rubrics. Scores become visible once results are published.</div></div>
        <div className="row">
          {!isStudent(user) && <select style={{ width: 'auto' }} value={batch} onChange={(e) => setBatch(e.target.value)}><option value="">All batches</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}</select>}
          {admin && <button className="btn btn-primary" onClick={() => setEdit({})}><PlusIcon /> New milestone</button>}
        </div>
      </div>
      {loading ? <Spinner /> : !data.length ? <div className="box"><Blank icon={MilestoneIcon} title="No milestones yet" /></div> : (
        <div className="box">
          {data.map((m) => {
            const d = daysLeft(m.dueDate);
            const open = !m.startDate || new Date(m.startDate) <= new Date();
            const s = m.mySubmission;
            const stats = m.submissionStats || {};
            const totalSubs = Object.values(stats).reduce((a, b) => a + b, 0);
            return (
              <div key={m._id} className="box-row" style={{ alignItems: 'flex-start', padding: 16 }}>
                <MilestoneIcon size={20} fill={d < 0 ? 'var(--fg-subtle)' : 'var(--success)'} />
                <div className="grow">
                  <div className="row wrap">
                    <h3 style={{ margin: 0 }}>{m.title}</h3>
                    <Label>{m.weight}%</Label>
                    {m.resultsPublished && <Label color="purple">results published</Label>}
                    {!m.allowLate && <Label color="red">no late</Label>}
                  </div>
                  <div className="small muted mt-1">{m.startDate && `Opens ${fmtDate(m.startDate)} · `}Due <b style={{ color: d < 0 ? 'var(--fg-muted)' : d <= 3 ? 'var(--danger)' : 'var(--fg)' }}>{fmtDate(m.dueDate)}</b> ({d < 0 ? `${-d} days ago` : d === 0 ? 'today' : `in ${d} days`}) · {m.batch?.code} · {m.maxScore} marks</div>
                  {m.description && <div className="small mt-2"><Markdown>{m.description}</Markdown></div>}
                  <div className="row wrap small mt-2">{m.deliverables?.map((x) => <span key={x} className="topic">{x}</span>)}</div>
                  <details className="mt-2"><summary className="small muted" style={{ cursor: 'pointer' }}>Rubric</summary>
                    <table className="table mt-1 small"><tbody>{m.rubric.map((r) => <tr key={r.criterion}><td className="bold">{r.criterion}</td><td className="muted">{r.description}</td><td className="mono">{r.maxScore}</td></tr>)}</tbody></table>
                  </details>
                  {!isStudent(user) && totalSubs > 0 && (
                    <div className="row wrap small mt-2">{Object.entries(stats).map(([k, v]) => <span key={k} className="row" style={{ gap: 4 }}><StatusLabel map={SUB_STATUS} value={k} /><b>{v}</b></span>)}<Link to={`/submissions?milestone=${m._id}`}>View submissions →</Link></div>
                  )}
                </div>
                <div className="col" style={{ alignItems: 'flex-end', minWidth: 140 }}>
                  {isStudent(user) && (s ? (
                    <>
                      <StatusLabel map={SUB_STATUS} value={s.status} />
                      {s.evaluation?.total != null && <b>{s.evaluation.total}/{s.evaluation.maxTotal}</b>}
                      <Link className="btn btn-sm" to={`/submissions/${s._id}`}>View v{s.version}</Link>
                      {isLead && ['submitted', 'redo_requested'].includes(s.status) && <button className="btn btn-sm" onClick={() => setSubmit(m)}>Resubmit</button>}
                      <button className="btn btn-sm btn-blue" onClick={() => setPeer(m)}>360° review</button>
                    </>
                  ) : isLead ? (
                    <button className="btn btn-sm btn-primary" disabled={!open || (d < 0 && !m.allowLate)} onClick={() => setSubmit(m)}><UploadIcon /> Submit</button>
                  ) : <span className="small muted">Not submitted</span>)}
                  {admin && (
                    <div className="row">
                      <button className="btn btn-sm" title={m.resultsPublished ? 'Unpublish results' : 'Publish results'} onClick={() => publish(m)}>{m.resultsPublished ? <EyeClosedIcon /> : <EyeIcon />} {m.resultsPublished ? 'Unpublish' : 'Publish'}</button>
                      <button className="btn btn-sm btn-invisible" onClick={() => setEdit(m)}><PencilIcon /></button>
                      <button className="btn btn-sm btn-invisible" onClick={() => del(m)}><TrashIcon /></button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {edit && <MilestoneForm initial={edit} batches={batches} onClose={() => { setEdit(null); setSp({}, { replace: true }); }} onSaved={reload} />}
      {peer && <PeerReviewModal milestone={peer} onClose={() => setPeer(null)} />}
      {submit && <SubmitModal milestone={submit} onClose={() => setSubmit(null)} onDone={reload} />}
    </div>
  );
}

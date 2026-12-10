import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PlusIcon, IssueOpenedIcon, CommentIcon, CalendarIcon, TrashIcon, SearchIcon } from '@primer/octicons-react';
import { api, errMsg } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useAuth } from '../../lib/auth';
import { useToast } from '../../lib/toast';
import { getSocket } from '../../lib/socket';
import { AvatarStack, Avatar, Label, Modal, Field, ChipInput, Spinner, Markdown, MarkdownEditor } from '../../components/ui';
import Comments from '../../components/Comments';
import { confetti } from '../../lib/confetti';
import { TASK_COLS, fmtDate, toInputDate, timeAgo } from '../../lib/utils';

const PRIOS = ['low', 'medium', 'high', 'urgent'];

function TaskModal({ team, task, onClose, onSaved, onDeleted }) {
  const toast = useToast();
  const { user } = useAuth();
  const isNew = !task?._id;
  const [edit, setEdit] = useState(isNew);
  const [f, setF] = useState({
    title: task?.title || '', description: task?.description || '', status: task?.status || 'todo', priority: task?.priority || 'medium',
    labels: task?.labels || [], assignees: (task?.assignees || []).map((a) => a._id || a), dueDate: toInputDate(task?.dueDate), estimateHours: task?.estimateHours || 0,
  });
  const save = async () => {
    try {
      const body = { ...f, dueDate: f.dueDate || null };
      const { data } = isNew ? await api.post(`/tasks/team/${team._id}`, body) : await api.patch(`/tasks/${task._id}`, body);
      onSaved(data);
      toast(isNew ? `Task #${data.number} created` : 'Task updated');
      if (isNew) onClose(); else setEdit(false);
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  const del = async () => {
    if (!window.confirm('Delete this task?')) return;
    try { await api.delete(`/tasks/${task._id}`); onDeleted(task._id); onClose(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const toggle = (id) => setF({ ...f, assignees: f.assignees.includes(id) ? f.assignees.filter((x) => x !== id) : [...f.assignees, id] });
  const canDelete = !isNew && (['admin', 'lead'].includes(team.myRole) || task.createdBy?._id === user._id);

  return (
    <Modal size="lg" title={isNew ? 'New task' : <span><span className="muted">#{task.number}</span> {task.title}</span>} onClose={onClose}
      footer={edit ? <><button className="btn" onClick={() => (isNew ? onClose() : setEdit(false))}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={!f.title.trim()}>{isNew ? 'Create task' : 'Save'}</button></> : null}>
      <div className="layout-side" style={{ gridTemplateColumns: 'minmax(0,1fr) 220px' }}>
        <div>
          {edit ? (
            <>
              <Field label="Title"><input autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
              <Field label="Description"><MarkdownEditor value={f.description} onChange={(v) => setF({ ...f, description: v })} /></Field>
            </>
          ) : (
            <>
              <div className="row between mb-2">
                <span className="small muted">Opened by {task.createdBy?.name} {timeAgo(task.createdAt)}</span>
                <div className="row">{canDelete && <button className="btn btn-sm btn-danger" onClick={del}><TrashIcon /></button>}<button className="btn btn-sm" onClick={() => setEdit(true)}>Edit</button></div>
              </div>
              <div className="box box-body mb-3">{task.description ? <Markdown>{task.description}</Markdown> : <span className="muted">No description provided.</span>}</div>
              <Comments entityType="task" entityId={task._id} title="Comments" />
            </>
          )}
        </div>
        <div className="col small">
          <Field label="Status"><select value={f.status} disabled={!edit && false} onChange={async (e) => { const v = e.target.value; setF({ ...f, status: v }); if (!isNew && !edit) { const { data } = await api.patch(`/tasks/${task._id}`, { status: v }); onSaved(data); } }}>{TASK_COLS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></Field>
          <Field label="Priority"><select disabled={!edit} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>{PRIOS.map((p) => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Assignees">
            <div className="col" style={{ gap: 4 }}>
              {team.members.map((m) => (
                <label key={m._id} className="check"><input type="checkbox" disabled={!edit} checked={f.assignees.includes(m._id)} onChange={() => toggle(m._id)} /><Avatar user={m} size={18} /> {m.name}</label>
              ))}
            </div>
          </Field>
          <Field label="Due date"><input type="date" disabled={!edit} value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></Field>
          <Field label="Estimate (hours)"><input type="number" min="0" disabled={!edit} value={f.estimateHours} onChange={(e) => setF({ ...f, estimateHours: Number(e.target.value) })} /></Field>
          <Field label="Labels">{edit ? <ChipInput value={f.labels} onChange={(v) => setF({ ...f, labels: v })} placeholder="frontend…" /> : <div className="row wrap">{f.labels.map((l) => <Label key={l} color="blue">{l}</Label>)}</div>}</Field>
        </div>
      </div>
    </Modal>
  );
}

export default function Board({ team }) {
  const toast = useToast();
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const { data: tasks, loading, setData } = useFetch(`/tasks/team/${team._id}`, { initial: [] });
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const [q, setQ] = useState('');
  const [mine, setMine] = useState(false);
  const [open, setOpen] = useState(null);

  const openId = sp.get('task');
  useEffect(() => {
    if (sp.get('new')) setOpen({});
    else if (openId && tasks.length) setOpen(tasks.find((t) => t._id === openId) || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId, tasks.length]);

  useEffect(() => {
    const s = getSocket();
    const onChange = (t) => setData((list) => { const i = (list || []).findIndex((x) => x._id === t._id); if (i < 0) return [t, ...(list || [])]; const c = [...list]; c[i] = { ...c[i], ...t }; return c; });
    const onDel = ({ _id }) => setData((list) => (list || []).filter((x) => x._id !== _id));
    s?.on('task:changed', onChange);
    s?.on('task:deleted', onDel);
    return () => { s?.off('task:changed', onChange); s?.off('task:deleted', onDel); };
  }, [setData]);

  const filtered = useMemo(() => tasks.filter((t) => (!q || `${t.title} #${t.number} ${t.labels.join(' ')}`.toLowerCase().includes(q.toLowerCase())) && (!mine || t.assignees.some((a) => a._id === user._id))), [tasks, q, mine, user._id]);

  const move = async (task, status) => {
    if (task.status === status) return;
    const prev = tasks;
    setData(tasks.map((t) => (t._id === task._id ? { ...t, status } : t)));
    try { await api.patch(`/tasks/${task._id}`, { status }); if (status === 'done') { confetti({ count: 70 }); toast(`#${task.number} shipped! +15 XP`); } } catch (e) { setData(prev); toast(errMsg(e), 'error'); }
  };
  const upsert = (t) => setData((list) => { const i = list.findIndex((x) => x._id === t._id); if (i < 0) return [t, ...list]; const c = [...list]; c[i] = { ...c[i], ...t }; return c; });
  const close = () => { setOpen(null); const n = new URLSearchParams(sp); n.delete('task'); n.delete('new'); setSp(n, { replace: true }); };

  const done = tasks.filter((t) => t.status === 'done').length;
  if (loading) return <Spinner />;
  return (
    <div>
      <div className="subnav">
        <div className="row" style={{ position: 'relative', width: 280 }}>
          <input placeholder="Filter by title, #number or label" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 30 }} />
          <span style={{ position: 'absolute', left: 9, top: 7, color: 'var(--fg-muted)' }}><SearchIcon size={14} /></span>
        </div>
        <label className="check small"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> Assigned to me</label>
        <div className="grow" />
        <span className="small muted">{done}/{tasks.length} done</span>
        <div style={{ width: 160 }} className="progress"><span style={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%`, background: 'var(--done)' }} /></div>
        <button className="btn btn-primary btn-sm" onClick={() => setOpen({})}><PlusIcon /> New task</button>
      </div>
      <div className="board">
        {TASK_COLS.map((col) => {
          const items = filtered.filter((t) => t.status === col.key);
          return (
            <div key={col.key} className={`column ${over === col.key ? 'over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setOver(col.key); }} onDragLeave={() => setOver(null)}
              onDrop={() => { if (drag) move(drag, col.key); setDrag(null); setOver(null); }}>
              <div className="column-head"><span className="dot-s" style={{ borderColor: col.color }} />{col.label}<span className="Counter">{items.length}</span></div>
              <div className="column-body">
                {items.map((t) => (
                  <div key={t._id} className={`task-card ${drag?._id === t._id ? 'dragging' : ''}`} draggable onDragStart={() => setDrag(t)} onDragEnd={() => setDrag(null)} onClick={() => setOpen(t)}>
                    <div className="row small muted"><IssueOpenedIcon size={12} fill={col.color} /> #{t.number}<span className="grow" /><span className={`prio-${t.priority}`}>● {t.priority}</span></div>
                    <div className="t">{t.title}</div>
                    {t.labels.length > 0 && <div className="row wrap mb-2" style={{ gap: 4 }}>{t.labels.map((l) => <Label key={l} color="blue">{l}</Label>)}</div>}
                    <div className="row small muted">
                      <AvatarStack users={t.assignees} size={18} />
                      <span className="grow" />
                      {t.commentCount > 0 && <span className="row" style={{ gap: 2 }}><CommentIcon size={12} />{t.commentCount}</span>}
                      {t.dueDate && <span className={`row ${t.status !== 'done' && new Date(t.dueDate) < new Date() ? 'prio-urgent' : ''}`} style={{ gap: 2 }}><CalendarIcon size={12} />{fmtDate(t.dueDate).replace(/, \d{4}/, '')}</span>}
                    </div>
                  </div>
                ))}
                <button className="btn btn-invisible btn-sm" style={{ justifyContent: 'flex-start' }} onClick={() => setOpen({ status: col.key })}><PlusIcon /> Add item</button>
              </div>
            </div>
          );
        })}
      </div>
      {open && <TaskModal team={team} task={open._id ? open : { ...open }} onClose={close} onSaved={upsert} onDeleted={(id) => setData(tasks.filter((t) => t._id !== id))} />}
    </div>
  );
}

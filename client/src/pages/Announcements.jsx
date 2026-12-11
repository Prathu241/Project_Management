import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MegaphoneIcon, PlusIcon, PinIcon, TrashIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Spinner, Blank, Modal, Field, Markdown, MarkdownEditor, Avatar, Label, RoleLabel } from '../components/ui';
import { isAdmin, timeAgo, ROLE_LABEL } from '../lib/utils';

function Composer({ onClose, onSaved }) {
  const { user } = useAuth();
  const toast = useToast();
  const admin = isAdmin(user);
  const { data: batches } = useFetch(admin ? '/batches' : null, { initial: [] });
  const { data: teams } = useFetch('/teams', { initial: [] });
  const [f, setF] = useState({ title: '', body: '', priority: 'normal', pinned: false, audience: { roles: [], batch: '', teams: [] } });
  const setA = (k, v) => setF({ ...f, audience: { ...f.audience, [k]: v } });
  const toggle = (k, v) => setA(k, f.audience[k].includes(v) ? f.audience[k].filter((x) => x !== v) : [...f.audience[k], v]);
  const save = async () => {
    try {
      const { data } = await api.post('/announcements', { ...f, audience: { ...f.audience, batch: f.audience.batch || null } });
      toast('Announcement posted — audience notified');
      onSaved(data);
      onClose();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <Modal size="lg" title="New announcement" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!f.title || !f.body} onClick={save}>Publish</button></>}>
      <Field label="Title"><input autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Message"><MarkdownEditor value={f.body} onChange={(v) => setF({ ...f, body: v })} /></Field>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <Field label="Priority"><div className="btn-group">{['normal', 'important', 'urgent'].map((p) => <button key={p} className={`btn btn-sm ${f.priority === p ? 'selected' : ''}`} onClick={() => setF({ ...f, priority: p })}>{p}</button>)}</div></Field>
        {admin && <Field label="Options"><label className="check"><input type="checkbox" checked={f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} /> Pin to top</label></Field>}
      </div>
      {admin ? (
        <>
          <Field label="Audience — roles" hint="Leave empty for everyone."><div className="row wrap">{Object.keys(ROLE_LABEL).map((r) => <label key={r} className="check small"><input type="checkbox" checked={f.audience.roles.includes(r)} onChange={() => toggle('roles', r)} /> {ROLE_LABEL[r]}</label>)}</div></Field>
          <Field label="Audience — batch"><select value={f.audience.batch} onChange={(e) => setA('batch', e.target.value)}><option value="">All batches</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}</select></Field>
        </>
      ) : null}
      <Field label="Audience — specific teams" hint={admin ? 'Optional.' : 'Leave empty to reach all your teams.'}>
        <div className="row wrap">{teams.map((t) => <label key={t._id} className="check small"><input type="checkbox" checked={f.audience.teams.includes(t._id)} onChange={() => toggle('teams', t._id)} /> {t.name}</label>)}</div>
      </Field>
    </Modal>
  );
}

export default function Announcements() {
  const { user } = useAuth();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const { data, loading, setData, reload } = useFetch('/announcements', { initial: [] });
  const [compose, setCompose] = useState(false);
  const canPost = isAdmin(user) || user.role === 'guide';
  useEffect(() => { if (sp.get('new') && canPost) setCompose(true); }, [sp, canPost]);
  const del = async (a) => { if (!window.confirm('Delete announcement?')) return; try { await api.delete(`/announcements/${a._id}`); reload(); } catch (e) { toast(errMsg(e), 'error'); } };
  const pin = async (a) => { await api.patch(`/announcements/${a._id}`, { pinned: !a.pinned }); reload(); };
  return (
    <div className="container-md">
      <div className="page-head">
        <div><h1><MegaphoneIcon size={24} /> Announcements</h1><div className="sub">News and instructions from admins and guides.</div></div>
        {canPost && <button className="btn btn-primary" onClick={() => setCompose(true)}><PlusIcon /> New announcement</button>}
      </div>
      {loading ? <Spinner /> : !data.length ? <div className="box"><Blank icon={MegaphoneIcon} title="No announcements" /></div> : data.map((a) => (
        <div key={a._id} className="box mb-3" style={{ borderColor: a.priority === 'urgent' ? 'var(--danger-emph)' : a.priority === 'important' ? 'var(--attention)' : undefined }}>
          <div className="box-header">
            <div className="row wrap">
              {a.pinned && <PinIcon fill="var(--attention)" />}
              <h3 style={{ margin: 0 }}>{a.title}</h3>
              {a.priority !== 'normal' && <Label color={a.priority === 'urgent' ? 'red' : 'yellow'}>{a.priority}</Label>}
              {a.audience?.roles?.map((r) => <RoleLabel key={r} role={r} />)}
              {a.audience?.batch && <Label>{a.audience.batch.code}</Label>}
              {a.audience?.teams?.length > 0 && <Label color="blue">{a.audience.teams.length} team(s)</Label>}
            </div>
            {(isAdmin(user) || a.author?._id === user._id) && <div className="row">{isAdmin(user) && <button className="btn btn-sm btn-invisible" onClick={() => pin(a)} title="Pin"><PinIcon /></button>}<button className="btn btn-sm btn-invisible" onClick={() => del(a)}><TrashIcon /></button></div>}
          </div>
          <div className="box-body"><Markdown>{a.body}</Markdown></div>
          <div className="box-footer row small muted"><Avatar user={a.author} size={18} /> {a.author?.name} · {timeAgo(a.createdAt)}</div>
        </div>
      ))}
      {compose && <Composer onClose={() => { setCompose(false); setSp({}, { replace: true }); }} onSaved={(a) => setData([a, ...data]) || reload()} />}
    </div>
  );
}

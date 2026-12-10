import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PersonIcon, PlusIcon, UploadIcon, DownloadIcon, KeyIcon, PencilIcon, SearchIcon, TrashIcon } from '@primer/octicons-react';
import { api, errMsg, download } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useAuth } from '../../lib/auth';
import { useToast } from '../../lib/toast';
import { Spinner, Modal, Field, Avatar, RoleLabel, Label, Confirm } from '../../components/ui';
import { ROLE_LABEL, timeAgo } from '../../lib/utils';

function UserForm({ initial, batches, onClose, onSaved }) {
  const { user } = useAuth();
  const toast = useToast();
  const isEdit = !!initial?._id;
  const roles = Object.keys(ROLE_LABEL).filter((r) => user.role === 'super_admin' || !['admin', 'super_admin'].includes(r));
  const [f, setF] = useState({ name: '', username: '', email: '', password: '', role: 'member', department: '', rollNo: '', phone: '', maxTeams: 4, isActive: true, ...initial, batch: initial?.batch?._id || initial?.batch || '' });
  const save = async () => {
    try {
      const body = { ...f, batch: f.batch || undefined };
      if (isEdit) delete body.password;
      const { data } = isEdit ? await api.patch(`/users/${initial._id}`, body) : await api.post('/users', body);
      toast(isEdit ? 'User updated' : `User created${!f.password ? ' (password: Welcome@123)' : ''}`);
      onSaved(data);
      onClose();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <Modal title={isEdit ? `Edit ${initial.name}` : 'Create user'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save</button></>}>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <Field label="Full name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Username"><input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase() })} /></Field>
        <Field label="Email"><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        {!isEdit && <Field label="Password" hint="Default: Welcome@123"><input value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>}
        <Field label="Role"><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></Field>
        <Field label="Batch"><select value={f.batch} onChange={(e) => setF({ ...f, batch: e.target.value })}><option value="">—</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}</select></Field>
        <Field label="Department"><input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></Field>
        <Field label="Roll no."><input value={f.rollNo} onChange={(e) => setF({ ...f, rollNo: e.target.value })} /></Field>
        {f.role === 'guide' && <Field label="Max teams to mentor"><input type="number" min="1" value={f.maxTeams} onChange={(e) => setF({ ...f, maxTeams: Number(e.target.value) })} /></Field>}
      </div>
      {isEdit && <label className="check"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Account active</label>}
    </Modal>
  );
}

function BulkImport({ batches, onClose, onDone }) {
  const toast = useToast();
  const [csv, setCsv] = useState('name,email,username,role,department,rollno,password\nRiya Kapoor,riya@college.edu,riya,member,CSE,CS2301,\n');
  const [batch, setBatch] = useState('');
  const [result, setResult] = useState(null);
  const run = async () => {
    try { const { data } = await api.post('/users/bulk', { csv, batch: batch || undefined }); setResult(data); onDone(); toast(`${data.created} users imported`); } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <Modal size="lg" title="Bulk import users from CSV" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Close</button><button className="btn btn-primary" onClick={run}><UploadIcon /> Import</button></>}>
      <Field label="CSV file" hint="Or paste below. Headers: name,email,username,role,department,rollno,password (blank password → Welcome@123)">
        <input type="file" accept=".csv,text/csv" onChange={async (e) => e.target.files[0] && setCsv(await e.target.files[0].text())} />
      </Field>
      <Field label="CSV content"><textarea className="mono" rows={10} value={csv} onChange={(e) => setCsv(e.target.value)} /></Field>
      <Field label="Assign to batch"><select value={batch} onChange={(e) => setBatch(e.target.value)}><option value="">None</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}</select></Field>
      {result && (
        <div className={`flash ${result.failed.length ? 'warn' : 'success'}`}>
          <div><b>{result.created}</b> created, <b>{result.failed.length}</b> failed.
            {result.failed.map((f) => <div key={f.row} className="small">Row {f.row} ({f.email}): {f.error}</div>)}</div>
        </div>
      )}
    </Modal>
  );
}

export default function Users() {
  const { user } = useAuth();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, reload } = useFetch('/users', { params: { role: role || undefined, q: q || undefined, page, limit: 50 }, initial: { items: [], total: 0 } });
  const { data: batches } = useFetch('/batches', { initial: [] });
  const [edit, setEdit] = useState(null);
  const [bulk, setBulk] = useState(false);
  const [confirm, setConfirm] = useState(null);
  useEffect(() => { if (sp.get('new')) setEdit({}); }, [sp]);
  const reset = async (u) => {
    try { const { data: r } = await api.post(`/users/${u._id}/reset-password`); window.prompt(`New password for ${u.name} (copy it now):`, r.password); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const del = async (u) => { try { await api.delete(`/users/${u._id}`); toast('User deleted'); reload(); } catch (e) { toast(errMsg(e), 'error'); throw e; } };
  const canTouch = (u) => user.role === 'super_admin' || !['admin', 'super_admin'].includes(u.role);
  return (
    <div className="container">
      <div className="page-head">
        <div><h1><PersonIcon size={24} /> Users</h1><div className="sub">{data.total} accounts</div></div>
        <div className="row wrap">
          <button className="btn" onClick={() => download(`/analytics/export/users.csv${role ? `?role=${role}` : ''}`, 'users.csv')}><DownloadIcon /> Export</button>
          <button className="btn" onClick={() => setBulk(true)}><UploadIcon /> Bulk import</button>
          <button className="btn btn-primary" onClick={() => setEdit({})}><PlusIcon /> New user</button>
        </div>
      </div>
      <div className="subnav">
        <div className="row" style={{ position: 'relative', width: 300 }}>
          <input placeholder="Search name, email, roll no…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} style={{ paddingLeft: 30 }} />
          <span style={{ position: 'absolute', left: 9, top: 7, color: 'var(--fg-muted)' }}><SearchIcon size={14} /></span>
        </div>
        <div className="pill-tabs">{['', ...Object.keys(ROLE_LABEL)].map((r) => <button key={r} className={role === r ? 'on' : ''} onClick={() => { setRole(r); setPage(1); }}>{r ? ROLE_LABEL[r] : 'All'}</button>)}</div>
      </div>
      {loading ? <Spinner /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>User</th><th>Role</th><th className="hide-mobile">Team / Batch</th><th className="hide-mobile">Last login</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.items.map((u) => (
                <tr key={u._id}>
                  <td><div className="row"><Avatar user={u} size={32} /><div><Link to={`/u/${u.username}`} className="bold">{u.name}</Link><div className="small muted">@{u.username} · {u.email}{u.rollNo && ` · ${u.rollNo}`}</div></div></div></td>
                  <td><RoleLabel role={u.role} /></td>
                  <td className="hide-mobile small">{u.team ? <Link to={`/teams/${u.team.slug}`}>{u.team.name}</Link> : <span className="muted">—</span>} {u.batch && <Label>{u.batch.code}</Label>}</td>
                  <td className="hide-mobile small muted">{u.lastLogin ? timeAgo(u.lastLogin) : 'never'}</td>
                  <td>{u.isActive ? <Label color="green">active</Label> : <Label color="red">disabled</Label>}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {canTouch(u) && <>
                      <button className="btn btn-xs btn-invisible" title="Edit" onClick={() => setEdit(u)}><PencilIcon /></button>
                      <button className="btn btn-xs btn-invisible" title="Reset password" onClick={() => reset(u)}><KeyIcon /></button>
                      {user.role === 'super_admin' && u._id !== user._id && <button className="btn btn-xs btn-invisible" title="Delete" onClick={() => setConfirm(u)}><TrashIcon /></button>}
                    </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data.total > 50 && <div className="row mt-3" style={{ justifyContent: 'center' }}><button className="btn btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span className="small muted">Page {page}</span><button className="btn btn-sm" disabled={page * 50 >= data.total} onClick={() => setPage(page + 1)}>Next</button></div>}
      {edit && <UserForm initial={edit} batches={batches} onClose={() => { setEdit(null); setSp({}, { replace: true }); }} onSaved={reload} />}
      {bulk && <BulkImport batches={batches} onClose={() => setBulk(false)} onDone={reload} />}
      {confirm && <Confirm title="Delete user" danger message={`Permanently delete ${confirm.name}? This cannot be undone. Consider disabling instead.`} confirmText="Delete" onConfirm={() => del(confirm)} onClose={() => setConfirm(null)} />}
    </div>
  );
}

import { useState } from 'react';
import { ShieldLockIcon, SearchIcon } from '@primer/octicons-react';
import { useFetch } from '../../lib/useFetch';
import { Spinner, Avatar, RoleLabel, Label } from '../../components/ui';
import { fmtDateTime } from '../../lib/utils';

const ACTIONS = ['', 'user', 'team', 'task', 'update', 'submission', 'milestone', 'meeting', 'problem', 'batch', 'announcement', 'settings', 'comment'];

export default function Audit() {
  const [action, setAction] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading } = useFetch('/admin/audit', { params: { action: action || undefined, q: q || undefined, page, limit: 50 }, initial: { items: [], total: 0 } });
  return (
    <div className="container">
      <div className="page-head"><div><h1><ShieldLockIcon size={24} /> Audit log</h1><div className="sub">Every action across the platform — who did what, when and from where. {data.total} events.</div></div></div>
      <div className="subnav">
        <div className="row" style={{ position: 'relative', width: 300 }}>
          <input placeholder="Search messages…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} style={{ paddingLeft: 30 }} />
          <span style={{ position: 'absolute', left: 9, top: 7, color: 'var(--fg-muted)' }}><SearchIcon size={14} /></span>
        </div>
        <select style={{ width: 'auto' }} value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>{ACTIONS.map((a) => <option key={a} value={a}>{a || 'All actions'}</option>)}</select>
      </div>
      {loading ? <Spinner /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Details</th><th className="hide-mobile">IP</th></tr></thead>
            <tbody>{data.items.map((a) => (
              <tr key={a._id}>
                <td className="small muted" style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(a.createdAt)}</td>
                <td>{a.actor ? <div className="row"><Avatar user={a.actor} size={20} /><span className="small">{a.actor.name}</span><RoleLabel role={a.actor.role} /></div> : <span className="muted">system</span>}</td>
                <td><Label color="blue"><span className="mono">{a.action}</span></Label></td>
                <td className="small">{a.message}</td>
                <td className="hide-mobile small mono muted">{a.ip || '—'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <div className="row mt-3" style={{ justifyContent: 'center' }}><button className="btn btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span className="small muted">Page {page} of {Math.max(1, Math.ceil(data.total / 50))}</span><button className="btn btn-sm" disabled={page * 50 >= data.total} onClick={() => setPage(page + 1)}>Next</button></div>
    </div>
  );
}

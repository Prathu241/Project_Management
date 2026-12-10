import { Link } from 'react-router-dom';
import { InboxIcon, CheckIcon, TrashIcon } from '@primer/octicons-react';
import { api } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { Spinner, Blank, Label } from '../components/ui';
import { timeAgo } from '../lib/utils';

export default function Notifications() {
  const { data, loading, reload } = useFetch('/notifications', { params: { limit: 100 }, initial: { items: [], unread: 0 } });
  const readAll = async () => { await api.post('/notifications/read-all'); reload(); };
  const clear = async () => { await api.delete('/notifications'); reload(); };
  return (
    <div className="container-md">
      <div className="page-head">
        <div><h1><InboxIcon size={24} /> Inbox</h1><div className="sub">{data.unread} unread</div></div>
        <div className="row"><button className="btn btn-sm" onClick={readAll}><CheckIcon /> Mark all read</button><button className="btn btn-sm" onClick={clear}><TrashIcon /> Clear read</button></div>
      </div>
      {loading ? <Spinner /> : !data.items.length ? <div className="box"><Blank icon={InboxIcon} title="All caught up!">New notifications will appear here in real time.</Blank></div> : (
        <div className="box">
          {data.items.map((n) => (
            <Link key={n._id} to={n.link || '#'} onClick={() => !n.read && api.post(`/notifications/${n._id}/read`)} className="box-row" style={{ color: 'var(--fg)', background: n.read ? undefined : 'var(--accent-muted)' }}>
              <span className="dot" style={{ background: n.read ? 'transparent' : 'var(--accent)' }} />
              <Label>{n.type}</Label>
              <div className="grow"><b>{n.title}</b>{n.message && <div className="small muted truncate">{n.message}</div>}</div>
              <span className="small muted">{timeAgo(n.createdAt)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

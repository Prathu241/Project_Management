import { useState } from 'react';
import { PulseIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { Spinner, Blank } from './ui';
import UpdateCard from './UpdateCard';
import { isAdmin } from '../lib/utils';

export default function UpdatesFeed({ params = {}, showTeam = true, extra }) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const { data, loading, setData } = useFetch('/updates', { params: { ...params, page, limit: 20 }, initial: { items: [], total: 0 } });
  const canReview = isAdmin(user) || user.role === 'guide';
  const replace = (u) => setData({ ...data, items: data.items.map((x) => (x._id === u._id ? { ...x, ...u } : x)) });
  if (loading) return <Spinner />;
  return (
    <div>
      {extra?.(setData, data)}
      {!data.items.length ? <div className="box"><Blank icon={PulseIcon} title="No work updates">Updates posted by students appear here.</Blank></div>
        : data.items.map((u) => <UpdateCard key={u._id} u={u} showTeam={showTeam} onChange={replace} canReview={canReview} />)}
      {data.total > 20 && (
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="small muted">Page {page} of {Math.ceil(data.total / 20)}</span>
          <button className="btn btn-sm" disabled={page * 20 >= data.total} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}

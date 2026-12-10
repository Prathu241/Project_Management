import { useSearchParams } from 'react-router-dom';
import { ChecklistIcon, PulseIcon, StackIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { Spinner } from '../components/ui';
import UpdatesFeed from '../components/UpdatesFeed';
import SubmissionsTable from '../components/SubmissionsTable';

export default function Reviews() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'updates';
  const subs = useFetch('/submissions', { initial: [] });
  const pendingSubs = (subs.data || []).filter((s) => ['submitted', 'under_review'].includes(s.status));
  const { data: count } = useFetch('/updates', { params: { status: 'submitted', limit: 1 }, initial: { total: 0 } });
  return (
    <div className="container-md">
      <div className="page-head"><div><h1><ChecklistIcon size={24} /> Review queue</h1><div className="sub">Everything waiting on you, oldest first.</div></div></div>
      <nav className="tabs">
        <button className={`tab ${tab === 'updates' ? 'active' : ''}`} onClick={() => setSp({ tab: 'updates' })}><PulseIcon /> Work updates <span className="Counter">{count.total}</span></button>
        <button className={`tab ${tab === 'submissions' ? 'active' : ''}`} onClick={() => setSp({ tab: 'submissions' })}><StackIcon /> Submissions <span className="Counter">{pendingSubs.length}</span></button>
      </nav>
      {tab === 'updates' ? <UpdatesFeed params={{ status: 'submitted' }} /> : subs.loading ? <Spinner /> : <SubmissionsTable items={pendingSubs} />}
    </div>
  );
}

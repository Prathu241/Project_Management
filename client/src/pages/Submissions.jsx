import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { StackIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { Spinner } from '../components/ui';
import SubmissionsTable from '../components/SubmissionsTable';
import { SUB_STATUS, label } from '../lib/utils';

export default function Submissions() {
  const [sp] = useSearchParams();
  const [status, setStatus] = useState('');
  const [milestone, setMilestone] = useState(sp.get('milestone') || '');
  const { data: milestones } = useFetch('/milestones', { initial: [] });
  const { data, loading } = useFetch('/submissions', { params: { status: status || undefined, milestone: milestone || undefined }, initial: [] });
  return (
    <div className="container">
      <div className="page-head"><div><h1><StackIcon size={24} /> Submissions</h1><div className="sub">Milestone deliverables from teams. Open one to review, request a redo or grade it.</div></div></div>
      <div className="subnav">
        <div className="pill-tabs">{['', ...Object.keys(SUB_STATUS)].map((s) => <button key={s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>{s ? label(s) : 'All'}</button>)}</div>
        <select style={{ width: 'auto' }} value={milestone} onChange={(e) => setMilestone(e.target.value)}><option value="">All milestones</option>{milestones.map((m) => <option key={m._id} value={m._id}>{m.title}</option>)}</select>
      </div>
      {loading ? <Spinner /> : <SubmissionsTable items={data} />}
    </div>
  );
}

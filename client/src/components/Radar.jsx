import { Link } from 'react-router-dom';
import { CheckIcon, PulseIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { Avatar, Spinner } from './ui';

/** "Gone quiet" radar: students with no work update for N+ days. */
export default function InactivityRadar({ days = 3 }) {
  const { data, loading } = useFetch('/analytics/inactive', { params: { days }, initial: [] });
  return (
    <div className="box">
      <div className="box-header" style={{ background: data.length ? 'var(--danger-muted)' : 'var(--success-muted)', color: 'var(--fg)' }}><h4 className="row"><PulseIcon size={15} /> Gone quiet ({days}+ days)</h4><span className="Counter">{data.length}</span></div>
      {loading ? <Spinner /> : !data.length ? <div className="box-body small"><span className="row"><CheckIcon size={14} /> Everyone posted recently.</span></div> : data.slice(0, 8).map((r) => (
        <Link key={r.user._id} to={`/u/${r.user.username}`} className="box-row" style={{ color: 'var(--fg)' }}>
          <Avatar user={r.user} size={26} />
          <div className="grow"><b className="small">{r.user.name}</b><div className="small muted">{r.team.name}</div></div>
          <span className="Label red">{r.daysSilent == null ? 'never' : `${r.daysSilent}d`}</span>
        </Link>
      ))}
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TrophyIcon, DownloadIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { download } from '../lib/api';
import { Spinner, Blank, Avatar, Label } from '../components/ui';
import { isAdmin } from '../lib/utils';

export default function Leaderboard() {
  const { user } = useAuth();
  const admin = isAdmin(user);
  const [all, setAll] = useState(false);
  const [batch, setBatch] = useState('');
  const { data: batches } = useFetch(admin ? '/batches' : null, { initial: [] });
  const { data, loading } = useFetch('/analytics/leaderboard', { params: { all: all || undefined, batch: batch || undefined }, initial: [] });
  const top = data.slice(0, 3);
  return (
    <div className="container-md">
      <div className="page-head">
        <div><h1><TrophyIcon size={24} /> Leaderboard</h1><div className="sub">Weighted milestone scores from published results. Ties break on tasks completed and update streaks.</div></div>
        {admin && (
          <div className="row">
            <select style={{ width: 'auto' }} value={batch} onChange={(e) => setBatch(e.target.value)}><option value="">All batches</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}</select>
            <label className="check small"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Include unpublished</label>
            <button className="btn" onClick={() => download(`/analytics/export/results.csv${batch ? `?batch=${batch}` : ''}`, 'results.csv')}><DownloadIcon /> Export CSV</button>
          </div>
        )}
      </div>
      {loading ? <Spinner /> : !data.length ? <div className="box"><Blank icon={TrophyIcon} title="No ranked teams yet">Results appear once milestones are graded and published.</Blank></div> : (
        <>
          <div className="grid grid-3 mb-3">
            {[top[1], top[0], top[2]].map((r) => r && (
              <div key={r.team._id} className="card center col" style={{ alignItems: 'center', transform: r.rank === 1 ? 'translateY(-8px)' : undefined, background: r.rank === 1 ? 'var(--yellow)' : undefined, color: r.rank === 1 ? '#000' : undefined }}>
                <span className={`rank r${r.rank}`} style={{ width: 44, height: 44, fontSize: 18 }}>{r.rank}</span>
                <Link to={`/teams/${r.team.slug}`} className="bold" style={{ fontSize: 16 }}>{r.team.name}</Link>
                <div className="small muted truncate" style={{ maxWidth: '100%' }}>{r.team.project}</div>
                <div style={{ fontSize: 28, fontWeight: 700 }}>{r.score}</div>
                <div className="small muted">{r.percent}% · {r.graded} graded</div>
              </div>
            ))}
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>#</th><th>Team</th><th className="hide-mobile">Problem</th><th>Score</th><th className="hide-mobile">Tasks done</th><th className="hide-mobile">Updates</th></tr></thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.team._id} style={{ background: user.team?._id === r.team._id ? 'var(--accent-muted)' : undefined }}>
                    <td><span className={`rank r${r.rank}`}>{r.rank}</span></td>
                    <td><div className="row"><Avatar user={r.team.lead} size={24} /><div><Link to={`/teams/${r.team.slug}`} className="bold">{r.team.name}</Link> {user.team?._id === r.team._id && <Label color="blue">you</Label>}<div className="small muted">{r.team.project} · {r.team.members} members</div></div></div></td>
                    <td className="hide-mobile small">{r.team.problem && <><b>{r.team.problem.code}</b> <span className="muted">{r.team.problem.domain}</span></>}</td>
                    <td><b>{r.score}</b> <span className="small muted">({r.percent}%)</span>
                      <div className="small muted">{r.breakdown.map((b) => `${b.milestone.split('·')[0].trim()}: ${b.total}/${b.maxTotal}`).join(' · ')}</div></td>
                    <td className="hide-mobile">{r.tasksDone}</td>
                    <td className="hide-mobile">{r.updates}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

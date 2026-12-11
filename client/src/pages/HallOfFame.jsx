import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FlameIcon, StarIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { Spinner, Avatar, Blank, Label } from '../components/ui';
import { LevelChip } from '../components/Gamify';
import { isAdmin } from '../lib/utils';

export default function HallOfFame() {
  const { user, config } = useAuth();
  const [batch, setBatch] = useState('');
  const { data: batches } = useFetch(isAdmin(user) ? '/batches' : null, { initial: [] });
  const { data, loading } = useFetch('/gamification/hall-of-fame', { params: { batch: batch || undefined }, initial: [] });
  if (config.gamificationEnabled === false) return <div className="container-md"><Blank icon={StarIcon} title="Gamification is turned off">A super admin can enable it in System settings.</Blank></div>;
  const podium = data.slice(0, 3);
  return (
    <div className="container-md">
      <div className="page-head">
        <div><h1><StarIcon size={24} /> Hall of fame</h1><div className="sub">Individual XP from updates, tasks, focus time, kudos, streaks and on-time milestones.</div></div>
        {isAdmin(user) && <select style={{ width: 'auto' }} value={batch} onChange={(e) => setBatch(e.target.value)}><option value="">All batches</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}</select>}
      </div>
      {loading ? <Spinner /> : !data.length ? <Blank icon={StarIcon}>No students yet.</Blank> : (
        <>
          <div className="grid grid-3 mb-3" style={{ alignItems: 'end' }}>
            {[podium[1], podium[0], podium[2]].map((r) => r && (
              <div key={r.user._id} className="card center col" style={{ alignItems: 'center', background: ['var(--accent-muted)', 'var(--bg-subtle)', 'var(--bg-subtle)'][r.rank - 1], color: 'var(--fg)', paddingTop: r.rank === 1 ? 34 : 18 }}>
                <span className={`rank r${r.rank}`}>{r.rank}</span>
                <Avatar user={r.user} size={r.rank === 1 ? 72 : 56} />
                <Link to={`/u/${r.user.username}`} className="bold" style={{ color: 'var(--fg)', fontSize: 17 }}>{r.user.name}</Link>
                <LevelChip level={r.level} title={r.title} />
                <div style={{ font: "400 24px 'Space Mono'" }}>{r.xp.toLocaleString()} XP</div>
                <div style={{ fontSize: 20 }}>{r.badges.join(' ')}</div>
              </div>
            ))}
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>#</th><th>Student</th><th>Level</th><th>XP</th><th className="hide-mobile">Streak</th><th className="hide-mobile">Kudos</th><th className="hide-mobile">Focus</th><th>Badges</th></tr></thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.user._id} style={{ background: r.user._id === user._id ? 'var(--bg-subtle)' : undefined }}>
                    <td><span className={`rank r${r.rank}`}>{r.rank}</span></td>
                    <td><div className="row"><Avatar user={r.user} size={28} /><div><Link to={`/u/${r.user.username}`} className="bold">{r.user.name}</Link> {r.user._id === user._id && <Label color="blue">you</Label>}<div className="small muted">{r.user.team?.name || 'No team'}</div></div></div></td>
                    <td><span className="Label yellow">LV {r.level}</span> <span className="small">{r.title}</span></td>
                    <td><b>{r.xp.toLocaleString()}</b></td>
                    <td className="hide-mobile"><span className="row"><span>{r.streak}</span><FlameIcon size={12} /></span></td>
                    <td className="hide-mobile">{r.kudos}</td>
                    <td className="hide-mobile">{r.focusHours}h</td>
                    <td style={{ fontSize: 17 }}>{r.badges.join(' ') || <span className="small muted">—</span>}</td>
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

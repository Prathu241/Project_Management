import { Link } from 'react-router-dom';
import { StackIcon } from '@primer/octicons-react';
import { Blank, StatusLabel, Label } from './ui';
import { SUB_STATUS, timeAgo } from '../lib/utils';

export default function SubmissionsTable({ items = [], showTeam = true }) {
  if (!items.length) return <div className="box"><Blank icon={StackIcon} title="No submissions">Milestone submissions appear here.</Blank></div>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>Milestone</th>{showTeam && <th>Team</th>}<th>Status</th><th>Version</th><th>Score</th><th>Updated</th></tr></thead>
        <tbody>
          {items.map((s) => (
            <tr key={s._id}>
              <td><Link to={`/submissions/${s._id}`} className="bold">{s.milestone?.title}</Link></td>
              {showTeam && <td><Link to={`/teams/${s.team?.slug}`}>{s.team?.name}</Link></td>}
              <td><StatusLabel map={SUB_STATUS} value={s.status} /> {s.isLate && <Label color="red">late</Label>}</td>
              <td className="mono">v{s.version}</td>
              <td>{s.evaluation?.total != null ? <b>{s.evaluation.total}/{s.evaluation.maxTotal}</b> : s.resultsHidden ? <span className="muted small">awaiting publish</span> : <span className="muted">—</span>}</td>
              <td className="muted small">{timeAgo(s.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

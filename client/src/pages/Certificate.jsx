import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon, DownloadIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { Spinner, ErrorBox } from '../components/ui';
import { fmtDate } from '../lib/utils';

export default function Certificate() {
  const { slug } = useParams();
  const { config } = useAuth();
  const { data: team, error: e1 } = useFetch(`/teams/${slug}`);
  const { data, loading, error } = useFetch(team ? `/teams/${team._id}/certificate` : null);
  if (e1 || error) return <div className="container"><ErrorBox error={e1 || error} /></div>;
  if (!team || loading || !data) return <Spinner />;
  return (
    <div className="container">
      <div className="row between mb-3 no-print">
        <Link to={`/teams/${slug}`} className="row"><ArrowLeftIcon /> Back to {team.name}</Link>
        <button className="btn btn-primary" onClick={() => window.print()}><DownloadIcon /> Print / Save as PDF</button>
      </div>
      {data.recipients.map((r) => (
        <div key={r._id} className="cert">
          <div className="row between">
            <span className="meta">{config.siteName || 'ProjectHub'} · {data.team.batch?.name || data.team.batch?.code || ''}</span>
            <span className="meta" style={{ background: 'var(--accent)', color: 'var(--bg)', padding: '2px 8px' }}>{data.certId}</span>
          </div>
          <div>
            <div className="big">Certificate<br />of {data.kind}</div>
            <div className="meta mt-3">This certifies that</div>
            <div className="mt-2"><span className="name">{r.name}</span></div>
            <p className="mt-3" style={{ fontSize: 18, fontWeight: 600, maxWidth: 680 }}>
              {data.kind === 'Completion' ? 'successfully completed' : 'actively participated in'} the project <b>“{data.team.project || data.team.name}”</b> as part of team <b>{data.team.name}</b>
              {data.team.problem && <> solving <b>{data.team.problem.code} · {data.team.problem.title}</b></>}.
            </p>
          </div>
          <div className="row between" style={{ alignItems: 'flex-end' }}>
            <div><div style={{ borderTop: '2px solid var(--border)', width: 220, paddingTop: 6 }} className="meta">{data.team.guide || 'Project guide'}<br />Guide</div></div>
            <div className="meta" style={{ textAlign: 'right' }}>Issued {fmtDate(data.issuedAt)}<br />Verify ID {data.certId}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

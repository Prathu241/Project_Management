import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useToast } from '../lib/toast';

const VERDICT = { high: ['var(--red)', 'High overlap — review carefully'], medium: ['var(--yellow)', 'Some overlap'], low: ['var(--green)', 'Looks original'] };

export default function Similarity({ submissionId }) {
  const toast = useToast();
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { setR((await api.get(`/submissions/${submissionId}/similarity`)).data); } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); }
  };
  return (
    <div className="box mt-3">
      <div className="box-header"><h4 className="row"><SearchIcon size={15} /> Similarity check</h4><button className="btn btn-sm" disabled={busy} onClick={run}>{busy ? 'Scanning…' : r ? 'Re-run' : 'Run check'}</button></div>
      <div className="box-body">
        {!r ? <div className="small muted">Compares this submission’s text against every other team’s submission for the same milestone (3-word shingles, Jaccard similarity).</div> : (
          <>
            <div className="flash" style={{ background: VERDICT[r.verdict][0], marginBottom: 12 }}><b>{VERDICT[r.verdict][1]}</b></div>
            <div className="small muted mb-2">{r.words} phrases · compared with {r.compared} submissions</div>
            {r.matches.slice(0, 5).map((m) => (
              <div key={m.submission} className="mb-2">
                <div className="row between small"><Link to={`/submissions/${m.submission}`} className="bold">{m.team?.name}</Link><b>{m.score}%</b></div>
                <div className="sim-meter"><span style={{ width: `${Math.min(100, m.score)}%`, background: m.score >= 40 ? 'var(--red)' : m.score >= 15 ? 'var(--yellow)' : 'var(--green)' }} /></div>
                {m.shared.length > 0 && <div className="small muted mt-1">“{m.shared.slice(0, 3).join('” · “')}”</div>}
              </div>
            ))}
            {r.sharedLinks.length > 0 && <div className="flash warn small">Same links as: {r.sharedLinks.join(', ')}</div>}
          </>
        )}
      </div>
    </div>
  );
}

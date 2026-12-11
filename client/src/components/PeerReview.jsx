import { useState } from 'react';
import { PeopleIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { useToast } from '../lib/toast';
import { confetti } from '../lib/confetti';
import { Avatar, Modal, Spinner, Blank } from './ui';

const LABEL = { technical: 'Technical', communication: 'Communication', reliability: 'Reliability', teamwork: 'Teamwork' };

function Scale({ value, onChange }) {
  return (
    <div className="pill-tabs">
      {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={value === n ? 'on' : ''} onClick={() => onChange(n)}>{n}</button>)}
    </div>
  );
}

export function PeerReviewModal({ milestone, onClose }) {
  const toast = useToast();
  const { data, loading, reload } = useFetch(`/peer-reviews/milestone/${milestone._id}`);
  const [cur, setCur] = useState(null);
  const [f, setF] = useState({ ratings: {}, comment: '' });
  const pick = (t) => { setCur(t); setF({ ratings: { ...(t.review?.ratings || {}) }, comment: t.review?.comment || '' }); };
  const save = async () => {
    try {
      await api.post('/peer-reviews', { milestone: milestone._id, reviewee: cur._id, ...f });
      toast(`Review for ${cur.name} saved (anonymous to them)`);
      const left = data.teammates.filter((t) => !t.review && t._id !== cur._id).length;
      if (!left) confetti({ count: 80 });
      setCur(null);
      reload();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  const complete = data?.criteria?.every((c) => f.ratings[c] >= 1);
  return (
    <Modal size="lg" title={`360° peer review · ${milestone.title}`} onClose={onClose} footer={cur ? <><button className="btn" onClick={() => setCur(null)}>Back</button><button className="btn btn-primary" disabled={!complete} onClick={save}>Save review</button></> : <button className="btn" onClick={onClose}>Done</button>}>
      {loading ? <Spinner /> : !cur ? (
        <>
          <div className="flash info">Rate each teammate 1–5. Guides only see anonymous averages — be honest, be kind.</div>
          {!data.teammates.length && <Blank icon={PeopleIcon}>No teammates to review.</Blank>}
          <div className="box">
            {data.teammates.map((t) => (
              <div key={t._id} className="box-row clickable" onClick={() => pick(t)}>
                <Avatar user={t} size={32} /><b className="grow">{t.name}</b>
                {t.review ? <span className="Label green">reviewed</span> : <span className="Label yellow">pending</span>}
                <button className="btn btn-sm">{t.review ? 'Edit' : 'Review'}</button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="row mb-3"><Avatar user={cur} size={40} /><h3 style={{ margin: 0 }}>{cur.name}</h3></div>
          {data.criteria.map((c) => (
            <div key={c} className="row between mb-2" style={{ padding: '8px 0', borderBottom: '2px solid var(--border)' }}>
              <b>{LABEL[c] || c}</b><Scale value={f.ratings[c]} onChange={(v) => setF({ ...f, ratings: { ...f.ratings, [c]: v } })} />
            </div>
          ))}
          <div className="field mt-3"><label>Comment (optional)</label><textarea maxLength={1000} value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} placeholder="One thing they did great, one thing to improve" /></div>
        </>
      )}
    </Modal>
  );
}

export function PeerSummary({ teamId }) {
  const { data, loading, error } = useFetch(`/peer-reviews/team/${teamId}`);
  if (loading) return <Spinner />;
  if (error || !data) return null;
  const color = (v) => (v == null ? 'var(--bg-muted)' : v >= 4 ? 'var(--success-muted)' : v >= 3 ? 'var(--attention-muted)' : 'var(--danger-muted)');
  return (
    <div className="box mt-3">
      <div className="box-header"><h4>360° peer feedback (anonymous)</h4><span className="Label">{data.submitted}/{data.expected} reviews in</span></div>
      <div className="table-wrap" style={{ border: 0, boxShadow: 'none' }}>
        <table className="table">
          <thead><tr><th>Member</th>{data.criteria.map((c) => <th key={c}>{LABEL[c] || c}</th>)}<th>Overall</th><th>Reviews</th></tr></thead>
          <tbody>
            {data.summary.map((s) => (
              <tr key={s.member._id}>
                <td><div className="row"><Avatar user={s.member} size={24} /><b>{s.member.name}</b></div>
                  {s.comments.length > 0 && <div className="small muted mt-1">“{s.comments.slice(0, 2).join('” · “')}”</div>}</td>
                {data.criteria.map((c) => <td key={c}><span className="Label" style={{ background: color(s.avg[c]), color: 'var(--fg)' }}>{s.avg[c] ?? '—'}</span></td>)}
                <td><b style={{ fontSize: 18 }}>{s.overall ?? '—'}</b></td>
                <td>{s.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

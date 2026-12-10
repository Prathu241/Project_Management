import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PeopleIcon, SearchIcon, LinkExternalIcon } from '@primer/octicons-react';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { Spinner, Blank, AvatarStack, StatusLabel, HealthRing, HealthLabel, Avatar, ErrorBox } from '../components/ui';
import { AssignGuideModal, StatusModal } from '../components/TeamAdmin';
import { TEAM_STATUS, isAdmin, fmtDate } from '../lib/utils';

export default function TeamsList() {
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const status = sp.get('status') || '';
  const guide = sp.get('guide') || '';
  const batch = sp.get('batch') || '';
  const [q, setQ] = useState('');
  const { data: batches } = useFetch(isAdmin(user) ? '/batches' : null, { initial: [] });
  const { data, loading, error, reload } = useFetch('/teams', { params: { status, guide, batch, health: true }, initial: [] });
  const [assign, setAssign] = useState(null);
  const [statusModal, setStatusModal] = useState(null);
  const setParam = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n); };
  const list = (data || []).filter((t) => !q || `${t.name} ${t.project?.title} ${t.lead?.name}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="container">
      <div className="page-head">
        <div><h1><PeopleIcon size={24} /> {user.role === 'guide' ? 'My teams' : 'Teams'}</h1><div className="sub">{list.length} teams</div></div>
      </div>
      <div className="subnav">
        <div className="row grow" style={{ maxWidth: 360, position: 'relative' }}>
          <input placeholder="Filter teams…" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 30 }} />
          <span style={{ position: 'absolute', left: 9, top: 7, color: 'var(--fg-muted)' }}><SearchIcon size={14} /></span>
        </div>
        <div className="pill-tabs">
          {['', 'pending', 'approved', 'rejected', 'completed'].map((s) => <button key={s} className={status === s ? 'on' : ''} onClick={() => setParam('status', s)}>{s || 'All'}</button>)}
        </div>
        {isAdmin(user) && (
          <>
            <select style={{ width: 'auto' }} value={batch} onChange={(e) => setParam('batch', e.target.value)}><option value="">All batches</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}</select>
            <label className="check small"><input type="checkbox" checked={guide === 'none'} onChange={(e) => setParam('guide', e.target.checked ? 'none' : '')} /> Without guide</label>
          </>
        )}
      </div>
      <ErrorBox error={error} />
      {loading ? <Spinner /> : !list.length ? <div className="box"><Blank icon={PeopleIcon} title="No teams">Nothing matches these filters.</Blank></div> : (
        <div className="box">
          {list.map((t) => (
            <div key={t._id} className="box-row" style={{ alignItems: 'flex-start' }}>
              <HealthRing health={t.health} size={44} />
              <div className="grow">
                <div className="row wrap">
                  <Link to={`/teams/${t.slug}`} className="bold" style={{ fontSize: 16 }}>{t.name}</Link>
                  <StatusLabel map={TEAM_STATUS} value={t.status} />
                  {t.status === 'approved' && <HealthLabel health={t.health} />}
                  <span className="Label">{t.batch?.code}</span>
                </div>
                <div className="muted small mt-1">{t.project?.title || 'No project title'} {t.problemStatement && <>· <b>{t.problemStatement.code}</b> {t.problemStatement.title}</>}</div>
                <div className="row wrap small muted mt-1">
                  <AvatarStack users={t.members} />
                  <span>{t.members.length} members · lead <Link to={`/u/${t.lead?.username}`}>{t.lead?.name}</Link></span>
                  <span>· guide {t.guide ? <Link to={`/u/${t.guide.username}`}>{t.guide.name}</Link> : <span className="prio-high">unassigned</span>}</span>
                  <span>· created {fmtDate(t.createdAt)}</span>
                  {t.project?.repoUrl && <a href={t.project.repoUrl} target="_blank" rel="noreferrer" className="row"><LinkExternalIcon size={12} /> repo</a>}
                </div>
              </div>
              {isAdmin(user) && (
                <div className="row wrap" style={{ justifyContent: 'flex-end' }}>
                  {t.status === 'pending' && <><button className="btn btn-sm btn-primary" onClick={() => setStatusModal({ team: t, status: 'approved' })}>Approve</button><button className="btn btn-sm btn-danger" onClick={() => setStatusModal({ team: t, status: 'rejected' })}>Reject</button></>}
                  <button className="btn btn-sm" onClick={() => setAssign(t)}>{t.guide ? <><Avatar user={t.guide} size={16} /> Change guide</> : 'Assign guide'}</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {assign && <AssignGuideModal team={assign} onClose={() => setAssign(null)} onDone={reload} />}
      {statusModal && <StatusModal {...statusModal} onClose={() => setStatusModal(null)} onDone={reload} />}
    </div>
  );
}

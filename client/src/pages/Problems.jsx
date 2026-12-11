import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LightBulbIcon, PlusIcon, SearchIcon, PencilIcon, TrashIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { Spinner, Blank, Label, Modal, Field, ChipInput, Markdown, StatusLabel } from '../components/ui';
import { isAdmin, TEAM_STATUS, DOMAIN_COLORS } from '../lib/utils';

const DIFF = { easy: 'green', medium: 'yellow', hard: 'red' };

function ProblemForm({ initial, domains, batches, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({ code: '', title: '', description: '', domain: 'Other', sdg: '', difficulty: 'medium', tags: [], expectedOutcome: '', maxTeams: 3, isActive: true, ...initial, batch: initial?.batch || '' });
  const save = async () => {
    try {
      const { data } = initial?._id ? await api.patch(`/problems/${initial._id}`, f) : await api.post('/problems', f);
      toast('Problem statement saved');
      onSaved(data);
      onClose();
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <Modal size="lg" title={initial?._id ? `Edit ${initial.code}` : 'New problem statement'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={!f.title || !f.description}>Save</button></>}>
      <div className="grid grid-3" style={{ gap: 12 }}>
        <Field label="Code" hint="Auto if empty"><input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="PS009" /></Field>
        <div style={{ gridColumn: 'span 2' }}><Field label="Title *"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field></div>
      </div>
      <Field label="Description *"><textarea rows={6} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <Field label="Expected outcome"><textarea rows={2} style={{ minHeight: 60 }} value={f.expectedOutcome} onChange={(e) => setF({ ...f, expectedOutcome: e.target.value })} /></Field>
      <div className="grid grid-4" style={{ gap: 12 }}>
        <Field label="Domain"><select value={f.domain} onChange={(e) => setF({ ...f, domain: e.target.value })}>{domains.map((d) => <option key={d}>{d}</option>)}</select></Field>
        <Field label="Difficulty"><select value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value })}>{Object.keys(DIFF).map((d) => <option key={d}>{d}</option>)}</select></Field>
        <Field label="Max teams"><input type="number" min="1" value={f.maxTeams} onChange={(e) => setF({ ...f, maxTeams: Number(e.target.value) })} /></Field>
        <Field label="SDG"><input value={f.sdg} onChange={(e) => setF({ ...f, sdg: e.target.value })} placeholder="SDG 3" /></Field>
      </div>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <Field label="Batch"><select value={f.batch} onChange={(e) => setF({ ...f, batch: e.target.value })}><option value="">All batches</option>{batches.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}</select></Field>
        <Field label="Tags"><ChipInput value={f.tags} onChange={(v) => setF({ ...f, tags: v })} /></Field>
      </div>
      <label className="check"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Active (visible to students)</label>
    </Modal>
  );
}

function ProblemDetail({ id, onClose }) {
  const { data: p } = useFetch(`/problems/${id}`);
  return (
    <Modal size="lg" title={p ? `${p.code} · ${p.title}` : 'Loading…'} onClose={onClose}>
      {!p ? <Spinner /> : (
        <>
          <div className="row wrap mb-3"><Label color="blue">{p.domain}</Label><Label color={DIFF[p.difficulty]}>{p.difficulty}</Label>{p.sdg && <Label color="purple">{p.sdg}</Label>}<span className="small muted">{p.teamsTaken}/{p.maxTeams} teams</span></div>
          <Markdown>{p.description}</Markdown>
          {p.expectedOutcome && <><h4 className="mt-3">Expected outcome</h4><p>{p.expectedOutcome}</p></>}
          {p.tags?.length > 0 && <div className="row wrap mt-2">{p.tags.map((t) => <span key={t} className="topic">{t}</span>)}</div>}
          <h4 className="mt-4">Teams working on this</h4>
          {!p.teams.length ? <span className="muted">No teams yet — be the first!</span> : p.teams.map((t) => <div key={t._id} className="row mb-2"><Link to={`/teams/${t.slug}`} className="bold">{t.name}</Link><StatusLabel map={TEAM_STATUS} value={t.status} /><span className="small muted">{t.project?.title} · lead {t.lead?.name}</span></div>)}
        </>
      )}
    </Modal>
  );
}

export default function Problems() {
  const { user } = useAuth();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState('');
  const [domain, setDomain] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const { data, loading, reload } = useFetch('/problems', { params: { domain, available: onlyOpen || undefined }, initial: [] });
  const { data: domains } = useFetch('/problems/domains', { initial: [] });
  const { data: batches } = useFetch(isAdmin(user) ? '/batches' : null, { initial: [] });
  const [edit, setEdit] = useState(null);
  const openId = sp.get('open');
  useEffect(() => { if (sp.get('new') && isAdmin(user)) setEdit({}); }, [sp, user]);
  const list = data.filter((p) => !q || `${p.code} ${p.title} ${p.description} ${p.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase()));
  const del = async (p) => { if (!window.confirm(`Delete ${p.code}?`)) return; try { await api.delete(`/problems/${p._id}`); reload(); } catch (e) { toast(errMsg(e), 'error'); } };
  const clear = () => { const n = new URLSearchParams(sp); n.delete('open'); n.delete('new'); setSp(n, { replace: true }); };

  return (
    <div className="container">
      <div className="page-head">
        <div><h1><LightBulbIcon size={24} /> Problem statements</h1><div className="sub">Real societal challenges. Each statement can be taken by a limited number of teams.</div></div>
        {isAdmin(user) && <button className="btn btn-primary" onClick={() => setEdit({})}><PlusIcon /> New statement</button>}
      </div>
      <div className="subnav">
        <div className="row" style={{ position: 'relative', width: 320 }}>
          <input placeholder="Search problems…" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 30 }} />
          <span style={{ position: 'absolute', left: 9, top: 7, color: 'var(--fg-muted)' }}><SearchIcon size={14} /></span>
        </div>
        <select style={{ width: 'auto' }} value={domain} onChange={(e) => setDomain(e.target.value)}><option value="">All domains</option>{domains.map((d) => <option key={d}>{d}</option>)}</select>
        <label className="check small"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> Only with free slots</label>
      </div>
      {loading ? <Spinner /> : !list.length ? <div className="box"><Blank icon={LightBulbIcon} title="No problem statements" /></div> : (
        <div className="grid grid-3">
          {list.map((p, i) => {
            const full = p.teamsTaken >= p.maxTeams;
            return (
              <div key={p._id} className="card hover col" style={{ opacity: p.isActive ? 1 : 0.6 }}>
                <div className="row between">
                  <span className="mono muted">{p.code}</span>
                  <div className="row">
                    {!p.isActive && <Label>inactive</Label>}
                    <Label color={full ? 'red' : 'green'}>{full ? 'full' : `${p.maxTeams - p.teamsTaken} slot${p.maxTeams - p.teamsTaken > 1 ? 's' : ''} left`}</Label>
                  </div>
                </div>
                <a href="#" onClick={(e) => { e.preventDefault(); setSp({ open: p._id }); }} className="bold" style={{ fontSize: 16 }}>{p.title}</a>
                <p className="small muted grow" style={{ margin: 0 }}>{p.description.length > 150 ? `${p.description.slice(0, 150)}…` : p.description}</p>
                <div className="row wrap small">
                  <span className="row" style={{ gap: 4 }}><span className="lang-dot" style={{ background: DOMAIN_COLORS[domains.indexOf(p.domain) % DOMAIN_COLORS.length] || DOMAIN_COLORS[i % 8] }} />{p.domain}</span>
                  <Label color={DIFF[p.difficulty]}>{p.difficulty}</Label>
                  {p.sdg && <span className="muted">{p.sdg}</span>}
                  <span className="grow" />
                  {isAdmin(user) && <><button className="btn btn-xs btn-invisible" onClick={() => setEdit(p)}><PencilIcon size={12} /></button><button className="btn btn-xs btn-invisible" onClick={() => del(p)}><TrashIcon size={12} /></button></>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {openId && <ProblemDetail id={openId} onClose={clear} />}
      {edit && <ProblemForm initial={edit} domains={domains} batches={batches} onClose={() => { setEdit(null); clear(); }} onSaved={reload} />}
    </div>
  );
}

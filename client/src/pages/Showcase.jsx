import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MarkGithubIcon, LinkExternalIcon } from '@primer/octicons-react';
import { api, errMsg } from '../lib/api';
import { Spinner } from '../components/ui';
import { DOMAIN_COLORS } from '../lib/utils';

export default function Showcase() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => { api.get('/public/showcase').then((r) => setD(r.data)).catch((e) => setErr(errMsg(e))); }, []);
  if (err) return <div className="auth-wrap"><div className="auth-card"><h2>Showcase unavailable</h2><p>{err}</p><Link to="/login" className="btn">Sign in</Link></div></div>;
  if (!d) return <Spinner />;
  const domains = [...new Set(d.projects.map((p) => p.problem?.domain).filter(Boolean))];
  const list = d.projects.filter((p) => !q || `${p.title} ${p.name} ${p.problem?.domain} ${p.techStack?.join(' ')}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div style={{ minHeight: '100vh' }}>
      <div className="showcase-hero">
        <div className="container">
          <div className="row between"><span className="row bold" style={{ fontFamily: 'Archivo Black', fontSize: 20 }}><img src="/logo.svg" width="36" height="36" alt="" style={{ border: '3px solid #000' }} /> {d.siteName}</span><Link to="/login" className="btn">Sign in →</Link></div>
          <h1 className="mt-4">Student projects<br /><span className="hero-gradient">solving real problems.</span></h1>
          <div className="grid grid-4 mt-4" style={{ maxWidth: 900 }}>
            {[['Teams', d.stats.teams], ['Students', d.stats.students], ['Work updates', d.stats.updates], ['Tasks shipped', d.stats.tasksDone]].map(([k, v]) => <div key={k} className="stat"><div className="k">{k}</div><div className="v">{v}</div></div>)}
          </div>
        </div>
      </div>
      <div className="marquee"><span>{domains.concat(domains).join('  ✦  ')}  ✦  BUILT BY STUDENTS  ✦  SHIPPED WITH {d.siteName.toUpperCase()}</span></div>
      <div className="container" style={{ padding: '32px 24px 80px' }}>
        <input className="mb-3" style={{ maxWidth: 420 }} placeholder="Search projects, domains, tech…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="grid grid-3">
          {list.map((p) => (
            <div key={p.slug} className="card hover col">
              <div className="row between"><span className="Label" style={{ background: DOMAIN_COLORS[domains.indexOf(p.problem?.domain) % DOMAIN_COLORS.length], color: '#000', borderColor: '#000' }}>{p.problem?.domain || 'Open'}</span><span className={`Label ${p.status === 'completed' ? 'purple' : 'green'}`}>{p.status}</span></div>
              <h3 className="mt-2" style={{ margin: 0 }}>{p.title || p.name}</h3>
              <div className="small muted">Team {p.name}{p.batch && ` · ${p.batch}`}{p.guide && ` · guided by ${p.guide}`}</div>
              <p className="small" style={{ flex: 1 }}>{(p.abstract || p.problem?.title || '').slice(0, 220)}{p.abstract?.length > 220 && '…'}</p>
              <div className="row wrap">{p.techStack?.slice(0, 5).map((t) => <span key={t} className="topic">{t}</span>)}</div>
              <div className="row between mt-2">
                <span className="avatar-stack">{p.members.map((m, j) => <span key={j} className="avatar" title={m.name} style={{ width: 28, height: 28, fontSize: 11, background: m.avatarColor }}>{m.name.split(' ').map((x) => x[0]).join('').slice(0, 2)}</span>)}</span>
                <span className="row">{p.repoUrl && <a className="btn btn-sm" href={p.repoUrl} target="_blank" rel="noreferrer"><MarkGithubIcon /></a>}{p.demoUrl && <a className="btn btn-sm btn-primary" href={p.demoUrl} target="_blank" rel="noreferrer"><LinkExternalIcon /> Demo</a>}</span>
              </div>
            </div>
          ))}
        </div>
        {!list.length && <div className="blankslate">No projects match.</div>}
      </div>
    </div>
  );
}

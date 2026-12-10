import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SearchIcon, PeopleIcon, PersonIcon, IssueOpenedIcon, LightBulbIcon, ArrowRightIcon, SunIcon } from '@primer/octicons-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { navFor } from './nav';
import { applyTheme, getTheme } from '../lib/theme';

export default function CommandPalette({ onClose }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [sel, setSel] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => {
    if (q.trim().length < 2) return setRes(null);
    const t = setTimeout(() => api.get('/search', { params: { q } }).then((r) => setRes(r.data)).catch(() => {}), 180);
    return () => clearTimeout(t);
  }, [q]);

  const options = useMemo(() => {
    const ql = q.toLowerCase();
    const pages = navFor(user).flatMap((s) => s.items).filter((i) => i.label.toLowerCase().includes(ql)).map((i) => ({ group: 'Pages', icon: i.icon, label: i.label, go: i.to }));
    const actions = [
      { group: 'Actions', icon: SunIcon, label: 'Toggle dark / light theme', run: () => applyTheme(getTheme() === 'dark' ? 'light' : 'dark') },
      ...(user.role === 'team_lead' || user.role === 'member' ? [{ group: 'Actions', icon: ArrowRightIcon, label: 'Post a work update', go: '/updates?new=1' }] : []),
    ].filter((a) => a.label.toLowerCase().includes(ql));
    const found = res ? [
      ...res.teams.map((t) => ({ group: 'Teams', icon: PeopleIcon, label: t.name, hint: t.project?.title, go: `/teams/${t.slug}` })),
      ...res.users.map((u) => ({ group: 'People', icon: PersonIcon, label: u.name, hint: `@${u.username}`, go: `/u/${u.username}` })),
      ...res.tasks.map((t) => ({ group: 'Tasks', icon: IssueOpenedIcon, label: `#${t.number} ${t.title}`, hint: t.team?.name, go: `/teams/${t.team?.slug}/board?task=${t._id}` })),
      ...res.problems.map((p) => ({ group: 'Problem statements', icon: LightBulbIcon, label: `${p.code} · ${p.title}`, hint: p.domain, go: `/problems?open=${p._id}` })),
    ] : [];
    return [...found, ...pages, ...actions].slice(0, 30);
  }, [q, res, user]);

  useEffect(() => setSel(0), [options.length]);

  const choose = (o) => {
    if (!o) return;
    if (o.run) o.run();
    if (o.go) nav(o.go);
    onClose();
  };

  let lastGroup = null;
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette">
        <div className="row" style={{ paddingLeft: 16 }}>
          <SearchIcon />
          <input ref={inputRef} value={q} placeholder="Search teams, people, tasks, problems or jump to a page…" onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, options.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              if (e.key === 'Enter') choose(options[sel]);
              if (e.key === 'Escape') onClose();
            }} />
        </div>
        <div className="results">
          {!options.length && <div className="blankslate small">No results for “{q}”</div>}
          {options.map((o, i) => {
            const head = o.group !== lastGroup ? <div className="group">{o.group}</div> : null;
            lastGroup = o.group;
            const Icon = o.icon;
            return (
              <div key={`${o.group}${o.label}${i}`}>
                {head}
                <div className={`opt ${i === sel ? 'sel' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => choose(o)}>
                  <Icon /> <span className="truncate">{o.label}</span> {o.hint && <span className="muted small truncate">{o.hint}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="foot"><span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div>
      </div>
    </div>
  );
}

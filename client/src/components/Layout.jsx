import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BellIcon, SearchIcon, PlusIcon, ThreeBarsIcon, SunIcon, MoonIcon, SignOutIcon, PersonIcon, GearIcon, TriangleDownIcon } from '@primer/octicons-react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { demoMode } from '../lib/demo';
import { getSocket, closeSocket } from '../lib/socket';
import { applyTheme, getTheme } from '../lib/theme';
import { useToast } from '../lib/toast';
import { timeAgo, ROLE_LABEL, isAdmin, isStudent } from '../lib/utils';
import { navFor } from './nav';
import CommandPalette from './CommandPalette';
import FocusTimer from './FocusTimer';
import Shortcuts from './Shortcuts';
import { Avatar } from './ui';

function useClickAway(ref, cb) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && cb();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, cb]);
}

function Dropdown({ button, children, className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickAway(ref, close);
  return (
    <div className="dropdown" ref={ref}>
      {button(() => setOpen((o) => !o))}
      {open && <div className={`menu ${className}`} onClick={(e) => e.target.closest('a,button.item') && close()}>{children}</div>}
    </div>
  );
}

function Notifications() {
  const [data, setData] = useState({ items: [], unread: 0 });
  const toast = useToast();
  const load = useCallback(() => api.get('/notifications', { params: { limit: 15 } }).then((r) => setData(r.data)).catch(() => {}), []);
  useEffect(() => {
    load();
    const s = getSocket();
    const onN = (n) => {
      setData((d) => ({ items: [n, ...d.items].slice(0, 15), unread: d.unread + 1 }));
      toast(n.title, 'info');
    };
    s?.on('notification', onN);
    const iv = setInterval(load, 60000);
    return () => { s?.off('notification', onN); clearInterval(iv); };
  }, [load, toast]);
  const readAll = async () => { await api.post('/notifications/read-all'); load(); };
  const open = (n) => !n.read && api.post(`/notifications/${n._id}/read`).then(load);

  return (
    <Dropdown className="notif-panel" button={(t) => (
      <button className="icon-btn" onClick={t} aria-label="Notifications"><BellIcon />{data.unread > 0 && <span className="dot">{data.unread > 99 ? '99+' : data.unread}</span>}</button>
    )}>
      <div className="row between" style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-muted)' }}>
        <b>Notifications</b>
        <button className="btn btn-invisible btn-xs" onClick={readAll}>Mark all read</button>
      </div>
      {!data.items.length && <div className="blankslate small">You're all caught up.</div>}
      {data.items.map((n) => (
        <Link key={n._id} to={n.link || '/notifications'} className={`notif ${n.read ? '' : 'unread'}`} onClick={() => open(n)}>
          <span className="dot" style={{ background: n.read ? 'transparent' : 'var(--accent)', marginTop: 7 }} />
          <div className="grow">
            <div className="bold small">{n.title}</div>
            {n.message && <div className="small muted truncate">{n.message}</div>}
            <div className="small subtle">{timeAgo(n.createdAt)}</div>
          </div>
        </Link>
      ))}
      <Link to="/notifications" className="item center" style={{ justifyContent: 'center', padding: 10 }}>View all</Link>
    </Dropdown>
  );
}

export default function Layout() {
  const { user, signOut, config } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [palette, setPalette] = useState(false);
  const [side, setSide] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState(getTheme());

  useEffect(() => {
    const k = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); }
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) { e.preventDefault(); setPalette(true); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => setSide(false), [loc.pathname]);
  useEffect(() => {
    if (!side) return undefined;
    const closeOnEscape = (e) => { if (e.key === 'Escape') setSide(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [side]);

  const toggleTheme = () => { const t = theme === 'dark' ? 'light' : 'dark'; applyTheme(t); setTheme(t); };
  const logout = () => { closeSocket(); signOut(); nav('/login'); };

  return (
    <div className={`app ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {config.banner && <div className="banner">{config.banner}</div>}
      <header className="header">
        <button className="icon-btn mobile-only" onClick={() => setSide((s) => !s)} aria-label="Open navigation" aria-expanded={side} aria-controls="primary-navigation"><ThreeBarsIcon /></button>
        <button className="icon-btn desktop-only" onClick={() => setSidebarCollapsed((s) => !s)} aria-label={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'} aria-expanded={!sidebarCollapsed} aria-controls="primary-navigation"><ThreeBarsIcon /></button>
        <Link to="/" className="brand"><img src="/logo.svg" alt="" /><span className="hide-mobile">{config.siteName || 'ProjectHub'}</span></Link>
        <span className="muted hide-mobile">/</span>
        <span className="crumb hide-mobile">{ROLE_LABEL[user.role]}</span>
        <div className="spacer" />
        <button className="search-trigger" onClick={() => setPalette(true)} aria-label="Search"><SearchIcon /> <span>Type <kbd>/</kbd> to search</span> <kbd>⌘K</kbd></button>
        {(isAdmin(user) || isStudent(user) || user.role === 'guide') && (
          <Dropdown button={(t) => <button className="icon-btn" style={{ width: 'auto', padding: '0 8px', gap: 4 }} onClick={t} aria-label="Create"><PlusIcon /><TriangleDownIcon size={12} /></button>}>
            {isStudent(user) && <Link className="item" to="/updates?new=1">New work update</Link>}
            {user.role === 'team_lead' && !user.team && <Link className="item" to="/team">Create team</Link>}
            {user.role === 'member' && !user.team && <Link className="item" to="/team">Join a team</Link>}
            {user.team && <Link className="item" to="/team/board?new=1">New task</Link>}
            {['guide', 'team_lead', 'admin', 'super_admin'].includes(user.role) && <Link className="item" to="/meetings?new=1">Schedule meeting</Link>}
            {(isAdmin(user) || user.role === 'guide') && <Link className="item" to="/announcements?new=1">New announcement</Link>}
            {isAdmin(user) && <><div className="divider" />
              <Link className="item" to="/problems?new=1">New problem statement</Link>
              <Link className="item" to="/milestones?new=1">New milestone</Link>
              <Link className="item" to="/admin/users?new=1">New user</Link></>}
          </Dropdown>
        )}
        <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme" title="Toggle theme">{theme === 'dark' ? <SunIcon /> : <MoonIcon />}</button>
        <Notifications />
        <Dropdown button={(t) => <button onClick={t} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }} aria-label="Account"><Avatar user={user} size={32} /></button>}>
          <div className="header-item"><b style={{ color: 'var(--fg)' }}>{user.username}</b><br />{user.name}</div>
          <div className="divider" />
          <Link className="item" to={`/u/${user.username}`}><PersonIcon /> Your profile</Link>
          <Link className="item" to="/settings"><GearIcon /> Settings</Link>
          <div className="divider" />
          <button className="item" onClick={logout}><SignOutIcon /> Sign out</button>
        </Dropdown>
      </header>
      {demoMode && <div className="flash info" role="status" style={{ margin: 0, borderLeft: 0, borderRight: 0 }}>Demo preview · read-only · changes are not saved</div>}
      <div className="body">
        <aside id="primary-navigation" className={`sidebar ${side ? 'open' : ''}`} aria-label="Primary navigation">
          {navFor(user, config).map((s, i) => (
            <div key={i}>
              {s.title && <div className="section">{s.title}</div>}
              {s.items.map((it) => (
                <NavLink key={it.to} to={it.to} end={it.end || it.to === '/team'} title={sidebarCollapsed ? it.label : undefined} aria-label={it.label} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <it.icon /> <span>{it.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
          <div className="section mt-3 small subtle" style={{ fontWeight: 400 }}><kbd>⌘</kbd> <kbd>K</kbd> palette · <kbd>?</kbd> shortcuts</div>
        </aside>
        {side && <button className="sidebar-backdrop" onClick={() => setSide(false)} aria-label="Close navigation" />}
        <main className="main"><Outlet /></main>
      </div>
      {palette && <CommandPalette onClose={() => setPalette(false)} />}
      <Shortcuts />
      {isStudent(user) && user.team && <FocusTimer />}
    </div>
  );
}

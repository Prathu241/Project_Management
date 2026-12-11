import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { XIcon } from '@primer/octicons-react';
import { initials, ROLE_COLOR, ROLE_LABEL, HEALTH, AVATAR_COLORS, label } from '../lib/utils';

export function Avatar({ user, size = 20, title }) {
  if (!user) return null;
  const color = AVATAR_COLORS.includes(user.avatarColor) ? user.avatarColor : null;
  return (
    <span className="avatar" title={title || user.name} style={{ width: size, height: size, fontSize: Math.max(9, size * 0.4), background: color || 'var(--accent-muted)', color: color ? 'var(--accent-contrast)' : 'var(--accent)' }}>
      {initials(user.name)}
    </span>
  );
}

export function AvatarStack({ users = [], size = 20, max = 5 }) {
  return (
    <span className="avatar-stack">
      {users.slice(0, max).map((u) => <Avatar key={u._id} user={u} size={size} />)}
      {users.length > max && <span className="avatar" style={{ width: size, height: size, fontSize: 10, background: 'var(--bg-muted)', color: 'var(--fg)' }}>+{users.length - max}</span>}
    </span>
  );
}

export const UserLink = ({ user, avatar = true, size = 20 }) =>
  user ? (
    <Link to={`/u/${user.username}`} className="row" style={{ display: 'inline-flex', color: 'var(--fg)', fontWeight: 600, gap: 6 }}>
      {avatar && <Avatar user={user} size={size} />}
      <span>{user.name}</span>
    </Link>
  ) : <span className="muted">—</span>;

export const Label = ({ color, children, title }) => <span className={`Label ${color || ''}`} title={title}>{children}</span>;
export const RoleLabel = ({ role }) => <Label color={ROLE_COLOR[role]}>{ROLE_LABEL[role] || role}</Label>;
export const StatusLabel = ({ map, value }) => <Label color={map[value]}>{label(value)}</Label>;
export const Spinner = () => <div className="loading"><div className="spinner" /></div>;
export const Counter = ({ children }) => <span className="Counter">{children}</span>;

export function Blank({ icon: Icon, title, children, action }) {
  return (
    <div className="blankslate">
      {Icon && <Icon size={24} />}
      {title && <h3>{title}</h3>}
      {children && <p>{children}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Modal({ title, onClose, children, footer, size }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size || ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn btn-invisible btn-sm" onClick={onClose} aria-label="Close"><XIcon /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export const Field = ({ label: l, hint, children }) => (
  <div className="field">
    {l && <label>{l}</label>}
    {children}
    {hint && <span className="hint">{hint}</span>}
  </div>
);

export function ChipInput({ value = [], onChange, placeholder = 'Type and press Enter' }) {
  const [text, setText] = useState('');
  const add = () => {
    const v = text.trim().replace(/,$/, '');
    if (v && !value.includes(v)) onChange([...value, v]);
    setText('');
  };
  return (
    <div className="chip-input">
      {value.map((v) => (
        <span key={v} className="chip">{v}<button type="button" onClick={() => onChange(value.filter((x) => x !== v))}>×</button></span>
      ))}
      <input value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} onBlur={add}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
          if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
        }} />
    </div>
  );
}

export const Markdown = ({ children }) => (
  <div className="markdown">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: (p) => <a {...p} target="_blank" rel="noreferrer" /> }}>{children || ''}</ReactMarkdown>
  </div>
);

export function MarkdownEditor({ value, onChange, placeholder, rows = 6 }) {
  const [tab, setTab] = useState('write');
  return (
    <div className="box">
      <div className="box-header" style={{ padding: '4px 8px' }}>
        <div className="pill-tabs" style={{ border: 0, background: 'transparent' }}>
          <button type="button" className={tab === 'write' ? 'on' : ''} onClick={() => setTab('write')}>Write</button>
          <button type="button" className={tab === 'preview' ? 'on' : ''} onClick={() => setTab('preview')}>Preview</button>
        </div>
        <span className="small subtle hide-mobile">Markdown supported</span>
      </div>
      <div style={{ padding: 8 }}>
        {tab === 'write'
          ? <textarea value={value} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
          : <div style={{ minHeight: 100, padding: 8 }}>{value ? <Markdown>{value}</Markdown> : <span className="muted">Nothing to preview</span>}</div>}
      </div>
    </div>
  );
}

export function Progress({ parts }) {
  return <div className="progress">{parts.map((p, i) => <span key={i} title={p.title} style={{ width: `${p.value}%`, background: p.color }} />)}</div>;
}

export function HealthRing({ health, size = 56 }) {
  if (!health) return null;
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const color = HEALTH[health.label]?.color;
  return (
    <span className="ring" title={`Team health: ${health.score}/100 (${HEALTH[health.label]?.label})`}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--bg-muted)" strokeWidth="5" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="5" fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - health.score / 100)} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="val" style={{ fontSize: size * 0.28 }}>{health.score}</span>
    </span>
  );
}

export const HealthLabel = ({ health }) => health ? <Label color={{ healthy: 'green', at_risk: 'yellow', critical: 'red' }[health.label]}>{HEALTH[health.label].label} · {health.score}</Label> : null;

export function ErrorBox({ error }) {
  return error ? <div className="flash error">{error}</div> : null;
}

export function Confirm({ title, message, confirmText = 'Confirm', danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose} footer={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } }}>{confirmText}</button>
    </>}>
      <p>{message}</p>
    </Modal>
  );
}

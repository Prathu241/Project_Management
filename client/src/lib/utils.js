export const ROLE_LABEL = { super_admin: 'Super Admin', admin: 'Admin', guide: 'Guide', team_lead: 'Team Lead', member: 'Member' };
export const ROLE_COLOR = { super_admin: 'pink', admin: 'red', guide: 'purple', team_lead: 'blue', member: 'green' };
export const isAdmin = (u) => u && ['admin', 'super_admin'].includes(u.role);
export const isStudent = (u) => u && ['team_lead', 'member'].includes(u.role);

export function timeAgo(d) {
  if (!d) return '';
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  const fut = s < 0;
  const a = Math.abs(s);
  const fmt = (n, u) => (fut ? `in ${n} ${u}${n > 1 ? 's' : ''}` : `${n} ${u}${n > 1 ? 's' : ''} ago`);
  if (a < 60) return fut ? 'in a moment' : 'just now';
  if (a < 3600) return fmt(Math.floor(a / 60), 'minute');
  if (a < 86400) return fmt(Math.floor(a / 3600), 'hour');
  if (a < 86400 * 30) return fmt(Math.floor(a / 86400), 'day');
  return fmtDate(d);
}
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
export const toInputDateTime = (d) => {
  if (!d) return '';
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
};
export const daysLeft = (d) => Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
export const initials = (name = '?') => name.replace(/^(dr|prof|mr|ms|mrs)\.?\s+/i, '').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
export const fileSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`);

export const TEAM_STATUS = { pending: 'yellow', approved: 'green', rejected: 'red', completed: 'purple' };
export const SUB_STATUS = { submitted: 'blue', under_review: 'yellow', redo_requested: 'red', graded: 'purple' };
export const TASK_COLS = [
  { key: 'backlog', label: 'Backlog', color: 'var(--fg-subtle)' },
  { key: 'todo', label: 'Todo', color: 'var(--success)' },
  { key: 'in_progress', label: 'In Progress', color: 'var(--attention)' },
  { key: 'review', label: 'In Review', color: 'var(--accent)' },
  { key: 'done', label: 'Done', color: 'var(--done)' },
];
export const MOODS = { great: '🚀', good: '🙂', okay: '😐', stuck: '🧱' };
export const HEALTH = { healthy: { label: 'Healthy', color: 'var(--success)' }, at_risk: { label: 'At risk', color: 'var(--attention)' }, critical: { label: 'Critical', color: 'var(--danger)' } };
export const DOMAIN_COLORS = ['#ffe600', '#ff6ac1', '#00e5ff', '#00e676', '#b388ff', '#ff8a00', '#4d6bff', '#ff3d3d', '#c6ff00', '#ffab91', '#80d8ff', '#ea80fc', '#bdbdbd'];
export const BRUTAL = { yellow: '#ffe600', pink: '#ff6ac1', cyan: '#00e5ff', green: '#00e676', purple: '#b388ff', orange: '#ff8a00', blue: '#4d6bff', red: '#ff3d3d' };
export const label = (s = '') => s.replace(/_/g, ' ');

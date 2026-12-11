import { Link } from 'react-router-dom';
import { CalendarIcon, MilestoneIcon, IssueOpenedIcon, PulseIcon, PeopleIcon, CommentIcon, StackIcon, CheckIcon, GitCommitIcon } from '@primer/octicons-react';
import { Avatar, Blank } from './ui';
import { timeAgo, fmtDate, fmtDateTime, daysLeft } from '../lib/utils';

const ICONS = { task: IssueOpenedIcon, update: PulseIcon, team: PeopleIcon, comment: CommentIcon, submission: StackIcon, meeting: CalendarIcon, milestone: MilestoneIcon };

export function ActivityFeed({ items = [], empty = 'No activity yet' }) {
  if (!items.length) return <Blank icon={GitCommitIcon}>{empty}</Blank>;
  return (
    <div className="timeline">
      {items.map((a) => {
        const Icon = a.action?.endsWith('graded') || a.action?.endsWith('approved') ? CheckIcon : ICONS[a.action?.split('.')[0]] || GitCommitIcon;
        return (
          <div key={a._id} className="tl-item">
            <span className="tl-badge"><Icon size={12} /></span>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <Avatar user={a.actor} size={20} />
              <div className="grow small">
                <span>{a.message}</span>
                <div className="subtle">{timeAgo(a.createdAt)}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Upcoming({ milestones = [], meetings = [] }) {
  return (
    <div className="box">
      <div className="box-header"><h4>Upcoming</h4></div>
      {!milestones.length && !meetings.length && <Blank>Nothing scheduled</Blank>}
      {milestones.map((m) => {
        const d = daysLeft(m.dueDate);
        return (
          <Link to="/milestones" key={m._id} className="box-row" style={{ color: 'var(--fg)' }}>
            <MilestoneIcon />
            <div className="grow"><div className="bold small truncate">{m.title}</div><div className="small muted">Due {fmtDate(m.dueDate)}</div></div>
            <span className={`Label ${d < 0 ? 'red' : d <= 3 ? 'yellow' : ''}`}>{d < 0 ? 'overdue' : d === 0 ? 'today' : `${d}d`}</span>
          </Link>
        );
      })}
      {meetings.map((m) => (
        <Link to="/meetings" key={m._id} className="box-row" style={{ color: 'var(--fg)' }}>
          <CalendarIcon />
          <div className="grow"><div className="bold small truncate">{m.title}</div><div className="small muted">{m.team?.name} · {fmtDateTime(m.scheduledAt)}</div></div>
        </Link>
      ))}
    </div>
  );
}

import { useSearchParams } from 'react-router-dom';
import { CalendarIcon, DownloadIcon } from '@primer/octicons-react';
import { useAuth } from '../lib/auth';
import { useFetch } from '../lib/useFetch';
import { download } from '../lib/api';
import MeetingsList from '../components/MeetingsList';
import { isStudent } from '../lib/utils';

export default function Meetings() {
  const { user } = useAuth();
  const [sp] = useSearchParams();
  const { data: teams } = useFetch(!isStudent(user) ? '/teams' : null, { initial: [] });
  const teamId = isStudent(user) ? user.team?._id : undefined;
  if (isStudent(user) && !teamId) return <div className="container-md"><div className="flash warn">Join a team to see meetings.</div></div>;
  return (
    <div className="container-md">
      <div className="page-head">
        <div><h1><CalendarIcon size={24} /> Meetings</h1><div className="sub">Mentor syncs with agenda, minutes, action items and attendance.</div></div>
        {!isStudent(user) && <button className="btn" onClick={() => download('/analytics/export/attendance.csv', 'attendance.csv')}><DownloadIcon /> Attendance CSV</button>}
      </div>
      <MeetingsList teamId={teamId} teams={teams} autoNew={!!sp.get('new')} />
    </div>
  );
}

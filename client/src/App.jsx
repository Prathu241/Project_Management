import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import TeamsList from './pages/TeamsList';
import MyTeam from './pages/MyTeam';
import TeamPage from './pages/team/TeamPage';
import Problems from './pages/Problems';
import Updates from './pages/Updates';
import UpdateDetail from './pages/UpdateDetail';
import Milestones from './pages/Milestones';
import Submissions from './pages/Submissions';
import SubmissionDetail from './pages/SubmissionDetail';
import Reviews from './pages/Reviews';
import Meetings from './pages/Meetings';
import Announcements from './pages/Announcements';
import Leaderboard from './pages/Leaderboard';
import Analytics from './pages/Analytics';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Notifications from './pages/Notifications';
import Users from './pages/admin/Users';
import Batches from './pages/admin/Batches';
import Audit from './pages/admin/Audit';
import SystemSettings from './pages/admin/SystemSettings';
import SystemHealth from './pages/admin/SystemHealth';
import NotFound from './pages/NotFound';
import Calendar from './pages/Calendar';
import HallOfFame from './pages/HallOfFame';
import Certificate from './pages/Certificate';
import Showcase from './pages/Showcase';

function Protected({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <NotFound message="You don't have access to this page." />;
  return children;
}

const ADMINS = ['admin', 'super_admin'];
const STAFF = ['guide', 'admin', 'super_admin'];

export default function App() {
  const { ready, user } = useAuth();
  if (!ready) return <Spinner />;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/showcase" element={<Showcase />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="team" element={<MyTeam />} />
        <Route path="team/:tab" element={<MyTeam />} />
        <Route path="teams" element={<Protected roles={STAFF}><TeamsList /></Protected>} />
        <Route path="teams/:slug" element={<TeamPage />} />
        <Route path="teams/:slug/:tab" element={<TeamPage />} />
        <Route path="problems" element={<Problems />} />
        <Route path="updates" element={<Updates />} />
        <Route path="updates/:id" element={<UpdateDetail />} />
        <Route path="milestones" element={<Milestones />} />
        <Route path="submissions" element={<Protected roles={STAFF}><Submissions /></Protected>} />
        <Route path="submissions/:id" element={<SubmissionDetail />} />
        <Route path="reviews" element={<Protected roles={STAFF}><Reviews /></Protected>} />
        <Route path="meetings" element={<Meetings />} />
        <Route path="announcements" element={<Announcements />} />
        <Route path="leaderboard" element={<Leaderboard />} />
        <Route path="hall-of-fame" element={<HallOfFame />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="certificate/:slug" element={<Certificate />} />
        <Route path="analytics" element={<Protected roles={ADMINS}><Analytics /></Protected>} />
        <Route path="u/:handle" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="admin/users" element={<Protected roles={ADMINS}><Users /></Protected>} />
        <Route path="admin/batches" element={<Protected roles={ADMINS}><Batches /></Protected>} />
        <Route path="admin/audit" element={<Protected roles={ADMINS}><Audit /></Protected>} />
        <Route path="admin/settings" element={<Protected roles={['super_admin']}><SystemSettings /></Protected>} />
        <Route path="admin/system" element={<Protected roles={['super_admin']}><SystemHealth /></Protected>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

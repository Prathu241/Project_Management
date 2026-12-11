import { ROLE_LABEL } from './utils';

export const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';
export const DEMO_PASSWORD = 'demo123';

export const demoAccounts = [
  { username: 'superadmin', name: 'Demo Super Admin', role: 'super_admin' },
  { username: 'admin', name: 'Demo Admin', role: 'admin' },
  { username: 'guide1', name: 'Demo Guide', role: 'guide' },
  { username: 'lead1', name: 'Demo Team Lead', role: 'team_lead' },
  { username: 'member1', name: 'Demo Member', role: 'member' },
];

export const demoConfig = {
  siteName: 'ProjectHub Demo',
  allowSelfRegistration: false,
  selfRegisterRoles: [],
  gamificationEnabled: true,
};

export function makeDemoUser(account) {
  return {
    _id: `demo-${account.role}`,
    name: account.name,
    username: account.username,
    email: `${account.username}@demo.projecthub`,
    role: account.role,
    team: null,
  };
}

export function getStoredDemoUser() {
  try {
    const user = JSON.parse(localStorage.getItem('ph_demo_user'));
    return demoAccounts.some((account) => account.username === user?.username && account.role === user?.role)
      ? user
      : null;
  } catch {
    return null;
  }
}

function dashboardFor(role) {
  if (role === 'member' || role === 'team_lead') {
    return {
      kind: 'student',
      team: null,
      postedToday: false,
      streak: { current: 0, longest: 0 },
      weekUpdates: 0,
      myTasks: [],
      health: null,
      heatmap: {},
      milestones: [],
      meetings: [],
      activity: [],
    };
  }

  if (role === 'guide') {
    return {
      kind: 'guide',
      teams: [],
      pendingUpdates: 0,
      pendingSubs: 0,
      meetings: [],
      updatesPerDay: [],
      milestones: [],
      activity: [],
    };
  }

  return {
    kind: 'admin',
    usersByRole: { super_admin: 0, admin: 0, guide: 0, team_lead: 0, member: 0 },
    teamsByStatus: { pending: 0, approved: 0, rejected: 0, completed: 0 },
    subsByStatus: {},
    problems: 0,
    updatesPerDay: [],
    domains: [],
    atRisk: [],
    unassigned: 0,
    milestones: [],
    meetings: [],
    recentUsers: [],
    activity: [],
  };
}

export function demoResponse(pathname) {
  const path = pathname.replace(/^\/api(?=\/|$)/, '');
  const user = getStoredDemoUser() || makeDemoUser(demoAccounts[0]);

  if (path === '/auth/config') return demoConfig;
  if (path === '/auth/me') return user;
  if (path === '/analytics/dashboard') return dashboardFor(user.role);
  if (path === '/notifications' || path.startsWith('/notifications/')) return { items: [], unread: 0 };
  if (path === '/admin/audit') return { items: [], total: 0 };
  if (path === '/admin/settings') {
    return {
      siteName: demoConfig.siteName,
      banner: '',
      allowSelfRegistration: false,
      selfRegisterRoles: [],
      updateEditWindowHours: 24,
      maintenanceMode: false,
      gamificationEnabled: true,
      showcaseEnabled: true,
    };
  }
  if (path === '/admin/system') {
    return { uptimeSec: 0, memoryMB: 0, node: 'Demo preview', db: { dataSizeMB: 0, name: 'demo', host: 'not connected', collections: [] } };
  }
  if (path.startsWith('/public/showcase')) {
    return { projects: [], siteName: demoConfig.siteName, stats: { teams: 0, students: 0, updates: 0, tasksDone: 0 } };
  }
  if (path.startsWith('/users/profile/')) {
    return {
      user,
      heatmap: {},
      streak: { current: 0, longest: 0 },
      stats: { updatesTotal: 0, tasksDone: 0, tasksOpen: 0 },
      recent: [],
      mentoring: [],
    };
  }
  if (path === '/search') return { teams: [], users: [], tasks: [], problems: [] };
  if (path === '/users/guides' || path === '/auth/batches' || path === '/kudos/emoji') return [];
  if (path === '/users' || path.startsWith('/users/')) return { items: [], total: 0 };
  if (path === '/updates/heatmap') return {};
  if (path === '/updates' || path.startsWith('/updates/')) return { items: [], total: 0 };
  if (path === '/focus/me') {
    const today = new Date();
    return {
      todayMinutes: 0,
      todaySessions: 0,
      week: Array.from({ length: 7 }, (_, index) => {
        const date = new Date(today);
        date.setDate(today.getDate() - 6 + index);
        return { date: date.toISOString().slice(0, 10), minutes: 0 };
      }),
    };
  }
  if (path.startsWith('/gamification/user/')) return null;
  if (path.startsWith('/gamification/')) return [];

  if (path === '/teams' || path === '/batches' || path === '/problems' || path === '/problems/domains'
    || path === '/milestones' || path === '/meetings' || path === '/submissions' || path === '/kudos'
    || path === '/comments' || path === '/tasks' || path === '/analytics/calendar'
    || path === '/analytics/inactive' || path.startsWith('/analytics/team/')
    || path.startsWith('/peer-reviews/') || path.startsWith('/chat/')) return [];

  return [];
}

export function demoRoleLabel(account) {
  return ROLE_LABEL[account.role] || account.role;
}

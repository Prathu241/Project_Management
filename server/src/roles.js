export const ROLES = ['super_admin', 'admin', 'guide', 'team_lead', 'member'];
export const RANK = { super_admin: 5, admin: 4, guide: 3, team_lead: 2, member: 1 };
export const isAdmin = (u) => u && RANK[u.role] >= RANK.admin;
export const isSuper = (u) => u && u.role === 'super_admin';
export const isGuide = (u) => u && u.role === 'guide';
export const isStudent = (u) => u && (u.role === 'team_lead' || u.role === 'member');

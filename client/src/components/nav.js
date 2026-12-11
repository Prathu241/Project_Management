import {
  HomeIcon, PeopleIcon, ProjectIcon, PulseIcon, MilestoneIcon, CalendarIcon, MegaphoneIcon, TrophyIcon, LightBulbIcon,
  PersonIcon, StackIcon, StarIcon, CalendarIcon as CalIcon, GraphIcon, ShieldLockIcon, GearIcon, ServerIcon, ChecklistIcon, InboxIcon, BellIcon, TableIcon,
} from '@primer/octicons-react';

export function navFor(user, config = {}) {
  const r = user?.role;
  const student = r === 'team_lead' || r === 'member';
  const admin = r === 'admin' || r === 'super_admin';
  const sections = [
    {
      title: null,
      items: [
        { to: '/', label: 'Dashboard', icon: HomeIcon, end: true },
        { to: '/notifications', label: 'Inbox', icon: InboxIcon },
        { to: '/calendar', label: 'Calendar', icon: CalIcon },
      ],
    },
  ];
  if (student) {
    sections.push({
      title: 'My work',
      items: [
        { to: '/team', label: 'My team', icon: PeopleIcon },
        { to: '/team/board', label: 'Task board', icon: ProjectIcon },
        { to: '/updates', label: 'Work updates', icon: PulseIcon },
        { to: '/milestones', label: 'Milestones', icon: MilestoneIcon },
        { to: '/meetings', label: 'Meetings', icon: CalendarIcon },
      ],
    });
  }
  if (r === 'guide') {
    sections.push({
      title: 'Mentoring',
      items: [
        { to: '/reviews', label: 'Review queue', icon: ChecklistIcon },
        { to: '/teams', label: 'My teams', icon: PeopleIcon },
        { to: '/updates', label: 'Work updates', icon: PulseIcon },
        { to: '/submissions', label: 'Submissions', icon: StackIcon },
        { to: '/milestones', label: 'Milestones', icon: MilestoneIcon },
        { to: '/meetings', label: 'Meetings', icon: CalendarIcon },
      ],
    });
  }
  if (admin) {
    sections.push({
      title: 'Program',
      items: [
        { to: '/analytics', label: 'Analytics', icon: GraphIcon },
        { to: '/teams', label: 'Teams', icon: PeopleIcon },
        { to: '/milestones', label: 'Milestones', icon: MilestoneIcon },
        { to: '/submissions', label: 'Submissions', icon: StackIcon },
        { to: '/updates', label: 'Work updates', icon: PulseIcon },
        { to: '/meetings', label: 'Meetings', icon: CalendarIcon },
      ],
    });
    sections.push({
      title: 'Administration',
      items: [
        { to: '/admin/users', label: 'Users', icon: PersonIcon },
        { to: '/admin/batches', label: 'Batches', icon: TableIcon },
        { to: '/admin/audit', label: 'Audit log', icon: ShieldLockIcon },
        ...(r === 'super_admin'
          ? [
              { to: '/admin/settings', label: 'System settings', icon: GearIcon },
              { to: '/admin/system', label: 'System health', icon: ServerIcon },
            ]
          : []),
      ],
    });
  }
  sections.push({
    title: 'Explore',
    items: [
      { to: '/problems', label: 'Problem statements', icon: LightBulbIcon },
      { to: '/leaderboard', label: 'Leaderboard', icon: TrophyIcon },
      ...(config.gamificationEnabled === false ? [] : [{ to: '/hall-of-fame', label: 'Hall of fame', icon: StarIcon }]),
      { to: '/announcements', label: 'Announcements', icon: MegaphoneIcon },
    ],
  });
  return sections;
}

export { BellIcon };

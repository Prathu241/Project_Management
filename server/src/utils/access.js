import Team from '../models/Team.js';
import { isAdmin } from '../roles.js';
import { forbidden, notFound } from '../middleware/error.js';

export function teamRole(user, team) {
  if (isAdmin(user)) return 'admin';
  if (team.guide && String(team.guide._id || team.guide) === String(user._id)) return 'guide';
  if (String(team.lead._id || team.lead) === String(user._id)) return 'lead';
  if (team.hasMember(user._id)) return 'member';
  return null;
}

/** Load a team and make sure the user can see it. Returns { team, role }. */
export async function loadTeam(user, teamId, { write = false, populate } = {}) {
  let q = Team.findById(teamId);
  if (populate) q = q.populate(populate);
  const team = await q;
  if (!team) throw notFound('Team not found');
  const role = teamRole(user, team);
  if (!role) throw forbidden('You are not part of this team');
  if (write && role === 'guide' && write === 'students') throw forbidden();
  return { team, role };
}

/** Mongo filter of teams visible to a user. */
export function visibleTeamsFilter(user) {
  if (isAdmin(user)) return {};
  if (user.role === 'guide') return { guide: user._id };
  return { members: user._id };
}

import Activity from '../models/Activity.js';
import { emitToTeam } from '../socket.js';

export async function log(req, action, message, { team, entityType, entityId, meta } = {}) {
  try {
    const a = await Activity.create({
      actor: req.user?._id,
      action,
      message,
      team: team?._id || team,
      entityType,
      entityId,
      meta,
      ip: req.ip,
    });
    if (a.team) emitToTeam(a.team, 'activity', { ...a.toObject(), actor: { _id: req.user._id, name: req.user.name, username: req.user.username, avatarColor: req.user.avatarColor } });
  } catch (e) {
    console.error('activity log failed', e.message);
  }
}

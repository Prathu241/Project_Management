import Notification from '../models/Notification.js';
import { emitToUser } from '../socket.js';

/** Send an in-app notification to one or many users (skips the actor). */
export async function notify(userIds, { type = 'info', title, message = '', link = '' }, exclude) {
  const ids = [...new Set([].concat(userIds).filter(Boolean).map(String))].filter((id) => id !== String(exclude || ''));
  if (!ids.length) return;
  const docs = await Notification.insertMany(ids.map((user) => ({ user, type, title, message, link })));
  docs.forEach((d) => emitToUser(d.user, 'notification', d));
}

/** Find @username mentions in text. */
export const mentions = (text = '') => [...new Set((text.match(/@([a-z0-9][a-z0-9-_.]{1,38})/gi) || []).map((m) => m.slice(1).toLowerCase()))];

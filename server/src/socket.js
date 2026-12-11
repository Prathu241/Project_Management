import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { config } from './config.js';
import User from './models/User.js';
import Team from './models/Team.js';
import { teamRole } from './utils/access.js';

let io = null;
const presence = new Map(); // teamId -> Map(userId -> socket count)
const online = new Map(); // userId -> socket count

const teamPresence = (teamId) => [...(presence.get(teamId)?.keys() || [])];
function addPresence(teamId, userId) {
  if (!presence.has(teamId)) presence.set(teamId, new Map());
  const m = presence.get(teamId);
  m.set(userId, (m.get(userId) || 0) + 1);
}
function removePresence(teamId, userId) {
  const m = presence.get(teamId);
  if (!m) return;
  const n = (m.get(userId) || 1) - 1;
  if (n <= 0) m.delete(userId); else m.set(userId, n);
  if (!m.size) presence.delete(teamId);
}

export function initSocket(httpServer) {
  io = new Server(httpServer, { cors: { origin: config.clientUrl, credentials: true } });
  io.use((socket, next) => {
    try {
      const { id } = jwt.verify(socket.handshake.auth?.token, config.jwtSecret);
      socket.userId = String(id);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });
  io.on('connection', (socket) => {
    const uid = socket.userId;
    socket.teams = new Set();
    socket.join(`user:${uid}`);
    online.set(uid, (online.get(uid) || 0) + 1);

    // Only members, the team's guide and admins may join a team room
    socket.on('team:join', async (teamId) => {
      if (typeof teamId !== 'string' || socket.teams.has(teamId)) return;
      try {
        const [user, team] = await Promise.all([User.findById(uid).select('role isActive'), Team.findById(teamId).select('lead members guide')]);
        if (!user?.isActive || !team || !teamRole(user, team)) return;
        socket.join(`team:${teamId}`);
        socket.teams.add(teamId);
        addPresence(teamId, uid);
        io.to(`team:${teamId}`).emit('presence', { teamId, users: teamPresence(teamId) });
      } catch {
        /* ignore malformed ids */
      }
    });
    socket.on('team:leave', (teamId) => {
      if (!socket.teams.has(teamId)) return;
      socket.leave(`team:${teamId}`);
      socket.teams.delete(teamId);
      removePresence(teamId, uid);
      io.to(`team:${teamId}`).emit('presence', { teamId, users: teamPresence(teamId) });
    });
    socket.on('presence:get', (teamId) => {
      if (socket.teams.has(teamId)) socket.emit('presence', { teamId, users: teamPresence(teamId) });
    });
    socket.on('chat:typing', (teamId) => {
      if (socket.teams.has(teamId)) socket.to(`team:${teamId}`).emit('chat:typing', { teamId, userId: uid });
    });
    socket.on('disconnect', () => {
      for (const t of socket.teams) {
        removePresence(t, uid);
        io.to(`team:${t}`).emit('presence', { teamId: t, users: teamPresence(t) });
      }
      const n = (online.get(uid) || 1) - 1;
      if (n <= 0) online.delete(uid); else online.set(uid, n);
    });
  });
  return io;
}

export const isOnline = (userId) => online.has(String(userId));
export const emitToUser = (userId, event, data) => io?.to(`user:${userId}`).emit(event, data);
export const emitToTeam = (teamId, event, data) => io?.to(`team:${teamId}`).emit(event, data);

import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { config } from './config.js';

let io = null;

export function initSocket(httpServer) {
  io = new Server(httpServer, { cors: { origin: config.clientUrl, credentials: true } });
  io.use((socket, next) => {
    try {
      const { id } = jwt.verify(socket.handshake.auth?.token, config.jwtSecret);
      socket.userId = id;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });
  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
    socket.on('team:join', (teamId) => typeof teamId === 'string' && socket.join(`team:${teamId}`));
    socket.on('team:leave', (teamId) => socket.leave(`team:${teamId}`));
  });
  return io;
}

export const emitToUser = (userId, event, data) => io?.to(`user:${userId}`).emit(event, data);
export const emitToTeam = (teamId, event, data) => io?.to(`team:${teamId}`).emit(event, data);

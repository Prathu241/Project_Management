import { io } from 'socket.io-client';

let socket = null;
export function getSocket() {
  const token = localStorage.getItem('ph_token');
  if (!token) return null;
  if (!socket) {
    socket = io(import.meta.env.VITE_SOCKET_URL || '/', { auth: { token }, transports: ['websocket', 'polling'] });
  }
  return socket;
}
export function closeSocket() {
  socket?.disconnect();
  socket = null;
}

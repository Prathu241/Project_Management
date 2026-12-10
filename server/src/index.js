import http from 'node:http';
import { config } from './config.js';
import { connectDB } from './db.js';
import { createApp } from './app.js';
import { initSocket } from './socket.js';

async function main() {
  await connectDB();
  const app = createApp();
  const server = http.createServer(app);
  initSocket(server);
  server.listen(config.port, () => console.log(`ProjectHub API on http://localhost:${config.port} (${config.env})`));
}

main().catch((e) => {
  console.error('Failed to start:', e.message);
  process.exit(1);
});

import { config } from './config/env.js';
import { checkDatabase, pool } from './config/database.js';
import { createApp } from './app.js';

try {
  await checkDatabase();
  const server = createApp().listen(config.port, '127.0.0.1', () => {
    console.log('UserHub DB listening at http://localhost:' + config.port);
  });
  server.once('error', async () => {
    console.error('Server could not listen. Check PORT and whether another application is using it.');
    await pool.end();
    process.exitCode = 1;
  });
  function shutdown() {
    server.close(() => pool.end());
    setTimeout(() => server.closeAllConnections(), 5000).unref();
  }
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
} catch {
  console.error('Database connection failed. Check the database service, DB_HOST, DB_PORT, DB_NAME and account grants.');
  await pool.end();
  process.exitCode = 1;
}

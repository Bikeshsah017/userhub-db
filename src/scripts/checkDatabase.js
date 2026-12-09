import { pool, checkDatabase } from '../config/database.js';
try {
  await checkDatabase();
  console.log('Database connected.');
} catch {
  console.error('Database unavailable. Check the service, port, schema name, credentials and grants.');
  process.exitCode = 1;
} finally { await pool.end(); }

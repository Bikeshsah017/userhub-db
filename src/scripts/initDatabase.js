import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { settings } from '../config/database.js';

let connection;
try {
  if (!['userhub_db', 'userhub_test_db'].includes(settings.database)) throw new Error();
  if (!process.env.DB_ADMIN_USER || process.env.DB_ADMIN_PASSWORD === undefined) throw new Error();
  connection = await mysql.createConnection({ ...settings, database: undefined,
    user: process.env.DB_ADMIN_USER, password: process.env.DB_ADMIN_PASSWORD });
  const schema = await readFile(new URL('../../database/schema.sql', import.meta.url), 'utf8');
  for (const statement of schema.replaceAll('userhub_db', settings.database).split(';').map(s => s.trim()).filter(Boolean)) {
    await connection.query(statement);
  }
  console.log('Schema ready.');
} catch {
  console.error('Initialization failed. Check DB_NAME, DB_ADMIN_USER, DB_ADMIN_PASSWORD, CREATE privilege and server availability.');
  process.exitCode = 1;
} finally { await connection?.end(); }

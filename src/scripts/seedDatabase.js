import { readFile } from 'node:fs/promises';
import { pool, settings } from '../config/database.js';
import { config } from '../config/env.js';

try {
  if (config.environment !== 'development' || settings.database !== 'userhub_db') throw new Error();
  const sql = await readFile(new URL('../../database/seed.sql', import.meta.url), 'utf8');
  const [result] = await pool.query(sql);
  console.log('Sample users inserted:', result.affectedRows);
} catch {
  console.error('Seed failed. Use the initialized userhub_db database in development with valid app credentials.');
  process.exitCode = 1;
} finally { await pool.end(); }

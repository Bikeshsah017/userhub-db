import dotenv from 'dotenv';
import assert from 'node:assert/strict';

dotenv.config({ path: '.env.test', quiet: true });
assert.equal(process.env.DB_NAME, 'userhub_test_db', 'Tests require DB_NAME=userhub_test_db in .env.test or the environment');
assert.equal(process.env.NODE_ENV, 'test', 'Tests require NODE_ENV=test');
export const { pool, checkDatabase, transaction } = await import('../src/config/database.js');
export const { createApp } = await import('../src/app.js');
export async function verifyTarget() {
  const [[row]] = await pool.execute('SELECT DATABASE() AS db');
  assert.equal(row.db, 'userhub_test_db');
}

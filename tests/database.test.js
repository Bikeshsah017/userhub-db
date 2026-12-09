import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { pool, verifyTarget, transaction, checkDatabase } from './setup.js';

before(verifyTarget);
after(() => pool.end());
test('pool connects and schema defines InnoDB, unique email and lookup indexes', async () => {
  await checkDatabase();
  const [[table]] = await pool.query('SHOW CREATE TABLE users');
  for (const pattern of [/ENGINE=InnoDB/i, /UNIQUE KEY .uq_users_email/i, /idx_users_age/, /idx_users_created/, /utf8mb4/i]) {
    assert.match(table['Create Table'], pattern);
  }
});
test('rollback discards a valid insert and the database rejects an invalid age', async () => {
  const id = randomUUID();
  const insert = 'INSERT INTO users (id,name,email,age) VALUES (?,?,?,?)';
  try {
    await assert.rejects(transaction(pool, async conn => {
      await conn.execute(insert, [id, 'Rollback Example', id + '@example.com', 20]);
      const [[row]] = await conn.execute('SELECT id FROM users WHERE id=?', [id]);
      assert.equal(row.id, id);
      throw new Error('intentional rollback');
    }), /intentional rollback/);
    const [rows] = await pool.execute('SELECT id FROM users WHERE id=?', [id]);
    assert.equal(rows.length, 0);
    await assert.rejects(pool.execute(insert, [id, 'Invalid Example', id + '@example.com', 121]),
      error => error.errno === 4025 || ['ER_CONSTRAINT_FAILED', 'ER_CHECK_CONSTRAINT_VIOLATED'].includes(error.code));
  } finally { await pool.execute('DELETE FROM users WHERE id=?', [id]); }
});

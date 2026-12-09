import mysql from 'mysql2/promise';
import './env.js';

function positiveInteger(value, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > max) throw new Error('Invalid database port or pool limit');
  return number;
}

export const settings = {
  host: process.env.DB_HOST || 'localhost',
  port: positiveInteger(process.env.DB_PORT || 3306, 65535),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'userhub_db',
  charset: 'utf8mb4',
  timezone: 'Z',
  connectTimeout: 5000
};

export function createPool() {
  const pool = mysql.createPool({ ...settings, connectionLimit: positiveInteger(process.env.DB_CONNECTION_LIMIT || 10, 1000), queueLimit: 100 });
  pool.on('connection', connection => connection.query("SET time_zone = '+00:00'"));
  return pool;
}
export const pool = createPool();
export async function checkDatabase() {
  await pool.execute('SELECT 1');
}

export async function transaction(pool, operation) {
  const connection = await pool.getConnection();
  try {
    await connection.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
    await connection.beginTransaction();
    const result = await operation(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try { await connection.rollback(); } catch { connection.destroy(); }
    throw error;
  } finally {
    connection.release();
  }
}

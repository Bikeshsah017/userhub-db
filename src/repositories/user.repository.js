import { randomUUID } from 'node:crypto';
import { pool, transaction } from '../config/database.js';
import { mapUser } from '../models/user.model.js';

const columns = 'id, name, email, age, created_at, updated_at';
const editable = ['name', 'email', 'age'];
const sortColumns = new Map(Object.entries({
  name: 'name', email: 'email', age: 'age', createdAt: 'created_at', updatedAt: 'updated_at'
}));

function filters({ search, age, minAge, maxAge }) {
  const conditions = [];
  const values = [];
  if (search) {
    const pattern = '%' + search.trim().replace(/[!%_]/g, '!$&') + '%';
    conditions.push("(name LIKE ? ESCAPE '!' OR email LIKE ? ESCAPE '!')");
    values.push(pattern, pattern);
  }
  for (const [condition, value] of [['age = ?', age], ['age >= ?', minAge], ['age <= ?', maxAge]]) {
    if (value !== undefined) {
      conditions.push(condition);
      values.push(Number(value));
    }
  }
  return { where: conditions.length ? ' WHERE ' + conditions.join(' AND ') : '', values };
}

export class UserRepository {
  constructor(database = pool) { this.database = database; }

  async getUserById(id, connection = this.database) {
    const [rows] = await connection.execute('SELECT ' + columns + ' FROM users WHERE id = ?', [id]);
    return mapUser(rows[0]);
  }

  async getUserByEmail(email) {
    const [rows] = await this.database.execute('SELECT ' + columns + ' FROM users WHERE email = ?', [email]);
    return mapUser(rows[0]);
  }

  async createUser({ name, email, age }) {
    const id = randomUUID();
    return transaction(this.database, async conn => {
      await conn.execute('INSERT INTO users (id, name, email, age) VALUES (?, ?, ?, ?)', [id, name, email, age]);
      return this.getUserById(id, conn);
    });
  }

  async updateUser(id, changes) {
    const keys = editable.filter(key => Object.hasOwn(changes, key));
    return transaction(this.database, async conn => {
      const [rows] = await conn.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [id]);
      if (!rows.length) return null;
      const assignments = keys.map(key => key + ' = ?').join(', ');
      await conn.execute('UPDATE users SET ' + assignments + ' WHERE id = ?', [...keys.map(key => changes[key]), id]);
      return this.getUserById(id, conn);
    });
  }

  async deleteUser(id) {
    const [result] = await this.database.execute('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows === 1;
  }

  async searchUsers(options) { return this.getAllUsers(options); }

  async getAllUsers(options) {
    const { where, values } = filters(options);
    const page = Number(options.page || 1);
    const limit = Number(options.limit || 10);
    const sort = sortColumns.get(options.sortBy || 'createdAt');
    const order = options.order === 'desc' ? 'DESC' : 'ASC';
    return transaction(this.database, async conn => {
      const [[{ total }]] = await conn.execute('SELECT COUNT(*) AS total FROM users' + where, values);
      const sql = 'SELECT ' + columns + ' FROM users' + where + ' ORDER BY ' + sort + ' ' + order +
        ', id ASC LIMIT ? OFFSET ?';
      const [rows] = await conn.execute(sql, [...values, String(limit), String((page - 1) * limit)]);
      const totalPages = Math.ceil(total / limit);
      return { users: rows.map(mapUser), pagination: { page, limit, total, totalPages,
        hasNextPage: page < totalPages, hasPreviousPage: totalPages > 0 && page > 1 } };
    });
  }

  async getUserStatistics() {
    return transaction(this.database, async conn => {
      const [[summary]] = await conn.execute(
        'SELECT COUNT(*) AS total, AVG(age) AS averageAge, MIN(age) AS minAge, MAX(age) AS maxAge FROM users');
      const [groups] = await conn.execute(`SELECT CASE WHEN age < 18 THEN '1-17' WHEN age < 30 THEN '18-29'
        WHEN age < 60 THEN '30-59' ELSE '60-120' END AS ageBand, COUNT(*) AS count FROM users GROUP BY ageBand`);
      const ageRanges = { '1-17': 0, '18-29': 0, '30-59': 0, '60-120': 0 };
      for (const group of groups) ageRanges[group.ageBand] = group.count;
      return { ...summary, averageAge: summary.averageAge === null ? null : Number(summary.averageAge), ageRanges };
    });
  }
}

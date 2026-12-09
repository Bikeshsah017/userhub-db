import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import request from 'supertest';
import { pool, verifyTarget, createApp } from './setup.js';

const api = request(createApp({ logging: false }));
const path = '/api/v1/users';
before(verifyTarget);
after(() => pool.end());

function fixture(t, age = 22) {
  const email = randomUUID() + '@example.com';
  t.after(() => pool.execute('DELETE FROM users WHERE email=?', [email]));
  return { name: 'Example Person', email, age };
}

test('health and system routes', async () => {
  const { body } = await api.get('/health').expect(200);
  assert.equal(body.database, 'connected');
  assert.ok(Number.isFinite(Date.parse(body.timestamp)));
  await api.get('/').expect(200);
  await api.get('/api/v1').expect(200);
  await api.get('/api-docs/').expect(200);
  await api.get('/missing').expect(404);
});
test('concurrent creates enforce uniqueness, then PUT, PATCH and DELETE preserve the contract', async t => {
  const fields = fixture(t);
  const results = await Promise.all([1, 2].map(() => api.post(path).send({ ...fields, email: fields.email.toUpperCase() })));
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
  const created = results.find(r => r.status === 201);
  const user = created.body.data;
  const url = path + '/' + user.id;
  assert.equal(created.headers.location, url);
  assert.equal(user.email, fields.email);
  assert.deepEqual((await api.get(url).expect(200)).body.data, user);
  const updated = (await api.put(url).send({ ...fields, age: 32 }).expect(200)).body.data;
  assert.equal(updated.age, 32);
  assert.equal(updated.createdAt, user.createdAt);
  assert.ok(updated.updatedAt > user.updatedAt);
  const patched = (await api.patch(url).send({ name: '  Another Example  ' }).expect(200)).body.data;
  assert.equal(patched.name, 'Another Example');
  assert.equal(patched.email, user.email);
  const other = fixture(t);
  await api.post(path).send(other).expect(201);
  await api.patch(url).send({ email: other.email }).expect(409);
  await api.delete(url).expect(200);
  for (const method of ['get','delete']) await api[method](url).expect(404);
  await api.patch(url).send({ age: 20 }).expect(404);
});
test('rejects invalid fields, request bodies, IDs and query options', async () => {
  const url = path + '/' + randomUUID();
  for (const fields of [{}, { name: 'A', email: 'bad', age: 0 }, { name: 'Demo', email: 'a@example.com', age: '22' }]) {
    const result = await api.post(path).send(fields).expect(400);
    assert.ok(result.body.errors[0].field);
  }
  await api.put(url).send({ age: 22 }).expect(400);
  await api.patch(url).send({}).expect(400);
  await api.patch(url).send({ id: randomUUID() }).expect(400);
  await api.post(path).type('json').send('{').expect(400);
  await api.get(path + '/invalid').expect(400);
  for (const query of ['limit=101','page=0','age=121','minAge=20&maxAge=10','order=sideways','sortBy=id','unknown=1']) {
    await api.get(path + '?' + query).expect(400);
  }
});
test('literal LIKE search combines with age, stable ordering, pagination and SQL statistics', async t => {
  const token = randomUUID().slice(0, 8);
  const ids = [];
  for (const age of [19, 29, 29, 61]) {
    const result = await api.post(path).send({ ...fixture(t, age), name: token + '%_!' }).expect(201);
    if (age === 29) ids.push(result.body.data.id);
  }
  const options = { search: token + '%_!', minAge: 19, maxAge: 30, sortBy: 'age', order: 'desc', limit: 1 };
  for (const page of [1, 2]) {
    const { body } = await api.get(path + '/search').query({ ...options, page }).expect(200);
    assert.equal(body.data[0].id, ids.sort()[page - 1]);
    assert.equal(body.pagination.total, 3);
    assert.equal(body.pagination.totalPages, 3);
    assert.equal(body.pagination.hasPreviousPage, page > 1);
  }
  const empty = await api.get(path).query({ search: token, age: 120 }).expect(200);
  assert.deepEqual(empty.body.data, []);
  const stats = (await api.get(path + '/stats').expect(200)).body.data;
  const [[actual]] = await pool.execute('SELECT COUNT(*) AS n, AVG(age) AS avgAge, MIN(age) AS minAge, MAX(age) AS maxAge FROM users');
  assert.equal(stats.total, actual.n);
  assert.equal(stats.averageAge, Number(actual.avgAge));
  assert.equal(stats.minAge, actual.minAge);
  assert.equal(stats.maxAge, actual.maxAge);
  assert.equal(Object.values(stats.ageRanges).reduce((a,b) => a+b,0), stats.total);
});
test('database outage returns safe HTTP errors', async () => {
  const fail = async () => { throw Object.assign(new Error('private details'), { code: 'ECONNREFUSED' }); };
  const offline = request(createApp({ repository: { getAllUsers: fail }, healthCheck: fail, logging: false }));
  assert.equal((await offline.get('/health').expect(503)).body.database, 'disconnected');
  const response = await offline.get(path).expect(503);
  assert.equal(response.body.success, false);
  assert.ok(!response.text.includes('private details'));
});

async function temporaryServer() {
  const code = `import { createApp } from './src/app.js';
    const server = createApp({ logging: false }).listen(0, '127.0.0.1', () => process.send(server.address().port));`;
  const child = spawn(process.execPath, ['--input-type=module', '-e', code], { stdio: ['ignore','ignore','inherit','ipc'] });
  const timeout = setTimeout(() => child.kill(), 10000);
  try {
    const port = await new Promise((resolve, reject) => {
      child.once('message', resolve);
      child.once('error', reject);
      child.once('exit', () => reject(new Error('Server exited before startup')));
    });
    return { api: request('http://127.0.0.1:' + port), close: async () => {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    } };
  } finally { clearTimeout(timeout); }
}
test('user survives termination and restart of the Express process', async t => {
  const first = await temporaryServer();
  let created;
  try { created = (await first.api.post(path).send(fixture(t)).expect(201)).body.data; }
  finally { await first.close(); }
  const second = await temporaryServer();
  try { assert.deepEqual((await second.api.get(path + '/' + created.id).expect(200)).body.data, created); }
  finally { await second.close(); }
});

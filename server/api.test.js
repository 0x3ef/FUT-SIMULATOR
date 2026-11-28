const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { mkdtempSync, rmSync } = require('node:fs');
const { once } = require('node:events');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { createApp } = require('../server');
const { openDatabase } = require('./database');

const password = 'test-long-password';
const lineup = {
  formationId: '4-4-2',
  playerIds: [16, 11, 12, 13, 14, 6, 7, 8, 9, 1, 2],
  captainId: 16,
};

async function startApi(database) {
  const server = createApp({ database }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    close: () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())),
    async request(path, { method = 'GET', body, cookie, marker = '1' } = {}) {
      const headers = { 'X-FUT-Request': marker };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      if (cookie) headers.Cookie = cookie;
      const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
        method, headers, body: JSON.stringify(body),
      });
      return {
        status: response.status,
        session: response.headers.get('set-cookie'),
        data: response.status === 204 ? null : await response.json(),
      };
    },
  };
}

test('accounts, squads and match history are private and survive a restart', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'fut-api-'));
  const filename = join(directory, 'fut.sqlite');
  let database = openDatabase(filename);
  let api = await startApi(database);
  try {
    assert.equal((await api.request('/health')).data.status, 'ok');
    assert.equal((await api.request('/cards')).status, 401);
    assert.equal((await api.request('/missing')).status, 404);

    const register = (email, options = {}) => api.request('/auth/register', {
      method: 'POST', body: { email, password, name: 'Test Manager' }, ...options,
    });
    assert.equal((await register('first@example.test', { marker: 'wrong' })).status, 403);
    const first = await register('First@Example.Test');
    assert.equal(first.status, 201);
    assert.match(first.session, /HttpOnly/);
    assert.match(first.session, /SameSite=Strict/);
    assert.equal(first.data.user.email, 'first@example.test');
    assert.equal((await register('first@example.test')).status, 409);
    const firstCookie = first.session.split(';')[0];
    const second = await register('second@example.test');
    assert.equal(second.status, 201);
    const secondCookie = second.session.split(';')[0];
    const send = (path, method, body) => api.request(path, { method, body, cookie: firstCookie });

    const id = randomUUID();
    assert.equal((await send('/matches', 'POST', { id })).status, 409);
    assert.equal((await send('/squad', 'PUT', { ...lineup, captainId: 17 })).status, 400);
    assert.equal((await send('/squad', 'PUT', { ...lineup, playerIds: Array(11).fill(16) })).status, 400);
    const wrongPosition = { ...lineup, playerIds: [11, 16, ...lineup.playerIds.slice(2)] };
    assert.equal((await send('/squad', 'PUT', wrongPosition)).status, 400);

    const saved = await send('/squad', 'PUT', lineup);
    assert.equal(saved.status, 200);
    assert.equal(saved.data.squad.chemistry, 80);
    const played = await send('/matches', 'POST', { id });
    assert.equal(played.status, 201);
    assert.equal(played.data.match.id, id);
    const retry = await send('/matches', 'POST', { id });
    assert.equal(retry.status, 200);
    assert.deepEqual(retry.data, played.data);
    assert.equal((await api.request('/squad', { cookie: secondCookie })).data.squad, null);
    assert.deepEqual((await api.request('/matches', { cookie: secondCookie })).data.matches, []);

    await api.close();
    database.close();
    database = openDatabase(filename);
    api = await startApi(database);
    assert.deepEqual((await api.request('/squad', { cookie: firstCookie })).data, saved.data);
    assert.deepEqual((await api.request('/matches', { cookie: firstCookie })).data.matches, [played.data.match]);
    const { user } = (await api.request('/me', { cookie: firstCookie })).data;
    assert.equal(user.played, 1);
    assert.equal(user.score, played.data.match.points);
    assert.equal(user.wins + user.draws + user.losses, 1);

    assert.equal((await send('/auth/logout', 'POST')).status, 204);
    assert.equal((await api.request('/me', { cookie: firstCookie })).status, 401);
    const login = body => api.request('/auth/login', { method: 'POST', body });
    assert.equal((await login({ email: user.email, password: 'incorrect' })).status, 401);
    assert.equal((await login({ email: user.email, password })).data.user.id, user.id);
  } finally {
    await api.close();
    database.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

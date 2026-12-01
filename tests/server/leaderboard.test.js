// Рейтинг города: общий для всех аккаунтов, оплата одного двигает места у всех, обойдённым — уведомление.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { createApp } = require('../../server/app');

const DAY = 86400000, MIN = 60000;
async function start(opts) {
  const app = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'smile-lb-')), adminToken: 'x'.repeat(24), log: () => {}, ...opts });
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (method, url, body, token) => {
    const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, data: await res.json() };
  };
  const login = async (phone, name) => {
    const otp = await call('POST', '/api/auth/otp', { phone });
    return (await call('POST', '/api/auth/verify', { phone, code: otp.data.devCode, name })).data.token;
  };
  return { app, base, call, login };
}
const pay = (terminalId, minutesAgo) => {
  const ts = Date.now() - minutesAgo * MIN;
  return { id: 'p' + crypto.randomBytes(5).toString('hex'), ts, day: Math.floor(ts / DAY), amount: 300, terminalId, member: 'me', card: 'card-4512' };
};

test('демо-соперники: рейтинг Якутска не пустой и виден без входа', async () => {
  const { app, call } = await start({ demoRivals: true });
  const lb = await call('GET', '/api/leaderboard');
  assert.equal(lb.status, 200);
  assert.equal(lb.data.city, 'Якутск');
  assert.equal(lb.data.top[0].name, 'Сардаана');
  assert.ok(lb.data.top.every(r => r.demo));
  assert.equal(lb.data.me, null);
  await app.stop();
});

test('два аккаунта: оплата одного двигает место у другого, обойдённому приходит уведомление', async () => {
  const { app, base, call, login } = await start({ demoRivals: false });
  const a = await login('+79001110001', 'Алина'), b = await login('+79001110002', 'Борис');
  await call('POST', '/api/payments', pay('ykt-coffee-07', 120), a);
  await call('POST', '/api/payments', pay('ykt-shop-03', 60), a);
  await call('POST', '/api/payments', pay('ykt-pharm-02', 90), b);
  let lb = await call('GET', '/api/leaderboard', null, b);
  assert.deepEqual(lb.data.top.map(r => r.name), ['Алина', 'Борис']);
  assert.equal(lb.data.me.rank, 2);

  // Алина держит приложение открытым: событие «рейтинг изменился» приходит ей потоком.
  const { data: { ticket } } = await call('POST', '/api/stream/ticket', {}, a);
  const ctrl = new AbortController();
  const reader = (await fetch(`${base}/api/stream?ticket=${ticket}`, { signal: ctrl.signal })).body.getReader();
  const got = (async () => { let s = ''; while (!s.includes('event: leaderboard') || !s.includes('rank_down')) s += new TextDecoder().decode((await reader.read()).value); return s; })();
  await new Promise(r => setTimeout(r, 50));

  await call('POST', '/api/payments', pay('ykt-food-05', 30), b);
  const r = await call('POST', '/api/payments', pay('ykt-shop-09', 5), b);
  assert.equal(r.data.rank, 1, 'Борис поднялся на первое место');
  const stream = await got; ctrl.abort();
  assert.match(stream, /Борис обошёл вас/);
  lb = await call('GET', '/api/leaderboard', null, a);
  assert.equal(lb.data.me.rank, 2);
  const notes = (await call('GET', '/api/notifications', null, b)).data.notifications;
  assert.ok(notes.some(n => n.kind === 'rank_up' && /1-м месте/.test(n.title)));
  await app.stop();
});

test('в рейтинг идут только оплаты, прошедшие антифрод', async () => {
  const { app, call, login } = await start({ demoRivals: false });
  const a = await login('+79001110003', 'Вика');
  await call('POST', '/api/payments', pay('ykt-coffee-07', 6), a);
  await call('POST', '/api/payments', pay('ykt-coffee-07', 3), a);           // дробление чека — не засчитано
  await call('POST', '/api/payments', { ...pay('ykt-metro-01', 1), amount: 50 }, a);  // меньше 100 ₽ — только серия
  const lb = await call('GET', '/api/leaderboard', null, a);
  assert.equal(lb.data.me.smiles, 1);
  assert.equal(lb.data.me.streak, 1);
  await app.stop();
});

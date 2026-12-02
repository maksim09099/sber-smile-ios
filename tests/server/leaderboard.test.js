// Рейтинг города: общий для всех аккаунтов, оплата одного двигает места у всех, обойдённым — уведомление.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../../server/app');

async function start(opts) {
  const app = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'smile-lb-')), adminToken: 'x'.repeat(24), log: () => {}, jobs: false, ...opts });
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (method, url, body, token) => {
    const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, data: await res.json() };
  };
  const login = async (phone, name) => {
    const otp = await call('POST', '/api/auth/otp', { phone });
    const r = (await call('POST', '/api/auth/verify', { phone, code: otp.data.devCode, name })).data;
    return { token: r.token, id: r.user.id };
  };
  // Оплату сообщает тестовый терминал админ-панели.
  const pay = (who, terminalId, minutesAgo, amount = 300) => app.services.payments.record(app.models.users.byId(who.id), { terminalId, minutesAgo, amount });
  return { app, base, call, login, pay };
}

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
  const { app, base, call, login, pay } = await start({ demoRivals: false });
  const A = await login('+79001110001', 'Алина'), B = await login('+79001110002', 'Борис'), a = A.token, b = B.token;
  await pay(A, 'ykt-coffee-07', 120);
  await pay(A, 'ykt-shop-03', 60);
  await pay(B, 'ykt-pharm-02', 90);
  let lb = await call('GET', '/api/leaderboard', null, b);
  assert.equal(lb.data.prizes.length, 3);
  assert.ok(lb.data.endsAt > Date.now());
  assert.deepEqual(lb.data.top.map(r => r.name), ['Алина', 'Борис']);
  assert.equal(lb.data.me.rank, 2);

  // Алина держит приложение открытым: событие «рейтинг изменился» приходит ей потоком.
  const { data: { ticket } } = await call('POST', '/api/stream/ticket', {}, a);
  const ctrl = new AbortController();
  const reader = (await fetch(`${base}/api/stream?ticket=${ticket}`, { signal: ctrl.signal })).body.getReader();
  const got = (async () => { let s = ''; while (!s.includes('event: leaderboard') || !s.includes('rank_down')) s += new TextDecoder().decode((await reader.read()).value); return s; })();
  await new Promise(r => setTimeout(r, 50));

  await pay(B, 'ykt-food-05', 30);
  const r = await pay(B, 'ykt-shop-09', 5);
  assert.equal(r.rank, 1, 'Борис поднялся на первое место');
  const stream = await got; ctrl.abort();
  assert.match(stream, /Борис обходит вас/);
  lb = await call('GET', '/api/leaderboard', null, a);
  assert.equal(lb.data.me.rank, 2);
  const notes = (await call('GET', '/api/notifications', null, b)).data.notifications;
  assert.ok(notes.some(n => n.kind === 'rank_up' && /1-м месте/.test(n.title)));
  await app.stop();
});

test('вкладка «Города»: соревнование городов и рейтинг каждого', async () => {
  const { app, call, login, pay } = await start({ demoRivals: true });
  const a = await login('+79001110009', 'Алина');
  const before = (await call('GET', '/api/leaderboard/cities', null, a.token)).data;
  assert.equal(before.mine, 'Якутск');
  assert.ok(before.cities.length >= 5);
  assert.ok(before.cities.every((c, i) => c.rank === i + 1 && (!i || before.cities[i - 1].smiles >= c.smiles)));
  await pay(a, 'ykt-coffee-07', 5);
  const of = d => d.cities.find(c => c.city === 'Якутск').smiles;
  assert.equal(of((await call('GET', '/api/leaderboard/cities')).data), of(before) + 1, 'улыбка пользователя прибавилась городу');
  const kzn = (await call('GET', '/api/leaderboard?city=' + encodeURIComponent('Казань'), null, a.token)).data;
  assert.equal(kzn.city, 'Казань');
  assert.equal(kzn.me, null);
  assert.ok(kzn.top.every(r => r.demo));
  assert.equal((await call('GET', '/api/leaderboard?city=Nowhere')).status, 404);
  assert.equal((await call('GET', '/api/leaderboard', null, a.token)).data.city, 'Якутск');
  await app.stop();
});

test('в рейтинг идут только оплаты, прошедшие антифрод', async () => {
  const { app, call, login, pay } = await start({ demoRivals: false });
  const a = await login('+79001110003', 'Вика');
  await pay(a, 'ykt-coffee-07', 6);
  await pay(a, 'ykt-coffee-07', 3);       // дробление чека — не засчитано
  await pay(a, 'ykt-metro-01', 1, 50);    // меньше 100 ₽ — только серия
  const lb = await call('GET', '/api/leaderboard', null, a.token);
  assert.equal(lb.data.me.smiles, 1);
  assert.equal(lb.data.me.streak, 1);
  await app.stop();
});

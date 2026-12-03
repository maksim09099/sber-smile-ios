// Метрики для админки и Grafana: DAU/MAU, удержание, воронка, оплаты, демо-данные, формат Prometheus. Запуск: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../../server/app');

const DAY = 86400000;
let app, base, t = Date.UTC(2026, 11, 3, 3, 0);  // 12:00 по Якутску
let n = 0;

test.before(async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'smilepay-metrics-'));
  // Демо-соперники рейтинга включены: в метрики они попадать не должны.
  app = createApp({ dataDir, adminToken: 'metrics-admin-token', log: () => {}, demoRivals: true, jobs: false, now: () => t });
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
test.after(() => app.stop());

const call = async (method, url, body, headers = {}) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data = null; try { data = JSON.parse(text); } catch {}
  return { status: res.status, data, text, type: res.headers.get('content-type') };
};
const ADMIN = { 'X-Admin-Token': 'metrics-admin-token' };
const metrics = (q = '') => call('GET', '/api/admin/metrics' + q, null, ADMIN).then(r => r.data);
async function login() {
  const phone = '+7 95' + String(100000000 + ++n).slice(1);
  const otp = await call('POST', '/api/auth/otp', { phone });
  const v = await call('POST', '/api/auth/verify', { phone, code: otp.data.devCode, deviceId: 'm-' + n });
  return { token: v.data.token, id: v.data.user.id };
}
const open = u => call('GET', '/api/me', null, { Authorization: 'Bearer ' + u.token });

test('метрики только для администратора', async () => {
  assert.equal((await call('GET', '/api/admin/metrics')).status, 401);
  assert.equal((await call('GET', '/metrics')).status, 401);
  assert.equal((await call('GET', '/metrics', null, { Authorization: 'Bearer wrong-key-123456' })).status, 401);
});

test('пустая база: нули, демо-соперники рейтинга не считаются', async () => {
  const m = await metrics();
  assert.equal(m.summary.users, 0, 'соперники рейтинга — не пользователи');
  assert.equal(m.summary.dau, 0);
  assert.equal(m.summary.totals.payments, 0, 'оплаты соперников не считаются');
  assert.equal(m.series.length, 30);
  assert.equal(m.demo.on, false);
  assert.equal(m.summary.stickiness, null);
  assert.equal(m.timezone, 'Asia/Yakutsk');
});

test('заход в приложение и оплата улыбкой: DAU, воронка, партнёры', async () => {
  const a = await login(), b = await login();
  await open(a); await open(a); await open(b);
  let m = await metrics();
  assert.equal(m.summary.users, 2);
  assert.equal(m.summary.dau, 2, 'два человека — два, сколько бы раз ни заходили');
  assert.equal(m.summary.newToday, 2);
  assert.equal(m.series.at(-1).dau, 2);

  await call('POST', `/api/admin/users/${a.id}/biometrics`, {}, ADMIN);
  for (const amount of [320, 410, 280]) await call('POST', `/api/admin/users/${a.id}/payments`, { terminalId: 'ykt-coffee-07', amount, minutesAgo: amount / 10 }, ADMIN);
  m = await metrics();
  assert.equal(m.summary.paymentsToday, 3);
  assert.equal(m.summary.amountToday, 1010);
  assert.ok(m.summary.cashbackToday > 0, 'кэшбэк за оплаты считается');
  assert.equal(m.summary.avgCheck, 337);
  const f = Object.fromEntries(m.funnel.map(s => [s.key, s.users]));
  assert.deepEqual(f, { registered: 2, biometrics: 1, first_payment: 1, habit: 1, this_week: 1 });
  assert.equal(m.funnel[1].rate, 0.5);
  assert.equal(m.partners[0].payments, 3);
  assert.equal(m.categories[0].key, 'coffee');
  assert.equal(m.categories[0].share, 1);
});

test('следующий день: удержание дня 1, WAU и MAU', async () => {
  const before = await metrics();
  const users = before.summary.users;
  const c = await login();
  t += DAY;
  await open(c);
  const m = await metrics();
  assert.equal(m.summary.dau, 1);
  assert.equal(m.summary.dauYesterday, users + 1);
  assert.equal(m.summary.wau, users + 1);
  assert.equal(m.summary.mau, users + 1);
  const d1 = m.retention.find(r => r.day === 1);
  assert.equal(d1.users, users + 1, 'все пришли вчера');
  assert.equal(d1.retained, 1, 'вернулся один');
  assert.ok(m.summary.stickiness > 0 && m.summary.stickiness <= 1);
  assert.equal(m.cohorts.length, 8);
  assert.equal(m.cohorts.at(-1).weeks[0], 1, 'неделя прихода — все активны');
});

test('оплата со сдвигом «сегодня» на стенде считается сегодняшней, а не будущей', async () => {
  const u = await login();
  await call('POST', `/api/admin/users/${u.id}/time`, { days: 3 }, ADMIN);
  const before = (await metrics()).summary.paymentsToday;
  await call('POST', `/api/admin/users/${u.id}/payments`, { terminalId: 'ykt-shop-03', amount: 900 }, ADMIN);
  assert.equal((await metrics()).summary.paymentsToday, before + 1);
});

test('демо-данные: графики живые, приложение и рейтинг их не видят, стираются', async () => {
  const real = await metrics();
  const seeded = await call('POST', '/api/admin/metrics/demo', { users: 400 }, ADMIN);
  assert.equal(seeded.status, 200);
  assert.ok(seeded.data.activity > 1000 && seeded.data.payments > 500, JSON.stringify(seeded.data));
  const m = await metrics();
  assert.equal(m.demo.on, true);
  assert.equal(m.summary.users, real.summary.users + 400);
  assert.ok(m.summary.mau > m.summary.wau && m.summary.wau > m.summary.dau && m.summary.dau > 0, JSON.stringify(m.summary));
  assert.ok(m.summary.stickiness > 0.05 && m.summary.stickiness < 0.6, String(m.summary.stickiness));
  assert.ok(m.retention.every(r => r.rate > 0 && r.rate < 1), JSON.stringify(m.retention));
  assert.ok(m.series.every(s => s.mau >= s.wau && s.wau >= s.dau));
  assert.ok(m.funnel.every((s, i) => !i || s.users <= m.funnel[i - 1].users), 'воронка не растёт');
  assert.equal(m.partners.length, 5);
  // Повторное заполнение заменяет, а не добавляет
  await call('POST', '/api/admin/metrics/demo', { users: 400 }, ADMIN);
  assert.equal((await metrics()).summary.users, real.summary.users + 400);
  // Только настоящие данные
  assert.equal((await metrics('?demo=0')).summary.users, real.summary.users);
  // Рейтинг и список пользователей в админке — без демо-аудитории
  const ov = (await call('GET', '/api/admin/overview', null, ADMIN)).data;
  assert.ok(ov.users.every(u => !String(u.id).startsWith('demo-m-')));
  assert.ok(ov.leaderboard.length < 50);
  // Стереть
  assert.equal((await call('DELETE', '/api/admin/metrics/demo', null, ADMIN)).status, 200);
  const after = await metrics();
  assert.equal(after.demo.on, false);
  assert.equal(after.summary.users, real.summary.users);
});

test('Prometheus: /metrics с ключом как Bearer — текст для Grafana', async () => {
  const r = await call('GET', '/metrics', null, { Authorization: 'Bearer metrics-admin-token' });
  assert.equal(r.status, 200);
  assert.match(r.type, /^text\/plain; version=0\.0\.4/);
  assert.match(r.text, /^# HELP smile_dau /m);
  assert.match(r.text, /^smile_dau \d+$/m);
  assert.match(r.text, /^smile_mau \d+$/m);
  assert.match(r.text, /^smile_retention_ratio\{day="1"\} /m);
  assert.match(r.text, /^smile_funnel_users\{step="first_payment"\} \d+$/m);
  assert.match(r.text, /^smile_demo_data 0$/m);
  const viaApi = await call('GET', '/api/admin/metrics/prometheus', null, ADMIN);
  assert.equal(viaApi.status, 200);
});

test('неверный период — ошибка; удаление аккаунта убирает его заходы', async () => {
  assert.equal((await call('GET', '/api/admin/metrics?days=500', null, ADMIN)).status, 400);
  const u = await login();
  await open(u);
  const before = (await metrics()).summary.dau;
  await call('DELETE', '/api/me', null, { Authorization: 'Bearer ' + u.token });
  assert.equal((await metrics()).summary.dau, before - 1);
});

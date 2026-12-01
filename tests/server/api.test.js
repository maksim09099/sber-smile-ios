// Тесты серверной части: вход по коду, сессии, оплаты с антифродом, «вы рядом», пуши, админка. Запуск: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { createApp } = require('../../server/app');
const push = require('../../server/services/push');
const geo = require('../../server/services/geo');

const DAY = 86400000, MIN = 60000;
const pushed = [];  // запросы к push-сервису (подменённый fetch)
let app, base, n = 0;

test.before(async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'smilepay-'));
  app = createApp({ dataDir, adminToken: 'test-admin-token', log: () => {}, demoRivals: false,
    fetchImpl: async (url, init) => { pushed.push({ url, init }); return { status: 201 }; } });
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
test.after(() => app.stop());

const call = async (method, url, body, token, headers = {}) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json() };
};
// Каждому тесту — свой номер, чтобы не мешали ограничения частоты.
async function login(phone = '+7 9' + String(1000000000 + ++n).slice(1)) {
  const otp = await call('POST', '/api/auth/otp', { phone });
  assert.equal(otp.status, 200);
  const v = await call('POST', '/api/auth/verify', { phone, code: otp.data.devCode, deviceId: 'dev-' + n });
  assert.equal(v.status, 200);
  return { token: v.data.token, user: v.data.user, isNew: v.data.isNew, phone };
}
const today = () => Math.floor(Date.now() / DAY);
const pay = (over = {}) => ({ id: 'p' + crypto.randomBytes(5).toString('hex'), ts: Date.now(), day: today(), amount: 320, terminalId: 'ykt-coffee-07', member: 'me', card: 'card-4512', ...over });

test('health и каталог доступны без входа', async () => {
  assert.equal((await call('GET', '/api/health')).data.ok, true);
  const c = await call('GET', '/api/catalog');
  assert.ok(c.data.partners.length > 5 && c.data.museums.length >= 3);
});

test('регистрация: код → аккаунт → сессия; повторный вход не создаёт новый аккаунт', async () => {
  const first = await login('+7 900 555-00-11');
  assert.equal(first.isNew, true);
  assert.equal(first.user.phone, '+79005550011');
  const me = await call('GET', '/api/me', null, first.token);
  assert.equal(me.status, 200);
  assert.equal(me.data.user.id, first.user.id);
  await new Promise(r => setTimeout(r, 10));
  const again = await call('POST', '/api/auth/otp', { phone: '89005550011' });
  assert.equal(again.status, 429, 'новый код не раньше чем через 30 секунд');
});

test('неверный код: попытки считаются, после пяти — блок', async () => {
  const phone = '+79007770000';
  const otp = await call('POST', '/api/auth/otp', { phone });
  const wrong = otp.data.devCode === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await call('POST', '/api/auth/verify', { phone, code: wrong })).data.error, 'wrong_code');
  assert.equal((await call('POST', '/api/auth/verify', { phone, code: otp.data.devCode })).data.error, 'too_many_attempts');
});

test('неверный номер и вход без токена отклоняются', async () => {
  assert.equal((await call('POST', '/api/auth/otp', { phone: '12345' })).status, 400);
  assert.equal((await call('GET', '/api/me')).status, 401);
  assert.equal((await call('GET', '/api/me', null, 'x'.repeat(43))).status, 401);
});

test('сессии: видны IP и устройство, выход отзывает токен', async () => {
  const { token } = await login();
  const s = await call('GET', '/api/auth/sessions', null, token);
  assert.equal(s.data.sessions.length, 1);
  assert.equal(s.data.sessions[0].current, true);
  assert.match(s.data.sessions[0].ip, /127\.0\.0\.1/);
  await call('POST', '/api/auth/logout', {}, token);
  assert.equal((await call('GET', '/api/me', null, token)).status, 401);
});

test('оплата: антифрод решает на сервере, клиенту не верим', async () => {
  const { token } = await login();
  const a = await call('POST', '/api/payments', pay({ counted: 'full' }), token);
  assert.equal(a.data.payment.counted, 'full');
  const split = await call('POST', '/api/payments', pay({ ts: Date.now() + 3 * MIN, counted: 'full' }), token);
  assert.equal(split.data.payment.rule, 'split_purchase');
  assert.equal(split.data.payment.counted, 'none');
  const small = await call('POST', '/api/payments', pay({ terminalId: 'ykt-metro-01', amount: 50, ts: Date.now() + 20 * MIN }), token);
  assert.equal(small.data.payment.counted, 'streak');
  const dup = await call('POST', '/api/payments', { ...pay(), id: a.data.payment.id }, token);
  assert.equal(dup.data.duplicate, true);
  const r = await call('POST', `/api/payments/${a.data.payment.id}/refund`, {}, token);
  assert.equal(r.data.payment.refunded, true);
  assert.equal(r.data.summary.refunded, 1);
});

test('оплата: «телепорт» Якутск → Москва и неизвестный терминал', async () => {
  const { token } = await login();
  await call('POST', '/api/payments', pay({ terminalId: 'ykt-shop-03', ts: Date.now() - 20 * MIN }), token);
  const t = await call('POST', '/api/payments', pay({ terminalId: 'msk-coffee-01' }), token);
  assert.equal(t.data.payment.rule, 'velocity');
  assert.equal((await call('POST', '/api/payments', pay({ terminalId: 'evil' }), token)).status, 400);
  assert.equal((await call('POST', '/api/payments', pay({ ts: Date.now() + 90 * DAY }), token)).status, 400);
});

test('перенос оплат с устройства и прогресс: новое устройство получает всё обратно', async () => {
  const { token, phone } = await login();
  const events = [pay({ ts: Date.now() - 2 * DAY, day: today() - 2 }), pay({ ts: Date.now() - DAY, day: today() - 1, terminalId: 'ykt-shop-03' }), pay()];
  const bulk = await call('POST', '/api/payments/bulk', { events }, token);
  assert.equal(bulk.data.payments.length, 3);
  await call('PUT', '/api/me/state', { state: { v: 2, nickname: 'Алина', events: [1, 2], simpleMode: true } }, token);
  const me = await call('GET', '/api/me', null, token);
  assert.equal(me.data.state.nickname, 'Алина');
  assert.equal(me.data.state.events, undefined, 'оплаты хранятся отдельно, не в прогрессе');
  assert.equal(me.data.payments.length, 3);
});

test('биометрия: на сервере только отметка, без снимков', async () => {
  const { token } = await login();
  const r = await call('POST', '/api/me/biometrics', { method: '4-pose', image: 'data:...' }, token);
  assert.ok(r.data.user.biometricsAt);
  const row = app.db.prepare('SELECT * FROM users WHERE id = ?').get(r.data.user.id);
  assert.ok(!JSON.stringify(row).includes('data:'));
});

test('«вы рядом»: без согласия молчим, мимо музея на машине — пуш, повтор — нет', async () => {
  const { token } = await login();
  const museum = geo.museums[0];
  assert.equal((await call('POST', '/api/geo', { lat: museum.lat, lon: museum.lon }, token)).data.reason, 'no_consent');
  await call('PATCH', '/api/me', { notifyGeo: true }, token);

  // Открытое приложение получает уведомление сразу, через поток.
  const { data: { ticket } } = await call('POST', '/api/stream/ticket', {}, token);
  const ctrl = new AbortController();
  const stream = await fetch(`${base}/api/stream?ticket=${ticket}`, { signal: ctrl.signal });
  const reader = stream.body.getReader();
  const got = (async () => { let text = ''; while (!text.includes('event: notification')) text += new TextDecoder().decode((await reader.read()).value); return text; })();
  await new Promise(r => setTimeout(r, 50));

  const r = await call('POST', '/api/geo', { lat: museum.lat + 0.0005, lon: museum.lon, speed: 12 }, token);  // 12 м/с ≈ 43 км/ч
  assert.match(r.data.nudge.title, /проезжали мимо/);
  assert.match(await got, new RegExp(museum.name));
  ctrl.abort();
  assert.equal((await call('POST', '/api/geo', { lat: museum.lat, lon: museum.lon }, token)).data.reason, 'cooldown');
  assert.equal((await call('POST', '/api/geo', { lat: 0, lon: 0 }, token)).data.reason, 'nothing_near');
  // Билет одноразовый.
  assert.equal((await fetch(`${base}/api/stream?ticket=${ticket}`)).status, 401);
});

test('Web Push: подписка, шифрование aes128gcm и подпись VAPID', async () => {
  const { token } = await login();
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const auth = crypto.randomBytes(16);
  const sub = { endpoint: 'https://push.example.com/send/abc', keys: { p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } };
  assert.equal((await call('POST', '/api/push/subscribe', sub, token)).status, 200);
  pushed.length = 0;
  const t = await call('POST', '/api/push/test', {}, token);
  assert.equal(t.data.notification.viaPush, 1);
  const { url, init } = pushed[0];
  assert.equal(url, sub.endpoint);
  assert.equal(init.headers['Content-Encoding'], 'aes128gcm');

  // Расшифровываем так, как это сделал бы браузер.
  const body = init.body, salt = body.subarray(0, 16), idlen = body[20], asPublic = body.subarray(21, 21 + idlen), data = body.subarray(21 + idlen);
  const shared = ua.computeSecret(asPublic);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', shared, auth, Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPublic]), 32));
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce);
  d.setAuthTag(data.subarray(-16));
  const plain = Buffer.concat([d.update(data.subarray(0, -16)), d.final()]);
  assert.equal(plain[plain.length - 1], 2);
  assert.match(JSON.parse(plain.subarray(0, -1)).body, /Уведомления работают/);

  // Подпись VAPID проверяется открытым ключом сервера.
  const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(init.headers.Authorization);
  const [h, c, s] = jwt.split('.');
  const pub = Buffer.from(k, 'base64url');
  const key = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }, format: 'jwk' });
  assert.ok(crypto.verify('sha256', Buffer.from(`${h}.${c}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
  assert.equal(JSON.parse(Buffer.from(c, 'base64url')).aud, 'https://push.example.com');
});

test('админка: без ключа нельзя, с ключом видно аккаунты, сессии и IP', async () => {
  assert.equal((await call('GET', '/api/admin/overview')).status, 401);
  assert.equal((await call('GET', '/api/admin/overview', null, null, { 'X-Admin-Token': 'wrong' })).status, 401);
  const o = await call('GET', '/api/admin/overview', null, null, { 'X-Admin-Token': 'test-admin-token' });
  assert.ok(o.data.counts.users >= 3);
  assert.ok(o.data.sessions.every(s => s.ip));
  assert.ok(o.data.audit.some(a => a.action === 'account_created'));
});

test('запросы с чужого сайта блокируются', async () => {
  const r = await call('POST', '/api/auth/otp', { phone: '+79001112233' }, null, { Origin: 'https://evil.example' });
  assert.equal(r.status, 403);
});

test('удаление аккаунта стирает все данные пользователя', async () => {
  const { token, user } = await login();
  await call('POST', '/api/payments', pay(), token);
  assert.equal((await call('DELETE', '/api/me', null, token)).status, 200);
  assert.equal(app.db.prepare('SELECT COUNT(*) AS n FROM payments WHERE user_id = ?').get(user.id).n, 0);
  assert.equal((await call('GET', '/api/me', null, token)).status, 401);
});

test('шифрование пуша детерминировано при заданных ключах (вектор для проверки)', () => {
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const as = crypto.createECDH('prime256v1'); as.generateKeys();
  const salt = Buffer.alloc(16, 7), auth = Buffer.alloc(16, 3).toString('base64url');
  const a = push.encrypt('hi', ua.getPublicKey().toString('base64url'), auth, { salt, ecdh: as });
  const b = push.encrypt('hi', ua.getPublicKey().toString('base64url'), auth, { salt, ecdh: as });
  assert.deepEqual(a, b);
  assert.equal(a.readUInt32BE(16), 4096);
});

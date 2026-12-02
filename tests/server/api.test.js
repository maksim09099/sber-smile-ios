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
  app = createApp({ dataDir, adminToken: 'test-admin-token', log: () => {}, demoRivals: false, jobs: false,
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
const ADMIN = { 'X-Admin-Token': 'test-admin-token' };
const admin = (method, url, body) => call(method, '/api/admin' + url, body, null, ADMIN);
// Оплату сообщает терминал (тестовый — из админ-панели), а не приложение.
const terminal = (userId, over = {}) => admin('POST', `/users/${userId}/payments`, { terminalId: 'ykt-coffee-07', amount: 320, ...over });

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
  const { token, user } = await login();
  const a = await terminal(user.id, { minutesAgo: 30, counted: 'none' });
  assert.equal(a.data.payment.counted, 'full');
  assert.equal(a.data.payment.source, 'sandbox', 'тестовая оплата отделена от настоящей');
  assert.equal(a.data.payment.cashback, 22, '5% за категорию и 2% за терминал улыбки от 320 ₽');
  assert.ok(a.data.earned.some(e => e.key === 'first') && a.data.gain === 180);
  const split = await terminal(user.id, { minutesAgo: 27 });
  assert.equal(split.data.payment.rule, 'split_purchase');
  assert.equal(split.data.payment.counted, 'none');
  assert.equal(split.data.payment.cashback, 0, 'отклонённая антифродом оплата не приносит кэшбэк');
  const small = await terminal(user.id, { terminalId: 'ykt-metro-01', amount: 50 });
  assert.equal(small.data.payment.counted, 'streak');
  const dup = await terminal(user.id, { id: a.data.payment.id });
  assert.equal(dup.data.duplicate, true);
  const r = await admin('POST', `/users/${user.id}/payments/${a.data.payment.id}/refund`, {});
  assert.equal(r.data.payment.refunded, true);
  assert.equal(r.data.summary.refunded, 1);
  assert.equal((await call('GET', '/api/me', null, token)).data.payments.length, 3);
});

test('оплата: «телепорт» Якутск → Москва и неизвестный терминал', async () => {
  const { user } = await login();
  await terminal(user.id, { terminalId: 'ykt-shop-03', minutesAgo: 20 });
  assert.equal((await terminal(user.id, { terminalId: 'msk-coffee-01' })).data.payment.rule, 'velocity');
  assert.equal((await terminal(user.id, { terminalId: 'ykt-pharm-02' })).data.payment.rule, 'ok', 'после «телепорта» честные оплаты не блокируются');
  assert.equal((await terminal(user.id, { terminalId: 'evil' })).status, 400);
  assert.equal((await terminal(user.id, { minutesAgo: 90 * 24 * 60 })).status, 400);
  assert.equal((await terminal(user.id, { amount: 0 })).status, 400);
});

test('приложение не может само сообщить об оплате на кассе — только платёж ЖКХ с улыбкой', async () => {
  const { token } = await login();
  assert.equal((await call('POST', '/api/payments', { terminalId: 'ykt-coffee-07', amount: 320 }, token)).status, 400);
  assert.equal((await call('POST', '/api/payments/bulk', { events: [] }, token)).status, 404);
  const gos = await call('POST', '/api/payments', { terminalId: 'gos-fine', amount: 250 }, token);
  assert.equal(gos.data.payment.category, 'utilities');
  assert.equal(gos.data.payment.cashback, 0);
});

test('новое устройство получает с сервера оплаты, начисления и прогресс', async () => {
  const { token, user } = await login();
  for (const [minutesAgo, terminalId] of [[2 * 1440, 'ykt-coffee-07'], [1440, 'ykt-shop-03'], [0, 'ykt-coffee-07']]) await terminal(user.id, { minutesAgo, terminalId });
  await admin('POST', `/users/${user.id}/grants`, { kind: 'cashback', amount: 50, title: 'Акция' });
  await call('PUT', '/api/me/state', { state: { v: 2, nickname: 'Алина', events: [1, 2], simpleMode: true } }, token);
  const me = await call('GET', '/api/me', null, token);
  assert.equal(me.data.state.nickname, 'Алина');
  assert.equal(me.data.state.events, undefined, 'оплаты хранятся отдельно, не в прогрессе');
  assert.equal(me.data.payments.length, 3);
  assert.equal(me.data.grants[0].amount, 50);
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
  const { token, user } = await login();
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const auth = crypto.randomBytes(16);
  const sub = { endpoint: 'https://push.example.com/send/abc', keys: { p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } };
  assert.equal((await call('POST', '/api/push/subscribe', sub, token)).status, 200);
  pushed.length = 0;
  const t = await admin('POST', '/notify', { userId: user.id, title: 'Проверка', body: 'Уведомления работают', channel: 'push' });
  assert.equal(t.data.push, 1);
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
  await terminal(user.id);
  await admin('POST', `/users/${user.id}/grants`, { kind: 'xp', amount: 10 });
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

/* ---------- Админ-панель ---------- */
test('вход в админ-панель: сессия в cookie HttpOnly, неверный ключ и чужой сайт отклоняются', async () => {
  assert.equal((await call('POST', '/api/admin/login', { key: 'wrong' })).status, 401);
  const res = await fetch(base + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'test-admin-token' }) });
  const cookie = res.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly; SameSite=Strict/);
  const Cookie = cookie.split(';')[0];
  assert.equal((await call('GET', '/api/admin/overview', null, null, { Cookie })).status, 200);
  assert.equal((await call('POST', '/api/admin/notify', { title: 'a', body: 'b' }, null, { Cookie, Origin: 'https://evil.example' })).status, 403);
  await call('POST', '/api/admin/logout', {}, null, { Cookie });
  assert.equal((await call('GET', '/api/admin/overview', null, null, { Cookie })).status, 401);
  const page = await fetch(base + '/admin');
  assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  const stand = await fetch(base + '/admin/stand');
  assert.equal(stand.status, 200);
  assert.match(stand.headers.get('content-security-policy'), /frame-src 'self'/);
  assert.ok(!/polarx|X-Admin-Token|test-admin-token/.test(await stand.text()), 'на странице стенда нет ключей');
});

test('в админ-панели номера скрыты, обычный токен пользователя не подходит', async () => {
  const { token, user } = await login();
  assert.equal((await call('POST', `/api/admin/users/${user.id}/grants`, { kind: 'xp', amount: 100 }, token)).status, 401);
  const o = await admin('GET', '/overview');
  assert.ok(o.data.users.every(u => /\*\*\*/.test(u.phone)));
});

test('действия админа доходят до открытого приложения и меняют прогресс', async () => {
  const { token, user } = await login();
  const { data: { ticket } } = await call('POST', '/api/stream/ticket', {}, token);
  const ctrl = new AbortController();
  const reader = (await fetch(`${base}/api/stream?ticket=${ticket}`, { signal: ctrl.signal })).body.getReader();
  let text = '';
  const wait = async part => { while (!text.includes(part)) text += new TextDecoder().decode((await reader.read()).value); };
  await terminal(user.id, { terminalId: 'ykt-food-05' });
  await wait('"kind":"payment"');
  const x = await admin('POST', `/users/${user.id}/grants`, { kind: 'xp', amount: 500, title: 'Акция' });
  await wait('"kind":"grant"');
  assert.equal(x.data.progress.xp, 160 + 500, 'первая оплата 100 + обед 60 + начисление');
  const t = await admin('POST', `/users/${user.id}/tasks`, { task: 'coffee' });
  await wait('"kind":"task"');
  assert.equal(t.data.progress.xp, 740);
  assert.equal((await admin('POST', `/users/${user.id}/tasks`, { task: 'coffee' })).status, 409, 'задание — раз в день');
  await admin('POST', `/users/${user.id}/time`, { days: 1 });
  await wait('"kind":"time"');
  await admin('POST', `/users/${user.id}/biometrics`, {});
  await wait('"kind":"biometrics"');
  assert.equal((await call('GET', '/api/me', null, token)).data.user.biometricsMethod, 'test', 'тестовая биометрия отмечена отдельно');
  await call('POST', '/api/me/biometrics', { method: '4-pose' }, token);
  await admin('POST', `/users/${user.id}/biometrics`, {});
  assert.equal((await call('GET', '/api/me', null, token)).data.user.biometricsMethod, '4-pose', 'настоящую отметку тестовая не заменяет');
  ctrl.abort();
  await admin('POST', `/users/${user.id}/reset`, {});
  const me = await call('GET', '/api/me', null, token);
  assert.equal(me.data.payments.length + me.data.grants.length + me.data.user.dayOffset, 0);
});

test('рейтинг из админ-панели и сценарии антифрода', async () => {
  const { user } = await login();
  const before = (await admin('GET', `/users/${user.id}`)).data.rank;
  const r = await admin('POST', `/users/${user.id}/rating`, { delta: 60 });
  assert.equal(r.data.from, before);
  assert.equal(r.data.to, 1);
  for (const [name, rule] of [['small', 'min_amount'], ['split', 'split_purchase'], ['teleport', 'velocity']]) assert.equal((await admin('POST', `/users/${user.id}/scenario`, { name })).data.payment.rule, rule);
  const geoTest = await admin('POST', `/users/${user.id}/geo`, { poiId: geo.museums[0].id, speedKmh: 40 });
  assert.match(geoTest.data.nudge.title, /проезжали мимо/);
  assert.equal((await admin('POST', `/users/${user.id}/geo`, { poiId: geo.museums[0].id, speedKmh: 40, force: false })).data.reason, 'no_consent');
});

/* ---------- Каналы уведомлений ---------- */
test('системный push и сообщение в приложении — разные каналы', async () => {
  const { token, user } = await login();
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  await call('POST', '/api/push/subscribe', { endpoint: 'https://push.example.com/u/' + user.id, keys: { p256dh: ua.getPublicKey().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') } }, token);
  const send = channel => admin('POST', '/notify', { userId: user.id, title: 'т', body: 'т', channel }).then(r => [r.data.inApp, r.data.push]);
  assert.deepEqual(await send('auto'), [0, 1], 'приложение закрыто → системный push');
  assert.deepEqual(await send('inapp'), [0, 0], 'внутри приложения показывать некому');
  const { data: { ticket } } = await call('POST', '/api/stream/ticket', {}, token);
  const ctrl = new AbortController();
  await fetch(`${base}/api/stream?ticket=${ticket}`, { signal: ctrl.signal });
  assert.deepEqual(await send('auto'), [1, 0], 'приложение открыто → внутри, без дубля push');
  assert.deepEqual(await send('push'), [0, 1]);
  ctrl.abort();
  await new Promise(r => setTimeout(r, 60));
  await call('PATCH', '/api/me', { notifyPrefs: { news: false, lishnee: true } }, token);
  assert.deepEqual(await send('auto'), [0, 0], 'группу «новости» пользователь отключил');
  assert.equal((await call('GET', '/api/me', null, token)).data.user.notifyPrefs.lishnee, undefined);
  assert.ok((await call('GET', '/api/me', null, token)).data.unread >= 5);
  await call('POST', '/api/notifications/read', {}, token);
  assert.equal((await call('GET', '/api/me', null, token)).data.unread, 0);
});

test('нативный push (APNs): подпись JWT, доставка и удаление недействительного токена', async () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'smile-apns-')), file = path.join(dir, 'key.p8');
  fs.writeFileSync(file, privateKey.export({ type: 'pkcs8', format: 'pem' }));
  const sent = []; let status = 200;
  const a = createApp({ dataDir: dir, adminToken: 'test-admin-token', log: () => {}, demoRivals: false, jobs: false, env: { APNS_KEY_FILE: file, APNS_KEY_ID: 'KEY1', APNS_TEAM_ID: 'TEAM1' },
    apnsSend: async (host, headers, body) => { sent.push({ host, headers, body: JSON.parse(body) }); return { status, text: '' }; } });
  assert.equal(a.services.apns.configured, true);
  const user = a.models.users.create('+79009998877', { name: 'Айфон' });
  a.models.nativeTokens.upsert(user.id, 'f'.repeat(64), 'ios', Date.now());
  const r = await a.services.notifier.deliver(user.id, { kind: 'system', title: 'Привет', body: 'Текст', url: '#home' });
  assert.equal(r.viaPush, 1);
  assert.equal(sent[0].headers['apns-topic'], 'com.smilepay.app');
  assert.equal(sent[0].body.aps.alert.title, 'Привет');
  const [h, c, s] = sent[0].headers.authorization.replace('bearer ', '').split('.');
  assert.ok(crypto.verify('sha256', Buffer.from(`${h}.${c}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
  status = 410;
  await a.services.notifier.deliver(user.id, { kind: 'system', title: 'x', body: 'y' });
  assert.equal(a.models.nativeTokens.countFor(user.id), 0);
  await a.stop();
});

test('токен iOS принимается и без ключа Apple, но сервер честно говорит, что доставки нет', async () => {
  const { token } = await login();
  const r = await call('POST', '/api/push/native', { token: 'a'.repeat(64), platform: 'ios' }, token);
  assert.deepEqual([r.status, r.data.delivery], [200, false]);
  assert.equal((await call('POST', '/api/push/native', { token: 'x' }, token)).status, 400);
});

/* ---------- По расписанию ---------- */
test('вечером напоминаем о серии один раз, в понедельник топ-3 получают призы', async () => {
  let t = Date.UTC(2026, 11, 2, 2);  // среда, 11:00 в Якутске
  const a = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'smile-job-')), adminToken: 'x', log: () => {}, demoRivals: false, jobs: false, now: () => t });
  const user = a.models.users.create('+79005556677', { name: 'Вика', now: t }), { payments, reminders, progress } = a.services;
  for (const d of [3, 2, 1]) await payments.record(a.models.users.byId(user.id), { terminalId: 'ykt-coffee-07', amount: 300, minutesAgo: d * 1440 });
  assert.equal(await reminders.streakRisk(), 0, 'утром не беспокоим');
  t += 9 * 3600e3;  // 20:00
  assert.equal(await reminders.streakRisk(), 1);
  assert.equal(await reminders.streakRisk(), 0, 'второй раз за вечер — нет');
  assert.equal(await reminders.weekPrizes(), 0);
  t += 5 * DAY;  // понедельник
  assert.equal(await reminders.weekPrizes(), 1);
  assert.equal(await reminders.weekPrizes(), 0);
  const p = progress.of(a.models.users.byId(user.id));
  assert.ok(p.ledger.some(e => e.sub === 'Приз рейтинга' && e.xp === 300));
  assert.ok(p.ledger.some(e => /город-победитель/.test(e.title) && e.xp === 50));
  assert.equal(progress.cashback(a.models.users.byId(user.id), { category: 'fuel', terminalId: 'ykt-fuel-04', amount: 1000 }).amount, 100, 'приз: 10% во всех точках');
  assert.equal(a.models.notifications.list(user.id)[0].kind, 'prize');
  await a.stop();
});

/* Серверная часть Сбер Улыбки: API + раздача приложения из dist/.
 * Без внешних зависимостей: node:http, node:sqlite, node:crypto.
 *
 * Аккаунты и вход: номер телефона → код из СМС (эмуляция Сбер ID) → сессия; IP и устройство каждой сессии.
 * Данные: оплаты с решением антифрода (те же правила, что в приложении, — dist/features.js), прогресс, настройки.
 * Уведомления: поток в открытое приложение (SSE) и Web Push, когда оно закрыто; «вы рядом с музеем».
 * Админка /admin: аккаунты, сессии с IP, оплаты, уведомления, журнал. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { open } = require('./db');
const push = require('./push');
const geo = require('./geo');
const catalog = require('../dist/offers.js');

const DIST = path.join(__dirname, '..', 'dist');
const DAY = 86400000, MIN = 60000;
const VERSION = '1.0.0';

// Правила антифрода — тот же файл, что работает в приложении: клиент и сервер решают одинаково,
// но решение сервера главное (клиенту нельзя доверять).
function loadFeatures() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(DIST, 'features.js'), 'utf8'), ctx);
  return ctx.window.smileFeatures;
}

const GOS = {
  'gos-power': 'Электроэнергия', 'gos-water': 'Вода и отопление', 'gos-tax': 'Налог на имущество',
  'gos-fine': 'Штраф ГИБДД', 'gos-kids': 'Детский сад'
};
const kindFor = c => ({ coffee: 'coffee', groceries: 'shop', food: 'food' })[c] || c;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.task': 'application/octet-stream', '.txt': 'text/plain; charset=utf-8' };

class HttpError extends Error {
  constructor(status, code, message, extra = {}) { super(message); this.status = status; this.code = code; this.extra = extra; }
}

function createApp(options = {}) {
  const config = {
    dataDir: options.dataDir || process.env.DATA_DIR || path.join(__dirname, 'data'),
    dbFile: options.dbFile || process.env.DB_PATH || null,
    smsMode: options.smsMode || process.env.SMS_MODE || 'demo',  // demo: код возвращается в ответе (СМС-шлюза в прототипе нет)
    trustProxy: options.trustProxy ?? process.env.TRUST_PROXY === '1',
    allowedOrigins: (options.allowedOrigins || process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
    pushSubject: options.pushSubject || process.env.PUSH_SUBJECT || 'mailto:team@polarx.example',
    fetchImpl: options.fetchImpl || fetch,
    log: options.log ?? (msg => console.log(msg))
  };
  fs.mkdirSync(config.dataDir, { recursive: true });
  const db = open(config.dbFile || path.join(config.dataDir, 'smilepay.db'));
  const features = loadFeatures();
  const vapid = push.loadVapid(config.dataDir);
  const secret = readOrCreate(path.join(config.dataDir, 'secret.key'), () => crypto.randomBytes(32).toString('hex'));
  const adminToken = options.adminToken || process.env.ADMIN_TOKEN || readOrCreate(path.join(config.dataDir, 'admin-token.txt'), () => crypto.randomBytes(18).toString('base64url'));

  /* ---------- Мелочи ---------- */
  const now = () => Date.now();
  const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
  const hmac = s => crypto.createHmac('sha256', secret).update(s).digest('hex');
  const q = sql => db.prepare(sql);

  function audit(action, req, userId = null, details = null) {
    q('INSERT INTO audit_log (ts, action, user_id, ip, user_agent, details) VALUES (?, ?, ?, ?, ?, ?)')
      .run(now(), action, userId, req?.ip || null, req?.ua || null, details ? JSON.stringify(details) : null);
  }

  // Ограничение частоты: фиксированное окно в памяти. Для одного сервера хватает; для нескольких — Redis.
  const buckets = new Map();
  function limit(key, max, windowMs) {
    const t = now(), b = buckets.get(key);
    if (!b || t >= b.reset) { buckets.set(key, { n: 1, reset: t + windowMs }); return; }
    if (++b.n > max) throw new HttpError(429, 'rate_limited', 'Слишком много запросов. Попробуйте чуть позже.', { retryAfter: Math.ceil((b.reset - t) / 1000) });
  }
  const sweep = setInterval(() => { const t = now(); for (const [k, b] of buckets) if (t >= b.reset) buckets.delete(k); }, MIN);
  sweep.unref();

  function normalizePhone(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (d.length === 11 && (d[0] === '7' || d[0] === '8')) d = d.slice(1);
    if (d.length !== 10 || d[0] !== '9') throw new HttpError(400, 'bad_phone', 'Нужен мобильный номер России: +7 9XX XXX-XX-XX');
    return '+7' + d;
  }
  const maskPhone = p => p.replace(/^(\+7)(\d{3})(\d{3})(\d{2})(\d{2})$/, '$1 $2 ***-**-$5');

  /* ---------- Пользователи и сессии ---------- */
  function userView(u) {
    return { id: u.id, phone: u.phone, name: u.name, createdAt: u.created_at, lastLoginAt: u.last_login_at,
      biometricsAt: u.biometrics_at, biometricsMethod: u.biometrics_method, notifyGeo: !!u.notify_geo };
  }

  function authenticate(req) {
    const m = /^Bearer\s+([\w-]{20,})$/.exec(req.headers.authorization || '');
    if (!m) throw new HttpError(401, 'no_session', 'Нужно войти');
    const s = q('SELECT * FROM sessions WHERE token_hash = ?').get(sha256(m[1]));
    if (!s || s.revoked_at || s.expires_at < now()) throw new HttpError(401, 'session_expired', 'Сессия закончилась, войдите снова');
    const user = q('SELECT * FROM users WHERE id = ?').get(s.user_id);
    if (!user) throw new HttpError(401, 'no_user', 'Аккаунт удалён');
    if (now() - s.last_seen_at > MIN || s.ip !== req.ip)
      q('UPDATE sessions SET last_seen_at = ?, ip = ? WHERE id = ?').run(now(), req.ip, s.id);
    return { user, session: s };
  }

  /* ---------- Оплаты и антифрод ---------- */
  const paymentView = p => ({ id: p.id, ts: p.ts, day: p.day, amount: p.amount, partner: p.partner, terminalId: p.terminal_id,
    category: p.category, kind: p.kind, lat: p.lat, lon: p.lon, member: p.member, card: p.card, counted: p.counted,
    rule: p.rule, reason: p.reason, refunded: !!p.refunded, source: 'server' });
  const history = userId => q('SELECT * FROM payments WHERE user_id = ? ORDER BY ts').all(userId).map(paymentView);

  function validPayment(body) {
    const id = String(body.id || '');
    if (!/^[\w-]{4,40}$/.test(id)) throw new HttpError(400, 'bad_id', 'Неверный id оплаты');
    const amount = Number(body.amount);
    if (!Number.isInteger(amount) || amount < 1 || amount > 1_000_000) throw new HttpError(400, 'bad_amount', 'Сумма от 1 до 1 000 000 ₽');
    const ts = Number(body.ts);
    // Время оплаты: в прототипе его присылает эмулятор терминала. Режим эксперта сдвигает дни, поэтому окно ±45 дней.
    if (!Number.isFinite(ts) || Math.abs(ts - now()) > 45 * DAY) throw new HttpError(400, 'bad_ts', 'Время оплаты вне допустимого окна');
    const day = Number(body.day);
    if (!Number.isInteger(day) || Math.abs(day - Math.floor(ts / DAY)) > 1) throw new HttpError(400, 'bad_day', 'День оплаты не совпадает со временем');
    const terminalId = String(body.terminalId || '');
    const partner = catalog.partners.find(p => p.id === terminalId);
    if (!partner && !GOS[terminalId]) throw new HttpError(400, 'unknown_terminal', 'Неизвестный терминал');
    const member = String(body.member || 'me').slice(0, 20);
    const card = String(body.card || 'card-4512').slice(0, 40);
    const p = partner || { id: terminalId, name: GOS[terminalId], category: 'utilities', lat: null, lon: null };
    return { id, ts, day, amount, terminalId, partner: p.name, category: p.category, kind: kindFor(p.category),
      lat: p.lat ?? null, lon: p.lon ?? null, member, card };
  }

  // Решение антифрода принимает сервер по своей истории оплат пользователя.
  function storePayment(user, event, req) {
    const existing = q('SELECT * FROM payments WHERE user_id = ? AND id = ?').get(user.id, event.id);
    if (existing) return { payment: paymentView(existing), duplicate: true };
    const verdict = features.evaluate(event, history(user.id));
    q(`INSERT INTO payments (user_id, id, ts, day, amount, terminal_id, partner, category, kind, lat, lon, member, card, counted, rule, reason, received_at, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(user.id, event.id, event.ts, event.day, event.amount, event.terminalId, event.partner, event.category, event.kind,
        event.lat, event.lon, event.member, event.card, verdict.counted, verdict.rule, verdict.reason, now(), req.ip);
    return { payment: paymentView(q('SELECT * FROM payments WHERE user_id = ? AND id = ?').get(user.id, event.id)), duplicate: false };
  }

  function summary(userId) {
    const r = q(`SELECT COUNT(*) AS total,
        SUM(CASE WHEN counted = 'full' AND refunded = 0 THEN 1 ELSE 0 END) AS counted,
        SUM(CASE WHEN counted = 'streak' AND refunded = 0 THEN 1 ELSE 0 END) AS streak_only,
        SUM(CASE WHEN counted = 'none' AND refunded = 0 THEN 1 ELSE 0 END) AS rejected,
        SUM(refunded) AS refunded, COALESCE(SUM(CASE WHEN refunded = 0 THEN amount END), 0) AS amount
      FROM payments WHERE user_id = ?`).get(userId);
    return { total: r.total, counted: r.counted || 0, streakOnly: r.streak_only || 0, rejected: r.rejected || 0, refunded: r.refunded || 0, amount: r.amount };
  }

  /* ---------- Уведомления: поток в приложение + Web Push ---------- */
  const streams = new Map();   // userId → Set(res)
  const tickets = new Map();   // одноразовый билет на поток: токен сессии не попадает в адрес и логи

  async function deliver(userId, msg) {
    const id = Number(q('INSERT INTO notifications (user_id, kind, poi_id, title, body, url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(userId, msg.kind, msg.poiId || null, msg.title, msg.body, msg.url || null, now()).lastInsertRowid);
    const note = { id, kind: msg.kind, title: msg.title, body: msg.body, url: msg.url || null, poiId: msg.poiId || null, createdAt: now() };
    let viaStream = 0, viaPush = 0;
    for (const res of streams.get(userId) || []) { res.write(`event: notification\ndata: ${JSON.stringify(note)}\n\n`); viaStream++; }
    const subs = q('SELECT * FROM push_subscriptions WHERE user_id = ?').all(userId);
    await Promise.all(subs.map(async sub => {
      try {
        const r = await push.send(sub, note, vapid, { subject: config.pushSubject, fetchImpl: config.fetchImpl });
        if (r.ok) { viaPush++; q('UPDATE push_subscriptions SET last_ok_at = ?, failures = 0 WHERE id = ?').run(now(), sub.id); }
        else if (r.gone) q('DELETE FROM push_subscriptions WHERE id = ?').run(sub.id);
        else q('UPDATE push_subscriptions SET failures = failures + 1 WHERE id = ?').run(sub.id);
      } catch { q('UPDATE push_subscriptions SET failures = failures + 1 WHERE id = ?').run(sub.id); }
    }));
    q('UPDATE notifications SET via_stream = ?, via_push = ? WHERE id = ?').run(viaStream, viaPush, id);
    return { ...note, viaStream, viaPush };
  }

  /* ---------- Маршруты API ---------- */
  const routes = [];
  const route = (method, pattern, handler, opts = {}) => routes.push({ method, pattern, handler, auth: opts.auth !== false, admin: !!opts.admin });

  route('GET', /^\/api\/health$/, () => ({ ok: true, version: VERSION, time: now(), sms: config.smsMode }), { auth: false });

  route('GET', /^\/api\/catalog$/, () => ({ partners: catalog.partners, categories: catalog.categories, offers: catalog.offers,
    museums: geo.museums.map(({ id, name, lat, lon }) => ({ id, name, lat, lon })) }), { auth: false });

  // Вход, шаг 1: код на телефон. В прототипе СМС-шлюза нет — в режиме demo код приходит в ответе.
  route('POST', /^\/api\/auth\/otp$/, async ({ req, body }) => {
    const phone = normalizePhone(body.phone);
    limit('otp-ip:' + req.ip, 20, 3600e3);
    limit('otp-phone:' + phone, 5, 3600e3);
    const last = q('SELECT created_at FROM otp_codes WHERE phone = ? ORDER BY created_at DESC LIMIT 1').get(phone);
    if (last && now() - last.created_at < 30e3)
      throw new HttpError(429, 'too_soon', 'Новый код можно запросить через 30 секунд', { retryAfter: Math.ceil((30e3 - (now() - last.created_at)) / 1000) });
    const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    q('INSERT INTO otp_codes (phone, code_hash, created_at, expires_at, ip) VALUES (?, ?, ?, ?, ?)').run(phone, hmac(phone + ':' + code), now(), now() + 5 * MIN, req.ip);
    audit('otp_request', req, null, { phone: maskPhone(phone) });
    if (config.smsMode !== 'demo') config.log(`[СМС] ${maskPhone(phone)}: код отправлен`);
    return { ok: true, phone, expiresIn: 300, resendIn: 30, ...(config.smsMode === 'demo' ? { devCode: code } : {}) };
  }, { auth: false });

  // Вход, шаг 2: проверка кода → аккаунт (создаётся при первом входе) → сессия.
  route('POST', /^\/api\/auth\/verify$/, async ({ req, body }) => {
    const phone = normalizePhone(body.phone);
    limit('verify-ip:' + req.ip, 30, 600e3);
    const otp = q('SELECT * FROM otp_codes WHERE phone = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1').get(phone);
    if (!otp || otp.expires_at < now()) throw new HttpError(400, 'code_expired', 'Код устарел, запросите новый');
    if (otp.attempts >= 5) throw new HttpError(429, 'too_many_attempts', 'Много неверных попыток, запросите новый код');
    const ok = crypto.timingSafeEqual(Buffer.from(otp.code_hash), Buffer.from(hmac(phone + ':' + String(body.code || '').trim())));
    if (!ok) {
      q('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(otp.id);
      audit('login_failed', req, null, { phone: maskPhone(phone) });
      throw new HttpError(400, 'wrong_code', 'Неверный код', { attemptsLeft: 4 - otp.attempts });
    }
    q('UPDATE otp_codes SET used_at = ? WHERE id = ?').run(now(), otp.id);
    let user = q('SELECT * FROM users WHERE phone = ?').get(phone);
    const isNew = !user;
    if (isNew) {
      q('INSERT INTO users (id, phone, created_at) VALUES (?, ?, ?)').run(crypto.randomUUID(), phone, now());
      user = q('SELECT * FROM users WHERE phone = ?').get(phone);
      audit('account_created', req, user.id, { phone: maskPhone(phone) });
    }
    q('UPDATE users SET last_login_at = ?, last_ip = ? WHERE id = ?').run(now(), req.ip, user.id);
    const token = crypto.randomBytes(32).toString('base64url');
    const deviceId = String(body.deviceId || '').replace(/[^\w-]/g, '').slice(0, 40) || null;
    q('INSERT INTO sessions (id, token_hash, user_id, device_id, ip, user_agent, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(crypto.randomUUID(), sha256(token), user.id, deviceId, req.ip, req.ua, now(), now(), now() + 30 * DAY);
    audit('login', req, user.id, { method: 'otp', deviceId });
    return { token, isNew, user: userView(q('SELECT * FROM users WHERE id = ?').get(user.id)) };
  }, { auth: false });

  route('POST', /^\/api\/auth\/logout$/, ({ req, me }) => {
    q('UPDATE sessions SET revoked_at = ? WHERE id = ?').run(now(), me.session.id);
    audit('logout', req, me.user.id);
    return { ok: true };
  });

  route('GET', /^\/api\/auth\/sessions$/, ({ me }) => ({
    sessions: q('SELECT id, device_id, ip, user_agent, created_at, last_seen_at FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ? ORDER BY last_seen_at DESC')
      .all(me.user.id, now()).map(s => ({ id: s.id, deviceId: s.device_id, ip: s.ip, userAgent: s.user_agent, createdAt: s.created_at, lastSeenAt: s.last_seen_at, current: s.id === me.session.id }))
  }));

  route('DELETE', /^\/api\/auth\/sessions\/([\w-]+)$/, ({ req, me, params }) => {
    const r = q('UPDATE sessions SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL').run(now(), params[0], me.user.id);
    if (!r.changes) throw new HttpError(404, 'not_found', 'Сессия не найдена');
    audit('session_revoked', req, me.user.id, { session: params[0] });
    return { ok: true };
  });

  // Профиль, прогресс и все оплаты — для нового устройства или после переустановки.
  route('GET', /^\/api\/me$/, ({ me }) => ({
    user: userView(me.user),
    state: me.user.state_json ? JSON.parse(me.user.state_json) : null,
    stateUpdatedAt: me.user.state_updated_at,
    payments: history(me.user.id),
    summary: summary(me.user.id)
  }));

  route('PATCH', /^\/api\/me$/, ({ req, me, body }) => {
    if (body.name !== undefined) {
      const name = String(body.name || '').trim().slice(0, 40) || null;
      q('UPDATE users SET name = ? WHERE id = ?').run(name, me.user.id);
    }
    if (body.notifyGeo !== undefined) {
      q('UPDATE users SET notify_geo = ? WHERE id = ?').run(body.notifyGeo ? 1 : 0, me.user.id);
      audit(body.notifyGeo ? 'geo_consent_on' : 'geo_consent_off', req, me.user.id);
    }
    return { user: userView(q('SELECT * FROM users WHERE id = ?').get(me.user.id)) };
  });

  // Настройки и прогресс мини-приложения (без оплат: они хранятся отдельно и проверяются антифродом).
  route('PUT', /^\/api\/me\/state$/, ({ me, body }) => {
    const state = body.state;
    if (!state || typeof state !== 'object' || Array.isArray(state)) throw new HttpError(400, 'bad_state', 'Нужен объект state');
    const { events, expert, dayOffset, ...rest } = state;
    const json = JSON.stringify(rest);
    if (json.length > 64 * 1024) throw new HttpError(413, 'too_large', 'Слишком большой прогресс');
    q('UPDATE users SET state_json = ?, state_updated_at = ? WHERE id = ?').run(json, now(), me.user.id);
    return { ok: true, updatedAt: now() };
  });

  // Биометрия: храним только факт и время. Снимков и видео лица на сервере нет.
  route('POST', /^\/api\/me\/biometrics$/, ({ req, me, body }) => {
    const method = body.method === 'smile-login' ? 'smile-login' : '4-pose';
    if (method === '4-pose') q('UPDATE users SET biometrics_at = ?, biometrics_method = ? WHERE id = ?').run(now(), method, me.user.id);
    audit(method === '4-pose' ? 'biometrics_enrolled' : 'login_smile', req, me.user.id);
    return { user: userView(q('SELECT * FROM users WHERE id = ?').get(me.user.id)) };
  });

  // Удалить аккаунт и все данные — право пользователя (152-ФЗ).
  route('DELETE', /^\/api\/me$/, ({ req, me }) => {
    const id = me.user.id;
    db.exec('BEGIN');
    try {
      for (const t of ['payments', 'push_subscriptions', 'notifications', 'geo_last', 'sessions']) q(`DELETE FROM ${t} WHERE user_id = ?`).run(id);
      q('DELETE FROM otp_codes WHERE phone = ?').run(me.user.phone);
      q('DELETE FROM users WHERE id = ?').run(id);
      db.exec('COMMIT');
    } catch (err) { db.exec('ROLLBACK'); throw err; }
    audit('account_deleted', req, id);
    return { ok: true };
  });

  route('POST', /^\/api\/payments$/, ({ req, me, body }) => {
    limit('pay:' + me.user.id, 60, MIN);
    const { payment, duplicate } = storePayment(me.user, validPayment(body), req);
    if (!duplicate) audit('payment', req, me.user.id, { id: payment.id, amount: payment.amount, counted: payment.counted, rule: payment.rule });
    return { payment, duplicate, summary: summary(me.user.id) };
  });

  // Перенос оплат, сделанных до входа или без сети: по порядку времени, каждая — через антифрод.
  route('POST', /^\/api\/payments\/bulk$/, ({ req, me, body }) => {
    const list = Array.isArray(body.events) ? body.events : [];
    if (list.length > 500) throw new HttpError(413, 'too_many', 'Не больше 500 оплат за раз');
    const events = list.map(validPayment).sort((a, b) => a.ts - b.ts);
    const out = [];
    db.exec('BEGIN');
    try { for (const e of events) out.push(storePayment(me.user, e, req).payment); db.exec('COMMIT'); }
    catch (err) { db.exec('ROLLBACK'); throw err; }
    const refunded = new Set((Array.isArray(body.refunded) ? body.refunded : []).map(String));
    for (const id of refunded) q('UPDATE payments SET refunded = 1, rule = ?, reason = ? WHERE user_id = ? AND id = ?').run('refund', 'Покупка возвращена: награда за неё отменена.', me.user.id, id);
    audit('payments_sync', req, me.user.id, { count: events.length });
    return { payments: history(me.user.id), summary: summary(me.user.id) };
  });

  route('POST', /^\/api\/payments\/([\w-]+)\/refund$/, ({ req, me, params }) => {
    const r = q('UPDATE payments SET refunded = 1, rule = ?, reason = ? WHERE user_id = ? AND id = ? AND refunded = 0')
      .run('refund', 'Покупка возвращена: награда за неё отменена.', me.user.id, params[0]);
    if (!r.changes) throw new HttpError(404, 'not_found', 'Оплата не найдена или уже возвращена');
    audit('refund', req, me.user.id, { id: params[0] });
    return { payment: paymentView(q('SELECT * FROM payments WHERE user_id = ? AND id = ?').get(me.user.id, params[0])), summary: summary(me.user.id) };
  });

  /* Геопозиция → «вы рядом». Только с согласия (notify_geo), не чаще раза в сутки про одно место и 3 раз в день всего.
   * Координаты храним только последние и округлёнными до ~10 м: истории перемещений на сервере нет. */
  route('POST', /^\/api\/geo$/, async ({ me, body }) => {
    const lat = Number(body.lat), lon = Number(body.lon);
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) throw new HttpError(400, 'bad_coords', 'Неверные координаты');
    limit('geo:' + me.user.id, 12, MIN);
    if (!me.user.notify_geo) return { nudge: null, reason: 'no_consent' };
    const t = now(), prev = q('SELECT * FROM geo_last WHERE user_id = ?').get(me.user.id);
    let speedKmh = Number.isFinite(Number(body.speed)) && body.speed !== null ? Number(body.speed) * 3.6 : null;
    if (speedKmh == null && prev && t - prev.ts < 10 * MIN && t > prev.ts)
      speedKmh = geo.distanceM(prev, { lat, lon }) / 1000 / ((t - prev.ts) / 3600e3);
    q('INSERT INTO geo_last (user_id, lat, lon, ts) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET lat = excluded.lat, lon = excluded.lon, ts = excluded.ts')
      .run(me.user.id, Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4, t);
    const hit = geo.nearest({ lat, lon });
    if (!hit) return { nudge: null, reason: 'nothing_near' };
    if (q('SELECT 1 FROM notifications WHERE user_id = ? AND poi_id = ? AND created_at > ?').get(me.user.id, hit.poi.id, t - geo.rules.poiCooldownMs))
      return { nudge: null, reason: 'cooldown', poi: hit.poi.name };
    const today = q("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND kind LIKE 'geo_%' AND created_at > ?").get(me.user.id, t - DAY).n;
    if (today >= geo.rules.dailyLimit) return { nudge: null, reason: 'daily_limit' };
    const msg = geo.message(hit, speedKmh);
    const nudge = await deliver(me.user.id, { ...msg, poiId: hit.poi.id, url: hit.poi.kind === 'museum' ? '#smilepay' : '#quests' });
    return { nudge, distance: Math.round(hit.dist), speedKmh: speedKmh == null ? null : Math.round(speedKmh) };
  });

  route('GET', /^\/api\/notifications$/, ({ me }) => ({
    notifications: q('SELECT id, kind, title, body, url, poi_id AS poiId, created_at AS createdAt, read_at AS readAt FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30').all(me.user.id)
  }));
  route('POST', /^\/api\/notifications\/(\d+)\/read$/, ({ me, params }) => {
    q('UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL').run(now(), Number(params[0]), me.user.id);
    return { ok: true };
  });

  route('GET', /^\/api\/push\/key$/, () => ({ publicKey: vapid.publicKey }), { auth: false });
  route('POST', /^\/api\/push\/subscribe$/, ({ req, me, body }) => {
    const endpoint = String(body.endpoint || ''), p256dh = String(body.keys?.p256dh || ''), auth = String(body.keys?.auth || '');
    if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000) throw new HttpError(400, 'bad_endpoint', 'Неверная подписка');
    if (Buffer.from(p256dh, 'base64url').length !== 65 || Buffer.from(auth, 'base64url').length !== 16) throw new HttpError(400, 'bad_keys', 'Неверные ключи подписки');
    q(`INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, failures = 0`)
      .run(me.user.id, endpoint, p256dh, auth, now());
    audit('push_subscribed', req, me.user.id);
    return { ok: true };
  });
  route('POST', /^\/api\/push\/unsubscribe$/, ({ me, body }) => {
    q('DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?').run(me.user.id, String(body.endpoint || ''));
    return { ok: true };
  });
  route('POST', /^\/api\/push\/test$/, async ({ me }) => {
    limit('pushtest:' + me.user.id, 5, MIN);
    return { notification: await deliver(me.user.id, { kind: 'system', title: 'Сбер Улыбка', body: 'Уведомления работают. Будем подсказывать, где рядом можно заплатить улыбкой.', url: '#home' }) };
  });

  route('POST', /^\/api\/stream\/ticket$/, ({ me }) => {
    const ticket = crypto.randomBytes(18).toString('base64url');
    tickets.set(ticket, { userId: me.user.id, exp: now() + MIN });
    return { ticket };
  });

  /* ---------- Админка ---------- */
  route('GET', /^\/api\/admin\/overview$/, ({ req }) => {
    audit('admin_view', req);
    const count = t => q(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
    return {
      counts: { users: count('users'), sessions: q('SELECT COUNT(*) AS n FROM sessions WHERE revoked_at IS NULL AND expires_at > ?').get(now()).n,
        payments: count('payments'), notifications: count('notifications'), pushSubscriptions: count('push_subscriptions') },
      users: q(`SELECT u.*, (SELECT COUNT(*) FROM payments p WHERE p.user_id = u.id) AS payments,
                (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > ?) AS sessions
                FROM users u ORDER BY created_at DESC LIMIT 100`).all(now())
        .map(u => ({ ...userView(u), lastIp: u.last_ip, payments: u.payments, sessions: u.sessions, hasState: !!u.state_json })),
      sessions: q(`SELECT s.id, s.device_id, s.ip, s.user_agent, s.created_at, s.last_seen_at, s.revoked_at, u.phone FROM sessions s JOIN users u ON u.id = s.user_id ORDER BY s.last_seen_at DESC LIMIT 50`).all(),
      payments: q(`SELECT p.id, p.ts, p.amount, p.partner, p.counted, p.rule, p.refunded, p.ip, u.phone FROM payments p JOIN users u ON u.id = p.user_id ORDER BY p.received_at DESC LIMIT 50`).all(),
      notifications: q(`SELECT n.id, n.kind, n.title, n.created_at, n.via_stream, n.via_push, u.phone FROM notifications n JOIN users u ON u.id = n.user_id ORDER BY n.id DESC LIMIT 50`).all(),
      audit: q('SELECT a.ts, a.action, a.ip, a.details, u.phone FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 100').all()
    };
  }, { auth: false, admin: true });

  route('POST', /^\/api\/admin\/notify$/, async ({ req, body }) => {
    const title = String(body.title || '').trim().slice(0, 80), text = String(body.body || '').trim().slice(0, 240);
    if (!title || !text) throw new HttpError(400, 'bad_message', 'Нужны заголовок и текст');
    const users = body.userId ? q('SELECT id FROM users WHERE id = ?').all(String(body.userId)) : q('SELECT id FROM users').all();
    const sent = [];
    for (const u of users) sent.push(await deliver(u.id, { kind: 'system', title, body: text, url: '#home' }));
    audit('admin_notify', req, null, { users: users.length });
    return { sent: sent.length };
  }, { auth: false, admin: true });

  /* ---------- HTTP ---------- */
  function clientIp(req) {
    const fwd = config.trustProxy && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    return (fwd || req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  }

  function originAllowed(req) {
    const origin = req.headers.origin;
    if (!origin) return true;
    const proto = config.trustProxy && req.headers['x-forwarded-proto'] ? req.headers['x-forwarded-proto'] : 'http';
    return origin === `${proto}://${req.headers.host}` || origin === `https://${req.headers.host}` ||
      origin === 'capacitor://localhost' || config.allowedOrigins.includes(origin);
  }

  function readBody(req) {
    return new Promise((resolve, reject) => {
      if (req.method === 'GET' || req.method === 'HEAD') return resolve({});
      let size = 0; const chunks = [];
      req.on('data', c => {
        size += c.length;
        if (size > 256 * 1024) { reject(new HttpError(413, 'too_large', 'Слишком большой запрос')); req.destroy(); }
        else chunks.push(c);
      });
      req.on('end', () => {
        if (!size) return resolve({});
        try { const v = JSON.parse(Buffer.concat(chunks).toString('utf8')); resolve(v && typeof v === 'object' ? v : {}); }
        catch { reject(new HttpError(400, 'bad_json', 'Тело запроса — не JSON')); }
      });
      req.on('error', reject);
    });
  }

  function send(res, status, data, extraHeaders = {}) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders });
    res.end(JSON.stringify(data));
  }

  function openStream(req, res, url) {
    const t = tickets.get(url.searchParams.get('ticket') || '');
    tickets.delete(url.searchParams.get('ticket') || '');
    if (!t || t.exp < now()) return send(res, 401, { error: 'bad_ticket', message: 'Нужен свежий билет на поток' });
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 5000\n\nevent: hello\ndata: {}\n\n');
    if (!streams.has(t.userId)) streams.set(t.userId, new Set());
    streams.get(t.userId).add(res);
    const beat = setInterval(() => res.write(': ping\n\n'), 25e3);
    req.on('close', () => { clearInterval(beat); streams.get(t.userId)?.delete(res); });
  }

  function serveStatic(req, res, url) {
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/admin' || rel === '/admin/') {
      res.writeHead(200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(path.join(__dirname, 'admin.html')));
    }
    if (rel === '/') rel = '/index.html';
    const file = path.normalize(path.join(DIST, rel));
    if (!file.startsWith(DIST + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  }

  async function handle(req, res) {
    req.ip = clientIp(req);
    req.ua = String(req.headers['user-agent'] || '').slice(0, 200);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
    const url = new URL(req.url, 'http://local');
    if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url);

    const origin = req.headers.origin;
    if (origin && originAllowed(req)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      if (!originAllowed(req)) { res.writeHead(403); return res.end(); }
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Admin-Token', 'Access-Control-Max-Age': '600' });
      return res.end();
    }
    try {
      if (!originAllowed(req)) throw new HttpError(403, 'bad_origin', 'Запрос с чужого сайта');
      limit('ip:' + req.ip, 600, MIN);
      if (req.method === 'GET' && url.pathname === '/api/stream') return openStream(req, res, url);
      const r = routes.find(x => x.method === req.method && x.pattern.test(url.pathname));
      if (!r) throw new HttpError(404, 'not_found', 'Нет такого метода API');
      const params = r.pattern.exec(url.pathname).slice(1);
      if (r.admin) {
        const given = String(req.headers['x-admin-token'] || '');
        if (given.length !== adminToken.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(adminToken)))
          throw new HttpError(401, 'admin_only', 'Нужен ключ администратора');
      }
      const body = await readBody(req);
      const me = r.auth ? authenticate(req) : null;
      const out = await r.handler({ req, res, url, body, params, me });
      send(res, 200, out);
    } catch (err) {
      if (err instanceof HttpError) {
        send(res, err.status, { error: err.code, message: err.message, ...err.extra }, err.extra.retryAfter ? { 'Retry-After': String(err.extra.retryAfter) } : {});
      } else {
        config.log('Ошибка API: ' + (err?.stack || err));
        send(res, 500, { error: 'server_error', message: 'Ошибка сервера' });
      }
    }
  }

  const server = http.createServer((req, res) => { handle(req, res); });
  // Остановка: сначала закрываем открытые потоки уведомлений, иначе сервер ждёт их вечно.
  function stop() {
    return new Promise(resolve => {
      clearInterval(sweep);
      for (const set of streams.values()) for (const r of set) r.end();
      server.close(() => { db.close(); resolve(); });
      server.closeAllConnections?.();
    });
  }
  return { server, stop, db, config, adminToken, vapid, deliver };
}

function readOrCreate(file, make) {
  try { const v = fs.readFileSync(file, 'utf8').trim(); if (v) return v; } catch {}
  const v = make();
  fs.writeFileSync(file, v, { mode: 0o600 });
  return v;
}

module.exports = { createApp };

/* Сервер Сбер Улыбки — точка сборки (MVC):
 *   models/       Model: SQL и таблицы (users, sessions, payments, notifications…)
 *   views/        View: как данные выглядят в ответах API (без хэшей и служебных полей)
 *   controllers/  Controller: маршруты API — auth, me, payments, social (рейтинг, «рядом», пуши), admin (защищённая панель), metrics (DAU/MAU, Grafana)
 *   services/     бизнес-логика: антифрод, рейтинг города, уведомления (SSE + Web Push), геоточки, демо-соперники
 *   http/         HTTP-слой: тело запроса, IP, CORS, ограничение частоты, маршрутизатор
 * Без внешних зависимостей: node:http, node:sqlite, node:crypto. Раздаёт и приложение из dist/. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { open } = require('./db');
const kit = require('./http/kit');
const push = require('./services/push');
const geo = require('./services/geo');

const DIST = path.join(__dirname, '..', 'dist');
const VERSION = '1.1.0';
const MIN = 60000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.task': 'application/octet-stream', '.txt': 'text/plain; charset=utf-8' };

function readOrCreate(file, make) {
  try { const v = fs.readFileSync(file, 'utf8').trim(); if (v) return v; } catch {}
  const v = make(); fs.writeFileSync(file, v, { mode: 0o600 }); return v;
}

function createApp(options = {}) {
  const config = {
    dataDir: options.dataDir || process.env.DATA_DIR || path.join(__dirname, 'data'),
    dbFile: options.dbFile || process.env.DB_PATH || null,
    smsMode: options.smsMode || process.env.SMS_MODE || 'demo',  // demo: код в ответе API (СМС-шлюза в прототипе нет)
    trustProxy: options.trustProxy ?? process.env.TRUST_PROXY === '1',
    allowedOrigins: (options.allowedOrigins || process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
    pushSubject: options.pushSubject || process.env.PUSH_SUBJECT || 'mailto:team@polarx.example',
    fetchImpl: options.fetchImpl || fetch,
    log: options.log ?? (msg => console.log(msg)),
    demoRivals: options.demoRivals ?? (process.env.DEMO_RIVALS !== '0')
  };
  fs.mkdirSync(config.dataDir, { recursive: true });
  const now = options.now || Date.now;
  const db = open(config.dbFile || path.join(config.dataDir, 'smilepay.db'));
  const models = require('./models')(db);
  const vapid = push.loadVapid(config.dataDir);
  const secret = readOrCreate(path.join(config.dataDir, 'secret.key'), () => crypto.randomBytes(32).toString('hex'));
  const adminToken = options.adminToken || process.env.ADMIN_TOKEN || readOrCreate(path.join(config.dataDir, 'admin-token.txt'), () => crypto.randomBytes(18).toString('base64url'));
  const limiter = kit.createLimiter(now);

  const services = { geo, push, antifraud: require('./services/antifraud'), apns: require('./services/apns')({ env: options.env || process.env, now, ...(options.apnsSend ? { send: options.apnsSend } : {}) }) };
  services.notifier = require('./services/notifier')({ models, vapid, config, now, apns: services.apns });
  services.leaderboard = require('./services/leaderboard')({ models, now });
  services.progress = require('./services/progress')({ models, now });
  services.payments = require('./services/payments')({ models, services, now });
  services.nearby = require('./services/nearby')({ models, notifier: services.notifier, now });
  services.reminders = require('./services/reminders')({ models, services, now });
  services.adminAuth = require('./services/admin-auth')({ adminToken, now });
  services.metrics = require('./services/metrics')({ models, now });
  if (config.smsMode === 'demo' && config.demoRivals) require('./services/demo')({ models, now }).seed();

  const ctx = {
    models, services, config, vapid, now, version: VERSION, HttpError: kit.HttpError, limit: limiter.limit,
    sha256: s => crypto.createHash('sha256').update(s).digest('hex'),
    hmac: s => crypto.createHmac('sha256', secret).update(s).digest('hex')
  };
  const router = kit.createRouter();
  for (const c of ['auth', 'me', 'payments', 'social', 'admin', 'metrics']) router.add(require('./controllers/' + c)(ctx));

  // Кто делает запрос: токен сессии → пользователь. Активность и IP сессии обновляются раз в минуту.
  function authenticate(req) {
    const m = /^Bearer\s+([\w-]{20,})$/.exec(req.headers.authorization || '');
    if (!m) throw new kit.HttpError(401, 'no_session', 'Нужно войти');
    const s = models.sessions.byTokenHash(ctx.sha256(m[1]));
    if (!s || s.revoked_at || s.expires_at < now()) throw new kit.HttpError(401, 'session_expired', 'Сессия закончилась, войдите снова');
    const user = models.users.byId(s.user_id);
    if (!user) throw new kit.HttpError(401, 'no_user', 'Аккаунт удалён');
    if (now() - s.last_seen_at > MIN || s.ip !== req.ip) models.sessions.touch(s.id, req.ip, now());
    services.metrics.touch(user.id);  // заход за день — для DAU/MAU
    return { user, session: s };
  }

  function serveStatic(req, res, url) {
    let rel = decodeURIComponent(url.pathname);
    // Админ-панель — отдельные файлы вне приложения, со строгой политикой безопасности.
    const panel = { '/admin': 'index.html', '/admin/': 'index.html', '/admin/admin.css': 'admin.css', '/admin/admin.js': 'admin.js',
      '/admin/metrics.js': 'metrics.js', '/admin/stand': 'stand.html', '/admin/stand.css': 'stand.css', '/admin/stand.js': 'stand.js' }[rel];
    if (panel) {
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(panel)], 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
      return res.end(fs.readFileSync(path.join(__dirname, 'admin', panel)));
    }
    if (rel === '/') rel = '/index.html';
    const file = path.normalize(path.join(DIST, rel));
    if (!file.startsWith(DIST + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });  // без устаревших копий; офлайн — через service worker
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  }

  async function handle(req, res) {
    req.ip = kit.clientIp(req, config.trustProxy);
    req.ua = String(req.headers['user-agent'] || '').slice(0, 200);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');  // OpenStreetMap не отдаёт плитки карты без Referer
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
    const url = new URL(req.url, 'http://local');
    if (url.pathname === '/metrics') url.pathname = '/api/admin/metrics/prometheus';  // привычный адрес для Prometheus и Grafana
    if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url);
    const origin = req.headers.origin, allowed = kit.originAllowed(req, config);
    if (origin && allowed) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
    if (req.method === 'OPTIONS') {
      if (!allowed) { res.writeHead(403); return res.end(); }
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Admin-Token', 'Access-Control-Max-Age': '600' });
      return res.end();
    }
    try {
      if (!allowed) throw new kit.HttpError(403, 'bad_origin', 'Запрос с чужого сайта');
      limiter.limit('ip:' + req.ip, 600, MIN);
      if (req.method === 'GET' && url.pathname === '/api/stream') {
        if (!services.notifier.open(req, res, url.searchParams.get('ticket') || '')) kit.sendJson(res, 401, { error: 'bad_ticket', message: 'Нужен свежий билет на поток' });
        return;
      }
      const r = router.match(req.method, url.pathname);
      if (!r) throw new kit.HttpError(404, 'not_found', 'Нет такого метода API');
      if (r.admin && !services.adminAuth.check(req)) throw new kit.HttpError(401, 'admin_only', 'Нужен вход в админ-панель');
      const body = await kit.readBody(req);
      let me = null;
      if (r.auth === true) me = authenticate(req);
      else if (r.auth === 'optional') { try { me = authenticate(req); } catch {} }
      const out = await r.handler({ req, res, url, body, params: r.params, me });
      if (out instanceof kit.Raw) { res.writeHead(200, { 'Content-Type': out.type, 'Cache-Control': 'no-store' }); res.end(out.body); }
      else kit.sendJson(res, 200, out);
    } catch (err) {
      if (err instanceof kit.HttpError) kit.sendJson(res, err.status, { error: err.code, message: err.message, ...err.extra }, err.extra.retryAfter ? { 'Retry-After': String(err.extra.retryAfter) } : {});
      else { config.log('Ошибка API: ' + (err?.stack || err)); kit.sendJson(res, 500, { error: 'server_error', message: 'Ошибка сервера' }); }
    }
  }

  const server = http.createServer((req, res) => { handle(req, res); });
  const stopJobs = options.jobs === false ? () => {} : services.reminders.start();
  // Остановка: сначала закрываем потоки уведомлений, иначе сервер ждёт их вечно.
  function stop() {
    return new Promise(resolve => {
      limiter.stop(); stopJobs(); services.notifier.closeAll();
      server.close(() => { db.close(); resolve(); });
      server.closeAllConnections?.();
    });
  }
  return { server, stop, db, config, adminToken, vapid, models, services };
}

module.exports = { createApp };

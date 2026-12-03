/* HTTP-слой: ошибки, тело запроса, IP, CORS, ограничение частоты, маршрутизатор.
 * Здесь нет бизнес-логики — только то, что нужно любому JSON API. */
'use strict';

class HttpError extends Error {
  constructor(status, code, message, extra = {}) { super(message); this.status = status; this.code = code; this.extra = extra; }
}

// Ответ не в JSON (например, метрики в формате Prometheus): обработчик возвращает new Raw(текст, тип).
class Raw {
  constructor(body, type) { this.body = body; this.type = type; }
}

function clientIp(req, trustProxy) {
  const fwd = trustProxy && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return (fwd || req.socket.remoteAddress || '').replace(/^::ffff:/, '');
}

function originAllowed(req, { trustProxy, allowedOrigins }) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const proto = trustProxy && req.headers['x-forwarded-proto'] ? req.headers['x-forwarded-proto'] : 'http';
  return origin === `${proto}://${req.headers.host}` || origin === `https://${req.headers.host}` ||
    origin === 'capacitor://localhost' || allowedOrigins.includes(origin);
}

function readBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    if (req.method === 'GET' || req.method === 'HEAD') return resolve({});
    let size = 0; const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > maxBytes) { reject(new HttpError(413, 'too_large', 'Слишком большой запрос')); req.destroy(); }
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

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders });
  res.end(JSON.stringify(data));
}

// Ограничение частоты: фиксированное окно в памяти. Для одного сервера хватает; для нескольких — Redis.
function createLimiter(now = Date.now) {
  const buckets = new Map();
  const timer = setInterval(() => { const t = now(); for (const [k, b] of buckets) if (t >= b.reset) buckets.delete(k); }, 60000);
  timer.unref();
  function limit(key, max, windowMs) {
    const t = now(), b = buckets.get(key);
    if (!b || t >= b.reset) { buckets.set(key, { n: 1, reset: t + windowMs }); return; }
    if (++b.n > max) throw new HttpError(429, 'rate_limited', 'Слишком много запросов. Попробуйте чуть позже.', { retryAfter: Math.ceil((b.reset - t) / 1000) });
  }
  return { limit, stop: () => clearInterval(timer) };
}

// Маршрутизатор: контроллеры отдают списки маршрутов [метод, шаблон, обработчик, {auth, admin}].
function createRouter() {
  const routes = [];
  return {
    add(list) { for (const [method, pattern, handler, opts = {}] of list) routes.push({ method, pattern, handler, auth: opts.auth === undefined ? true : opts.auth, admin: !!opts.admin }); },
    match(method, pathname) {
      const r = routes.find(x => x.method === method && x.pattern.test(pathname));
      return r ? { ...r, params: r.pattern.exec(pathname).slice(1) } : null;
    }
  };
}

module.exports = { HttpError, Raw, clientIp, originAllowed, readBody, sendJson, createLimiter, createRouter };

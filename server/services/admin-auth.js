/* Вход в админ-панель. Ключ вводится один раз, дальше — короткая сессия в cookie HttpOnly + SameSite=Strict
 * (скрипт страницы её не видит, чужой сайт не отправит). Для автотестов и скриптов — заголовок X-Admin-Token,
 * для Prometheus и Grafana — Authorization: Bearer <ключ>. */
'use strict';
const crypto = require('node:crypto');
const TTL = 8 * 3600e3, COOKIE = 'smile_admin';
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));

module.exports = ({ adminToken, now }) => {
  const sessions = new Map();  // хэш токена → срок
  const cookieOf = req => /(?:^|;\s*)smile_admin=([\w-]+)/.exec(req.headers.cookie || '')?.[1] || '';
  const hash = t => sha(t).toString('hex');
  return {
    login(key) {
      if (!same(key, adminToken)) return null;
      for (const [h, exp] of sessions) if (exp < now()) sessions.delete(h);
      const t = crypto.randomBytes(32).toString('base64url');
      sessions.set(hash(t), now() + TTL);
      return t;
    },
    check(req) {
      if (req.headers['x-admin-token']) return same(req.headers['x-admin-token'], adminToken);
      // Prometheus и Grafana передают ключ как Bearer. Другой Bearer (сессия приложения) — дальше проверяется cookie.
      const bearer = /^Bearer\s+(\S+)$/.exec(req.headers.authorization || '')?.[1];
      if (bearer && same(bearer, adminToken)) return true;
      const c = cookieOf(req);
      return !!c && (sessions.get(hash(c)) || 0) > now();
    },
    logout(req) { sessions.delete(hash(cookieOf(req))); },
    cookie: (t, secure) => `${COOKIE}=${t}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${t ? TTL / 1000 : 0}${secure ? '; Secure' : ''}`
  };
};

/* Controller: вход по номеру и коду из СМС (эмуляция Сбер ID), сессии, выход. */
'use strict';
const crypto = require('node:crypto');
const V = require('../views/presenters');
const MIN = 60000, DAY = 86400000;

function normalizePhone(raw, HttpError) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.length === 11 && (d[0] === '7' || d[0] === '8')) d = d.slice(1);
  if (d.length !== 10 || d[0] !== '9') throw new HttpError(400, 'bad_phone', 'Нужен мобильный номер России: +7 9XX XXX-XX-XX');
  return '+7' + d;
}

module.exports = ({ models, services, config, limit, now, hmac, sha256, HttpError }) => [
  // Шаг 1: код на телефон. СМС-шлюза в прототипе нет — в режиме demo код приходит в ответе.
  ['POST', /^\/api\/auth\/otp$/, async ({ req, body }) => {
    const phone = normalizePhone(body.phone, HttpError);
    limit('otp-ip:' + req.ip, 20, 3600e3);
    limit('otp-phone:' + phone, 5, 3600e3);
    const last = models.otp.last(phone);
    if (last && now() - last.created_at < 30e3)
      throw new HttpError(429, 'too_soon', 'Новый код можно запросить через 30 секунд', { retryAfter: Math.ceil((30e3 - (now() - last.created_at)) / 1000) });
    const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    models.otp.create(phone, hmac(phone + ':' + code), req.ip, now(), 5 * MIN);
    models.audit.log('otp_request', req, null, { phone: V.maskPhone(phone) }, now());
    if (config.smsMode !== 'demo') config.log(`[СМС] ${V.maskPhone(phone)}: код отправлен`);
    return { ok: true, phone, expiresIn: 300, resendIn: 30, ...(config.smsMode === 'demo' ? { devCode: code } : {}) };
  }, { auth: false }],

  // Шаг 2: проверка кода → аккаунт (создаётся при первом входе) → сессия.
  ['POST', /^\/api\/auth\/verify$/, async ({ req, body }) => {
    const phone = normalizePhone(body.phone, HttpError);
    limit('verify-ip:' + req.ip, 30, 600e3);
    const otp = models.otp.latestUnused(phone);
    if (!otp || otp.expires_at < now()) throw new HttpError(400, 'code_expired', 'Код устарел, запросите новый');
    if (otp.attempts >= 5) throw new HttpError(429, 'too_many_attempts', 'Много неверных попыток, запросите новый код');
    const ok = crypto.timingSafeEqual(Buffer.from(otp.code_hash), Buffer.from(hmac(phone + ':' + String(body.code || '').trim())));
    if (!ok) {
      models.otp.addAttempt(otp.id);
      models.audit.log('login_failed', req, null, { phone: V.maskPhone(phone) }, now());
      throw new HttpError(400, 'wrong_code', 'Неверный код', { attemptsLeft: 4 - otp.attempts });
    }
    models.otp.markUsed(otp.id, now());
    let user = models.users.byPhone(phone);
    const isNew = !user;
    if (isNew) {
      const name = String(body.name || '').trim().slice(0, 40) || null;
      user = models.users.create(phone, { name, now: now() });
      models.audit.log('account_created', req, user.id, { phone: V.maskPhone(phone) }, now());
    }
    models.users.touchLogin(user.id, req.ip, now());
    const token = crypto.randomBytes(32).toString('base64url');
    const deviceId = String(body.deviceId || '').replace(/[^\w-]/g, '').slice(0, 40) || null;
    models.sessions.create({ tokenHash: sha256(token), userId: user.id, deviceId, ip: req.ip, ua: req.ua, now: now(), ttl: 30 * DAY });
    models.audit.log('login', req, user.id, { method: 'otp', deviceId }, now());
    services.metrics.touch(user.id);  // вход — тоже заход за день
    return { token, isNew, user: V.user(models.users.byId(user.id)) };
  }, { auth: false }],

  ['POST', /^\/api\/auth\/logout$/, ({ req, me }) => {
    models.sessions.revoke(me.session.id, now());
    models.audit.log('logout', req, me.user.id, null, now());
    return { ok: true };
  }],

  ['GET', /^\/api\/auth\/sessions$/, ({ me }) => ({ sessions: models.sessions.active(me.user.id, now()).map(s => V.session(s, me.session.id)) })],

  ['DELETE', /^\/api\/auth\/sessions\/([\w-]+)$/, ({ req, me, params }) => {
    if (!models.sessions.revokeOwn(params[0], me.user.id, now())) throw new HttpError(404, 'not_found', 'Сессия не найдена');
    models.audit.log('session_revoked', req, me.user.id, { session: params[0] }, now());
    return { ok: true };
  }]
];

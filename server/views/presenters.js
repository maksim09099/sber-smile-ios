/* View: как данные из базы выглядят в ответах API. Контроллеры отдают только эти представления,
 * поэтому лишние поля (хэши, служебные колонки) наружу не попадают. */
'use strict';

const maskPhone = p => String(p).replace(/^(\+7)(\d{3})(\d{3})(\d{2})(\d{2})$/, '$1 $2 ***-**-$5');
const displayName = u => (u.name && u.name.trim()) || `Улыбка ••${String(u.phone).slice(-2)}`;

const user = u => ({
  id: u.id, phone: u.phone, name: u.name, displayName: displayName(u), createdAt: u.created_at, lastLoginAt: u.last_login_at,
  biometricsAt: u.biometrics_at, biometricsMethod: u.biometrics_method, notifyGeo: !!u.notify_geo
});

const payment = p => ({
  id: p.id, ts: p.ts, day: p.day, amount: p.amount, partner: p.partner, terminalId: p.terminal_id,
  category: p.category, kind: p.kind, lat: p.lat, lon: p.lon, member: p.member, card: p.card, counted: p.counted,
  rule: p.rule, reason: p.reason, refunded: !!p.refunded, source: 'server'
});

const session = (s, currentId) => ({
  id: s.id, deviceId: s.device_id, ip: s.ip, userAgent: s.user_agent, createdAt: s.created_at, lastSeenAt: s.last_seen_at, current: s.id === currentId
});

module.exports = { maskPhone, displayName, user, payment, session };

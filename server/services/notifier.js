/* Уведомления — два разных канала, не путать:
 *   в приложении — поток SSE, пока приложение открыто на экране;
 *   системный push — Web Push (браузер, PWA) и APNs (iOS-сборка), когда приложение закрыто или свёрнуто.
 * auto: открыто на экране → в приложение, иначе → системный push. Всё сохраняется в «Уведомлениях». */
'use strict';
const crypto = require('node:crypto');
const push = require('./push');
const V = require('../views/presenters');

// Что пользователь может отключить в настройках. «Рядом» — отдельное согласие (notify_geo).
const GROUP = { payment: 'payments', grant: 'payments', streak_risk: 'streak', rank_up: 'rating', rank_down: 'rating', prize: 'rating', system: 'news' };

module.exports = ({ models, vapid, config, now, apns }) => {
  const streams = new Map();   // userId → Set(res): открытые на экране приложения
  const tickets = new Map();   // одноразовый билет: токен сессии не попадает в адрес и логи
  const write = (res, event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  const isOpen = userId => !!streams.get(userId)?.size;

  function send(userId, event, data) { let n = 0; for (const res of streams.get(userId) || []) { write(res, event, data); n++; } return n; }

  async function systemPush(userId, note) {
    const web = models.pushSubs.byUser(userId).map(async sub => {
      try {
        const r = await push.send(sub, note, vapid, { subject: config.pushSubject, fetchImpl: config.fetchImpl });
        if (r.ok) { models.pushSubs.ok(sub.id, now()); return 1; }
        if (r.gone) models.pushSubs.drop(sub.id); else models.pushSubs.fail(sub.id);
      } catch { models.pushSubs.fail(sub.id); }
      return 0;
    });
    const native = apns.configured ? models.nativeTokens.byUser(userId).map(async t => {
      try {
        const r = await apns.send(t.token, note);
        if (r.ok) { models.nativeTokens.ok(t.token, now()); return 1; }
        if (r.gone) models.nativeTokens.drop(t.token); else models.nativeTokens.fail(t.token);
      } catch { models.nativeTokens.fail(t.token); }
      return 0;
    }) : [];
    return (await Promise.all([...web, ...native])).reduce((a, b) => a + b, 0);
  }

  // quietInApp — в открытом приложении событие уже показано иначе (например, экран результата оплаты).
  async function deliver(userId, msg, { channel = 'auto', quietInApp = false } = {}) {
    const user = models.users.byId(userId);
    const id = models.notifications.insert(userId, msg, now());
    const note = { id, kind: msg.kind, title: msg.title, body: msg.body, url: msg.url || null, poiId: msg.poiId || null, createdAt: now() };
    const open = isOpen(userId), allowed = !GROUP[msg.kind] || (user && V.notifyPrefs(user)[GROUP[msg.kind]]);
    let viaStream = 0, viaPush = 0;
    if (channel === 'inapp' || (channel === 'auto' && open)) viaStream = quietInApp ? (open ? 1 : 0) : send(userId, 'notification', note);
    else if (allowed || channel === 'push') viaPush = await systemPush(userId, note);
    if (quietInApp && open) models.notifications.markRead(id, userId, now());
    models.notifications.setDelivery(id, viaStream, viaPush);
    return { ...note, viaStream, viaPush };
  }

  function broadcast(event, data) { for (const set of streams.values()) for (const res of set) write(res, event, data); }

  function ticket(userId) {
    const t = crypto.randomBytes(18).toString('base64url');
    tickets.set(t, { userId, exp: now() + 60000 });
    return t;
  }

  // Возвращает false, если билет неверный или просрочен.
  function open(req, res, t) {
    const entry = tickets.get(t); tickets.delete(t);
    if (!entry || entry.exp < now()) return false;
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 5000\n\nevent: hello\ndata: {}\n\n');
    if (!streams.has(entry.userId)) streams.set(entry.userId, new Set());
    streams.get(entry.userId).add(res);
    const beat = setInterval(() => res.write(': ping\n\n'), 25000);
    req.on('close', () => { clearInterval(beat); streams.get(entry.userId)?.delete(res); });
    return true;
  }

  function closeAll() { for (const set of streams.values()) for (const r of set) r.end(); }
  return { deliver, send, broadcast, ticket, open, isOpen, closeAll };
};

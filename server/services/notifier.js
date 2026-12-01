/* Уведомления: поток в открытое приложение (SSE) + Web Push, когда оно закрыто.
 * broadcast — событие всем подключённым (например, «рейтинг изменился»). */
'use strict';
const crypto = require('node:crypto');
const push = require('./push');

module.exports = ({ models, vapid, config, now }) => {
  const streams = new Map();   // userId → Set(res)
  const tickets = new Map();   // одноразовый билет: токен сессии не попадает в адрес и логи

  const write = (res, event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  async function deliver(userId, msg) {
    const id = models.notifications.insert(userId, msg, now());
    const note = { id, kind: msg.kind, title: msg.title, body: msg.body, url: msg.url || null, poiId: msg.poiId || null, createdAt: now() };
    let viaStream = 0, viaPush = 0;
    for (const res of streams.get(userId) || []) { write(res, 'notification', note); viaStream++; }
    await Promise.all(models.pushSubs.byUser(userId).map(async sub => {
      try {
        const r = await push.send(sub, note, vapid, { subject: config.pushSubject, fetchImpl: config.fetchImpl });
        if (r.ok) { viaPush++; models.pushSubs.ok(sub.id, now()); }
        else if (r.gone) models.pushSubs.drop(sub.id);
        else models.pushSubs.fail(sub.id);
      } catch { models.pushSubs.fail(sub.id); }
    }));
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
  return { deliver, broadcast, ticket, open, closeAll };
};

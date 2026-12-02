/* Controller: рейтинг города, «вы рядом», уведомления и поток событий, Web Push, каталог. */
'use strict';
const catalog = require('../../dist/offers.js');
const DAY = 86400000, MIN = 60000;

module.exports = ({ models, services, limit, now, HttpError, vapid, version, config }) => {
  const { geo, notifier, leaderboard } = services;
  return [
    ['GET', /^\/api\/health$/, () => ({ ok: true, version, time: now(), sms: config.smsMode }), { auth: false }],
    ['GET', /^\/api\/catalog$/, () => ({ partners: catalog.partners, categories: catalog.categories, offers: catalog.offers,
      museums: geo.museums.map(({ id, name, lat, lon }) => ({ id, name, lat, lon })) }), { auth: false }],

    // Рейтинг Якутска: общий для всех аккаунтов, считается из оплат, прошедших антифрод.
    ['GET', /^\/api\/leaderboard$/, ({ me }) => leaderboard.view(leaderboard.rank(), me?.user.id), { auth: 'optional' }],

    /* Геопозиция → «вы рядом». Только с согласия; про одно место — раз в сутки, всего — 3 раза в день.
     * Координаты храним только последние и округлёнными до ~10 м: истории перемещений нет. */
    ['POST', /^\/api\/geo$/, async ({ me, body }) => {
      const lat = Number(body.lat), lon = Number(body.lon);
      if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) throw new HttpError(400, 'bad_coords', 'Неверные координаты');
      limit('geo:' + me.user.id, 12, MIN);
      if (!me.user.notify_geo) return { nudge: null, reason: 'no_consent' };
      const t = now(), prev = models.geo.last(me.user.id);
      let speedKmh = body.speed !== null && Number.isFinite(Number(body.speed)) ? Number(body.speed) * 3.6 : null;
      if (speedKmh == null && prev && t - prev.ts < 10 * MIN && t > prev.ts) speedKmh = geo.distanceM(prev, { lat, lon }) / 1000 / ((t - prev.ts) / 3600e3);
      models.geo.save(me.user.id, lat, lon, t);
      const hit = geo.nearest({ lat, lon });
      if (!hit) return { nudge: null, reason: 'nothing_near' };
      if (models.notifications.recentForPoi(me.user.id, hit.poi.id, t - geo.rules.poiCooldownMs)) return { nudge: null, reason: 'cooldown', poi: hit.poi.name };
      if (models.notifications.geoCountSince(me.user.id, t - DAY) >= geo.rules.dailyLimit) return { nudge: null, reason: 'daily_limit' };
      const nudge = await notifier.deliver(me.user.id, { ...geo.message(hit, speedKmh), poiId: hit.poi.id, url: hit.poi.kind === 'museum' ? '#smilepay' : '#quests' });
      return { nudge, distance: Math.round(hit.dist), speedKmh: speedKmh == null ? null : Math.round(speedKmh) };
    }],

    // Карта: сколько раз сегодня платили улыбкой в каждой точке — по всем пользователям, без имён и сумм.
    ['GET', /^\/api\/map\/stats$/, () => ({ since: now() - DAY, terminals: models.payments.terminalStats(now() - DAY) }), { auth: false }],

    ['GET', /^\/api\/notifications$/, ({ me }) => ({ notifications: models.notifications.list(me.user.id) })],
    ['POST', /^\/api\/notifications\/(\d+)\/read$/, ({ me, params }) => { models.notifications.markRead(Number(params[0]), me.user.id, now()); return { ok: true }; }],

    ['GET', /^\/api\/push\/key$/, () => ({ publicKey: vapid.publicKey }), { auth: false }],
    ['POST', /^\/api\/push\/subscribe$/, ({ req, me, body }) => {
      const endpoint = String(body.endpoint || ''), p256dh = String(body.keys?.p256dh || ''), auth = String(body.keys?.auth || '');
      if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000) throw new HttpError(400, 'bad_endpoint', 'Неверная подписка');
      if (Buffer.from(p256dh, 'base64url').length !== 65 || Buffer.from(auth, 'base64url').length !== 16) throw new HttpError(400, 'bad_keys', 'Неверные ключи подписки');
      models.pushSubs.upsert(me.user.id, endpoint, p256dh, auth, now());
      models.audit.log('push_subscribed', req, me.user.id, null, now());
      return { ok: true };
    }],
    ['POST', /^\/api\/push\/unsubscribe$/, ({ me, body }) => { models.pushSubs.remove(me.user.id, String(body.endpoint || '')); return { ok: true }; }],
    ['POST', /^\/api\/push\/test$/, async ({ me }) => {
      limit('pushtest:' + me.user.id, 5, MIN);
      return { notification: await notifier.deliver(me.user.id, { kind: 'system', title: 'Сбер Улыбка', body: 'Уведомления работают. Будем подсказывать, где рядом можно заплатить улыбкой.', url: '#home' }) };
    }],
    ['POST', /^\/api\/stream\/ticket$/, ({ me }) => ({ ticket: notifier.ticket(me.user.id) })]
  ];
};

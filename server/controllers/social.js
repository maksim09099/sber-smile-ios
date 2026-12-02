/* Controller: рейтинг города, «вы рядом», уведомления и поток событий, Web Push, каталог. */
'use strict';
const catalog = require('../../dist/offers.js');
const R = require('../../dist/rewards.js');
const DAY = 86400000, MIN = 60000;

module.exports = ({ models, services, limit, now, HttpError, vapid, version, config }) => {
  const { geo, notifier, leaderboard, nearby } = services;
  return [
    ['GET', /^\/api\/health$/, () => ({ ok: true, version, time: now(), sms: config.smsMode }), { auth: false }],
    ['GET', /^\/api\/catalog$/, () => ({ partners: catalog.partners, categories: catalog.categories, offers: catalog.offers,
      museums: geo.museums.map(({ id, name, lat, lon }) => ({ id, name, lat, lon })) }), { auth: false }],

    // Рейтинг Якутска: общий для всех аккаунтов, считается из оплат, прошедших антифрод.
    // ?city=… — рейтинг другого города.
    ['GET', /^\/api\/leaderboard$/, ({ me, url }) => {
      const city = url.searchParams.get('city') || me?.user.city || 'Якутск';
      if (!models.users.cities().includes(city) && city !== 'Якутск') throw new HttpError(404, 'no_city', 'Такого города в рейтинге нет');
      return leaderboard.view(leaderboard.rank(city), me?.user.id, city);
    }, { auth: 'optional' }],
    ['GET', /^\/api\/leaderboard\/cities$/, ({ me }) => ({ cities: leaderboard.cities(), mine: me?.user.city || 'Якутск', prize: R.CITY_PRIZE, endsAt: leaderboard.endsAt() }), { auth: 'optional' }],

    /* Геопозиция → «вы рядом». Только с согласия; про одно место — раз в сутки, всего — 3 раза в день.
     * Координаты храним только последние и округлёнными до ~10 м: истории перемещений нет. */
    ['POST', /^\/api\/geo$/, async ({ me, body }) => {
      const lat = Number(body.lat), lon = Number(body.lon);
      if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) throw new HttpError(400, 'bad_coords', 'Неверные координаты');
      limit('geo:' + me.user.id, 12, MIN);
      return nearby(me.user, { lat, lon, speedMs: body.speed ?? null });
    }],

    // Карта: сколько раз сегодня платили улыбкой в каждой точке — по всем пользователям, без имён и сумм.
    ['GET', /^\/api\/map\/stats$/, () => ({ since: now() - DAY, terminals: models.payments.terminalStats(now() - DAY) }), { auth: false }],

    ['GET', /^\/api\/notifications$/, ({ me }) => ({ notifications: models.notifications.list(me.user.id) })],
    ['POST', /^\/api\/notifications\/read$/, ({ me }) => { models.notifications.markAllRead(me.user.id, now()); return { ok: true }; }],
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
    // iOS-сборка Capacitor: токен APNs.
    ['POST', /^\/api\/push\/native$/, ({ req, me, body }) => {
      const token = String(body.token || ''), platform = body.platform === 'android' ? 'android' : 'ios';
      if (!/^[\w:.-]{32,400}$/.test(token)) throw new HttpError(400, 'bad_token', 'Неверный токен устройства');
      models.nativeTokens.upsert(me.user.id, token, platform, now());
      models.audit.log('push_native', req, me.user.id, { platform }, now());
      return { ok: true, delivery: services.apns.configured };
    }],
    ['POST', /^\/api\/push\/native\/remove$/, ({ me, body }) => { models.nativeTokens.remove(me.user.id, String(body.token || '')); return { ok: true }; }],
    ['POST', /^\/api\/stream\/ticket$/, ({ me }) => ({ ticket: notifier.ticket(me.user.id) })]
  ];
};

/* «Вы рядом»: координаты → музей или партнёр поблизости → уведомление.
 * Только с согласия; про одно место — раз в сутки, всего — 3 раза в день. Храним только последнюю точку (~10 м).
 * force — проверка из админ-панели: без лимитов, но по тем же правилам поиска. */
'use strict';
const geo = require('./geo');
const DAY = 86400000, MIN = 60000;

module.exports = ({ models, notifier, now }) => async function check(user, { lat, lon, speedMs = null }, { force = false } = {}) {
  if (!user.notify_geo && !force) return { nudge: null, reason: 'no_consent' };
  const t = now(), prev = models.geo.last(user.id);
  let speedKmh = speedMs !== null && Number.isFinite(Number(speedMs)) ? Number(speedMs) * 3.6 : null;
  if (speedKmh == null && prev && t - prev.ts < 10 * MIN && t > prev.ts) speedKmh = geo.distanceM(prev, { lat, lon }) / 1000 / ((t - prev.ts) / 3600e3);
  if (!force) models.geo.save(user.id, lat, lon, t);
  const hit = geo.nearest({ lat, lon });
  if (!hit) return { nudge: null, reason: 'nothing_near' };
  if (!force && models.notifications.recentForPoi(user.id, hit.poi.id, t - geo.rules.poiCooldownMs)) return { nudge: null, reason: 'cooldown', poi: hit.poi.name };
  if (!force && models.notifications.geoCountSince(user.id, t - DAY) >= geo.rules.dailyLimit) return { nudge: null, reason: 'daily_limit' };
  const nudge = await notifier.deliver(user.id, { ...geo.message(hit, speedKmh), poiId: hit.poi.id, url: '#map' });
  return { nudge, distance: Math.round(hit.dist), speedKmh: speedKmh == null ? null : Math.round(speedKmh) };
};

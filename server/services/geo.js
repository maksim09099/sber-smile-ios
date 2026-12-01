/* Уведомления «вы рядом»: телефон присылает координаты, сервер ищет музеи и партнёров поблизости.
 * Проехал мимо музея — «Вы проезжали мимо Музея мамонта, загляните в выходные».
 * Идёшь пешком мимо кофейни-партнёра — «Рядом кофейня, оплата улыбкой засчитается в серию».
 * Координаты музеев примерные (демо), партнёры — из общего каталога dist/offers.js. */
'use strict';
const catalog = require('../../dist/offers.js');

const museums = [
  { id: 'museum-mammoth', name: 'Музей мамонта', lat: 62.0185, lon: 129.7055, radius: 350 },
  { id: 'museum-art', name: 'Национальный художественный музей', lat: 62.0287, lon: 129.7298, radius: 250 },
  { id: 'museum-khomus', name: 'Музей хомуса народов мира', lat: 62.0284, lon: 129.7262, radius: 250 },
  { id: 'museum-history', name: 'Музей истории и культуры народов Севера', lat: 62.0233, lon: 129.7395, radius: 300 }
].map(m => ({ ...m, kind: 'museum' }));

const partners = catalog.partners
  .filter(p => p.id.startsWith('ykt-'))
  .map(p => ({ id: p.id, name: p.name, lat: p.lat, lon: p.lon, radius: 150, kind: 'partner', category: p.category }));

const POIS = [...museums, ...partners];

const rules = {
  poiCooldownMs: 24 * 3600e3,  // про одно и то же место — не чаще раза в сутки
  dailyLimit: 3,               // не больше трёх «вы рядом» в день: уведомления не должны раздражать
  drivingKmh: 15               // быстрее — «проезжали мимо», медленнее — «вы рядом»
};

function distanceM(a, b) {
  const rad = d => d * Math.PI / 180, R = 6371e3;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Ближайшее подходящее место в радиусе: музеи важнее партнёров.
function nearest(pos) {
  const hits = POIS.map(p => ({ poi: p, dist: distanceM(pos, p) })).filter(h => h.dist <= h.poi.radius);
  hits.sort((a, b) => (a.poi.kind === b.poi.kind ? a.dist - b.dist : a.poi.kind === 'museum' ? -1 : 1));
  return hits[0] || null;
}

function message(hit, speedKmh) {
  const { poi, dist } = hit;
  const driving = speedKmh != null && speedKmh > rules.drivingKmh;
  if (poi.kind === 'museum') return driving
    ? { kind: 'geo_museum', title: `Вы проезжали мимо: ${poi.name}`, body: 'Загляните в выходные: билет можно оплатить улыбкой, а визит засчитается в серию.' }
    : { kind: 'geo_museum', title: `${poi.name} — в ${Math.round(dist / 10) * 10} м`, body: 'Загляните! Билет можно оплатить улыбкой, а визит засчитается в серию.' };
  return { kind: 'geo_partner', title: `Рядом: ${poi.name}`, body: 'Оплатите улыбкой: засчитается задание дня, а кэшбэк выше, чем картой.' };
}

module.exports = { POIS, museums, rules, distanceM, nearest, message };

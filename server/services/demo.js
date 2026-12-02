/* Демо-соперники для рейтинга Якутска (только в режиме demo): чтобы на защите рейтинг не был пустым.
 * При каждом запуске их оплаты пересоздаются относительно текущего времени. В рейтинге помечены «демо». */
'use strict';
const catalog = require('../../dist/offers.js');
const DAY = 86400000;
const PEOPLE = [['Сардаана', 14], ['Айаал', 11], ['Дарина', 9], ['Николай', 7], ['Туйаара', 5], ['Егор', 3]];
// Соперники Якутска во вкладке «Города».
const CITIES = [['Новосибирск', [['Артём', 18], ['Полина', 16], ['Глеб', 12], ['Вера', 9]]], ['Казань', [['Алсу', 15], ['Тимур', 13], ['Камилла', 11], ['Ильдар', 8]]],
  ['Иркутск', [['Матвей', 14], ['Софья', 12], ['Роман', 9], ['Юлия', 6]]], ['Томск', [['Кирилл', 11], ['Злата', 10], ['Павел', 7], ['Ника', 5]]]];

module.exports = ({ models, now }) => {
  function seed() {
    const t = now(), partners = catalog.partners.filter(p => p.id.startsWith('ykt-') && p.category !== 'transport');
    models.transaction(() => {
      PEOPLE.forEach(([name, smiles], i) => {
        const phone = '+7900000010' + i;
        const user = models.users.byPhone(phone) || models.users.create(phone, { name, demo: true, now: t });
        models.payments.removeForUser(user.id);
        for (let k = 0; k < smiles; k++) {
          const ts = t - (k % 6) * DAY - (2 + k) * 3600e3;  // по одной-две оплаты в день за последние 6 дней
          const p = partners[(i + k) % partners.length];
          models.payments.insert(user.id, { id: `demo-${i}-${k}`, ts, day: Math.floor(ts / DAY), amount: 150 + ((i * 7 + k * 13) % 9) * 90,
            terminalId: p.id, partner: p.name, category: p.category, kind: p.category, lat: p.lat, lon: p.lon, member: 'me', card: 'card-demo' },
          { counted: 'full', rule: 'ok', reason: 'Демо-соперник' }, null, t);
        }
      });
      CITIES.forEach(([city, people], c) => people.forEach(([name, smiles], i) => {
        const phone = `+79000002${c}0${i}`;
        const user = models.users.byPhone(phone) || models.users.create(phone, { name, demo: true, city, now: t });
        models.payments.removeForUser(user.id);
        for (let k = 0; k < smiles; k++) {
          const ts = t - (k % 6) * DAY - (1 + k) * 1800e3;
          models.payments.insert(user.id, { id: `demo-${c}-${i}-${k}`, ts, day: Math.floor(ts / DAY), amount: 300, terminalId: 'demo-city', partner: 'Партнёр', category: 'food', kind: 'food', lat: null, lon: null, member: 'me', card: 'card-demo' },
            { counted: 'full', rule: 'ok', reason: 'Демо-соперник' }, null, t);
        }
      }));
    });
  }
  return { seed };
};

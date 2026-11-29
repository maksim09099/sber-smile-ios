// Тесты бизнес-логики: антифрод, семейный стрик, бюджет, санитизация ИИ-прокси. Запуск: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../dist/features.js'), 'utf8'), ctx);
const f = ctx.window.smileFeatures;
const catalog = require('../../dist/offers.js');
const api = require('../../api/uli.js');

const MIN = 60000, T0 = Date.UTC(2026, 11, 1, 9) ;
const pay = (over = {}) => ({ id: Math.random().toString(16), ts: T0, day: 100, amount: 320, terminalId: 'ykt-coffee-07', lat: 62.0279, lon: 129.7316, member: 'me', card: 'card-4512', counted: 'full', ...over });

test('обычная оплата засчитывается полностью', () => {
  assert.equal(f.evaluate(pay(), []).counted, 'full');
});

test('покупка дешевле 100 ₽ идёт только в стрик', () => {
  const r = f.evaluate(pay({ amount: 50 }), []);
  assert.equal(r.counted, 'streak');
  assert.equal(r.rule, 'min_amount');
});

test('две оплаты в одной точке за 10 минут — дробление', () => {
  const r = f.evaluate(pay({ ts: T0 + 3 * MIN }), [pay()]);
  assert.equal(r.rule, 'split_purchase');
  assert.equal(r.counted, 'none');
});

test('та же точка через час — снова засчитывается', () => {
  assert.equal(f.evaluate(pay({ ts: T0 + 60 * MIN }), [pay()]).counted, 'full');
});

test('Якутск → Москва за 20 минут — «телепорт»', () => {
  const moscow = pay({ ts: T0 + 20 * MIN, terminalId: 'msk-coffee-01', lat: 55.7558, lon: 37.6173 });
  assert.equal(f.evaluate(moscow, [pay()]).rule, 'velocity');
});

test('не больше 5 зачётных оплат в день', () => {
  const history = Array.from({ length: 5 }, (_, i) => pay({ ts: T0 - (i + 1) * 30 * MIN, terminalId: 't' + i }));
  assert.equal(f.evaluate(pay({ ts: T0 + 30 * MIN, terminalId: 'new' }), history).rule, 'daily_cap');
});

test('одна карта в семье: вторая оплата той же картой за день не идёт в стрик', () => {
  const kid = pay({ ts: T0 + 120 * MIN, terminalId: 'other', member: 'kid' });
  assert.equal(f.evaluate(kid, [pay()]).rule, 'family_card');
});

test('возврат исключает оплату из проверок', () => {
  assert.equal(f.evaluate(pay({ ts: T0 + 3 * MIN }), [pay({ refunded: true })]).counted, 'full');
});

test('семейный стрик считает дни любого участника подряд', () => {
  const events = [pay({ day: 98 }), pay({ day: 99, member: 'mom' }), pay({ day: 100 })];
  assert.equal(f.familyStreak(events, 100), 3);
  assert.equal(f.familyStreak(events, 102), 0);
});

test('пауза считается только по своим оплатам', () => {
  assert.equal(f.daysSinceSmile([pay({ day: 96 }), pay({ day: 99, member: 'mom' })], 100), 4);
  assert.equal(f.daysSinceSmile([], 100), null);
});

test('бюджет: сумма за неделю и сэкономленное время', () => {
  const b = f.budget([pay({ category: 'coffee' }), pay({ category: 'coffee', day: 95 }), pay({ category: 'groceries', day: 90 })], 100);
  assert.equal(b.count, 2);
  assert.equal(b.total, 640);
  assert.equal(b.secondsSaved, 36);
});

test('прокси пропускает только известные поля и категории', () => {
  const clean = api.sanitize({ trigger: 'pause', topCategories: ['coffee', 'hack'], streak: 9999, name: 'Алина', card: '4512', ageGroup: '30-44' });
  assert.equal(clean.ageGroup, '30-44');
  assert.deepEqual(clean.topCategories, ['coffee']);
  assert.equal(clean.streak, 365);
  assert.equal(clean.name, undefined);
  assert.equal(clean.card, undefined);
  assert.equal(api.sanitize({ trigger: 'drop table' }), null);
});

test('схема ответа LLM ограничивает offer_id каталогом', () => {
  const ids = api.OUTPUT_SCHEMA.properties.offer_id.anyOf[0].enum;
  assert.deepEqual(ids, catalog.offers.map(o => o.id));
  assert.equal(api.OUTPUT_SCHEMA.additionalProperties, false);
});

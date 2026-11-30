// Тесты опыта (XP) по макету: задания дня, серия, бейджи. Запуск: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ctx = { window: {}, Intl, Date, Math, Set, Map, Number, String, Array, Object };
vm.createContext(ctx);
for (const file of ['features.js', 'offers.js', 'screens.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../../dist', file), 'utf8'), ctx, { filename: file });

const TODAY = 20787;  // 30.11.2026
function screensFor(events, extra = {}) {
  const state = { events, places: [], family: [], bonusDays: [], frozenDays: [], ...extra };
  return ctx.window.makeSmileScreens({
    getState: () => state, today: () => TODAY, goalDays: () => 0, goalDone: () => false, duoDone: () => false,
    btn: (a, l) => `<button data-action="${a}">${l}</button>`, escapeHTML: s => String(s),
    features: ctx.window.smileFeatures, catalog: ctx.self?.smileCatalog || ctx.window.smileCatalog || ctx.smileCatalog
  });
}
const pay = (day, category, over = {}) => ({ id: day + category + Math.random(), ts: day * 864e5, day, amount: 320, category, member: 'me', counted: 'full', ...over });

test('задание по категории засчитывается один раз в день', () => {
  const s = screensFor([pay(TODAY, 'coffee'), pay(TODAY, 'coffee'), pay(TODAY, 'coffee')]);
  const coffee = s.ledger().filter(e => e.key === 'coffee');
  assert.equal(coffee.length, 1);
  assert.equal(coffee[0].xp, 80);
});

test('оплата, отклонённая антифродом, и возврат не дают опыта', () => {
  const s = screensFor([pay(TODAY, 'coffee', { counted: 'none' }), pay(TODAY, 'groceries', { refunded: true })]);
  assert.equal(s.xp(), 0);
});

test('метро дешевле 100 ₽ идёт в серию и закрывает задание «Оплата в метро»', () => {
  const s = screensFor([pay(TODAY, 'transport', { amount: 50, counted: 'streak' })]);
  assert.equal(s.streak(), 1);
  assert.ok(s.ledger().some(e => e.key === 'transport'));
});

test('серия 7 дней даёт бейдж «Молния» и +250 XP', () => {
  const s = screensFor(Array.from({ length: 7 }, (_, i) => pay(TODAY - 6 + i, 'coffee')));
  assert.equal(s.streak(), 7);
  const badge = s.ledger().find(e => e.key === 'streak-7');
  assert.equal(badge.sub, 'Бейдж «Молния»');
  assert.equal(badge.xp, 250);
});

test('заморозка сохраняет серию в день без оплаты и тратит лёд', () => {
  const events = [pay(TODAY - 2, 'coffee'), pay(TODAY - 1, 'coffee')];
  assert.equal(screensFor(events).freezesLeft(), 1);
  const s = screensFor(events, { frozenDays: [TODAY] });
  assert.equal(s.streak(), 3);
  assert.equal(s.freezesLeft(), 0);
});

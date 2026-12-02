// Тесты наград: опыт, серия, бейджи, кэшбэк, следующая награда (dist/rewards.js). Запуск: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../../dist/rewards.js');

const TODAY = 20787;  // 30.11.2026, понедельник
const st = (events, extra = {}) => ({ events, grants: [], bonusDays: [], frozenDays: [], ...extra });
const pay = (day, category, over = {}) => ({ id: day + category + Math.random(), ts: day * 864e5, day, amount: 320, category, member: 'me', counted: 'full', partner: category, ...over });

test('задание по категории засчитывается один раз в день', () => {
  const coffee = R.ledger(st([pay(TODAY, 'coffee'), pay(TODAY, 'coffee'), pay(TODAY, 'coffee')]), TODAY).filter(e => e.key === 'coffee');
  assert.equal(coffee.length, 1);
  assert.equal(coffee[0].xp, 80);
});

test('оплата, отклонённая антифродом, возврат и оплата близкого не дают опыта', () => {
  assert.equal(R.xp(st([pay(TODAY, 'coffee', { counted: 'none' }), pay(TODAY, 'groceries', { refunded: true }), pay(TODAY, 'food', { member: 'mom' })]), TODAY), 0);
});

test('поездка дешевле 100 ₽ идёт в серию и закрывает задание', () => {
  const s = st([pay(TODAY, 'transport', { amount: 50, counted: 'streak' })]);
  assert.equal(R.streak(s, TODAY), 1);
  assert.ok(R.taskDone(s, TODAY, 'transport'));
});

test('серия 7 дней даёт бейдж «Молния», +250 XP, заморозку и +1% к кэшбэку', () => {
  const s = st(Array.from({ length: 7 }, (_, i) => pay(TODAY - 6 + i, 'coffee')));
  assert.equal(R.streak(s, TODAY), 7);
  const badge = R.ledger(s, TODAY).find(e => e.key === 'streak-7');
  assert.deepEqual([badge.sub, badge.xp], ['Бейдж «Молния»', 250]);
  assert.equal(R.freezesLeft(s, TODAY), 2);
  assert.equal(R.streakBonus(7), 1);
});

test('заморозка сохраняет серию в день без оплаты и тратит лёд', () => {
  const events = [pay(TODAY - 2, 'coffee'), pay(TODAY - 1, 'coffee')];
  assert.equal(R.freezesLeft(st(events), TODAY), 1);
  const s = st(events, { frozenDays: [TODAY] });
  assert.equal(R.streak(s, TODAY), 3);
  assert.equal(R.freezesLeft(s, TODAY), 0);
});

test('кэшбэк складывается из видимых частей и не больше 10%', () => {
  const none = st([]);
  assert.equal(R.rate(none, TODAY, 'fuel', { smile: false }), 1, 'обычная категория — как картой');
  assert.equal(R.rate(none, TODAY, 'coffee', { smile: true }), 7, 'категория месяца 5 + терминал улыбки 2');
  assert.equal(R.rate(none, TODAY, 'utilities', { smile: true }), 0);
  const week = st(Array.from({ length: 7 }, (_, i) => pay(TODAY - 6 + i, 'coffee')));
  assert.deepEqual(R.rateParts(week, TODAY, 'coffee', { smile: true }).map(p => p[1]), [5, 2, 1, 1]);
  const month = st(Array.from({ length: 30 }, (_, i) => pay(TODAY - 29 + i, 'coffee', { partner: 'p' + i })));
  assert.equal(R.rate(month, TODAY, 'coffee', { smile: true }), 10);
});

test('сравнение с картой — только по покупкам, за которые начислен кэшбэк', () => {
  const s = st([pay(TODAY, 'coffee', { amount: 1000, cashback: 70, cashbackRate: 7 }), pay(TODAY - 1, 'coffee', { amount: 5000 })]);
  assert.equal(R.cashbackTotal(s, TODAY), 70);
  assert.equal(R.cardTotal(s, TODAY), 10);
});

test('приз «кэшбэк 10% на неделю» действует семь дней и не трогает ЖКХ', () => {
  const s = st([], { grants: [{ id: 1, kind: 'boost', amount: 10, day: TODAY, title: 'x', key: 'prize' }] });
  assert.equal(R.rate(s, TODAY, 'fuel'), 10);
  assert.equal(R.rate(s, TODAY + 6, 'fuel'), 10);
  assert.equal(R.rate(s, TODAY + 7, 'fuel'), 1);
  assert.equal(R.rate(s, TODAY, 'utilities'), 0);
});

test('следующая награда: сколько осталось и что даст; ближайшая — первой', () => {
  const s = st([pay(TODAY - 1, 'coffee'), pay(TODAY, 'coffee')]);
  const streakNext = R.next(s, TODAY).find(n => n.id === 'streak');
  assert.equal(streakNext.left, 1);
  assert.match(streakNext.gives, /\+100 XP/);
  const list = R.next(s, TODAY);
  assert.ok(list.every((n, i) => !i || list[i - 1].pct >= n.pct));
});

test('пропущенные вчера задания и прерванная серия видны', () => {
  const s = st([pay(TODAY - 4, 'coffee'), pay(TODAY - 3, 'coffee'), pay(TODAY - 2, 'coffee')]);
  assert.equal(R.lostStreak(s, TODAY), 3);
  assert.deepEqual(R.missed(s, TODAY).map(m => m.key), ['coffee', 'transport']);
  assert.equal(R.lostStreak(st([]), TODAY), 0);
  assert.deepEqual(R.missed(st([]), TODAY), [], 'новичку ничего не «пропускаем»');
});

test('начисления и задания из админ-панели попадают в опыт, кэшбэк и заморозки', () => {
  const g = (kind, amount, over = {}) => ({ id: Math.random(), kind, amount, day: TODAY, title: 'x', key: null, ...over });
  const s = st([], { grants: [g('xp', 300), g('cashback', 50), g('freeze', 2), g('task', 80, { key: 'coffee' }), g('task', 120, { key: 'weekly' })] });
  assert.equal(R.xp(s, TODAY), 500);
  assert.equal(R.cashbackTotal(s, TODAY), 50);
  assert.equal(R.freezesLeft(s, TODAY), 3);
  assert.ok(R.taskDone(s, TODAY, 'coffee') && R.taskDone(s, TODAY, 'weekly'));
});

test('каждый бейдж объясняет, как получить и что даёт', () => {
  for (const b of R.badges(st([]), TODAY)) assert.ok(b.how && b.gives && b.target > 0 && !b.won, b.title);
  const city = st(['a', 'b', 'c', 'd', 'e'].map(p => pay(TODAY, 'coffee', { partner: p })));
  assert.ok(R.badges(city, TODAY).find(b => b.id === 'city').won);
});

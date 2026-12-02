/* По расписанию: «серия сгорит сегодня» вечером и призы топ-3 рейтинга по понедельникам (время Якутска). */
'use strict';
const R = require('../../dist/rewards.js');
const DAY = 86400000;

module.exports = ({ models, services, now }) => {
  const { progress, notifier, leaderboard } = services;
  // Вечером — тем, у кого серия от 2 дней, а сегодня оплаты ещё не было. Раз в день.
  async function streakRisk() {
    const hour = new Date(now() + 9 * 3600e3).getUTCHours();
    if (hour < 19) return 0;
    let sent = 0;
    for (const user of models.users.real()) {
      const p = progress.of(user);
      if (p.streak < 2 || p.paidToday || models.notifications.kindSince(user.id, 'streak_risk', now() - 20 * 3600e3)) continue;
      await notifier.deliver(user.id, { kind: 'streak_risk', title: `Серия ${p.streak} ${R.dayWord(p.streak)} сгорит сегодня`,
        body: p.freezes ? 'Заплатите улыбкой до полуночи или используйте заморозку.' : 'Заплатите улыбкой до полуночи, чтобы её сохранить.', url: '#streak' });
      sent++;
    }
    return sent;
  }
  // Неделя закончилась — топ-3 получают опыт, первое место ещё и заморозку.
  async function weekPrizes() {
    const week = R.weekStart(R.yktDay(now())), done = models.meta.get('prize_week');
    if (done === null) { models.meta.set('prize_week', week); return 0; }
    if (Number(done) >= week) return 0;
    models.meta.set('prize_week', week);
    let given = 0;
    for (const r of leaderboard.rank().filter(x => x.rank <= 3 && !x.demo && x.smiles > 0)) {
      const prize = R.WEEK_PRIZES[r.rank - 1], user = models.users.byId(r.id), day = progress.today(user);
      models.grants.add(r.id, { kind: 'xp', key: 'prize', day, amount: prize.xp, title: `${r.rank}-е место за неделю`, source: 'prize' }, now());
      if (prize.rate) models.grants.add(r.id, { kind: 'boost', key: 'prize', day, amount: prize.rate, title: `Кэшбэк ${prize.rate}% на неделю`, source: 'prize' }, now());
      if (prize.freeze) models.grants.add(r.id, { kind: 'freeze', key: 'prize', day, amount: prize.freeze, title: 'Приз рейтинга', source: 'prize' }, now());
      notifier.send(r.id, 'update', { kind: 'grant', title: 'Приз рейтинга' });
      await notifier.deliver(r.id, { kind: 'prize', title: `${r.rank}-е место за неделю`, body: `Приз: ${prize.rate ? `кэшбэк ${prize.rate}% на неделю и ` : ''}+${prize.xp} XP${prize.freeze ? ' и заморозка серии' : ''}.`, url: '#ranking' });
      given++;
    }
    // Город-победитель: опыт каждому, кто платил улыбкой.
    const best = leaderboard.cities()[0];
    if (best) for (const r of leaderboard.rank(best.city).filter(x => !x.demo && x.smiles > 0)) {
      models.grants.add(r.id, { kind: 'xp', key: 'city-prize', day: progress.today(models.users.byId(r.id)), amount: R.CITY_PRIZE, title: `${best.city} — город-победитель`, source: 'prize' }, now());
      notifier.send(r.id, 'update', { kind: 'grant', title: 'Город-победитель' });
    }
    return given;
  }
  async function tick() { await weekPrizes(); await streakRisk(); }
  function start() { const t = setInterval(() => tick().catch(() => {}), 10 * 60000); t.unref(); tick().catch(() => {}); return () => clearInterval(t); }
  return { tick, streakRisk, weekPrizes, start, DAY };
};

/* Прогресс пользователя на сервере: опыт, серия, уровень, кэшбэк — по тем же правилам, что в приложении (dist/rewards.js). */
'use strict';
const R = require('../../dist/rewards.js');
const catalog = require('../../dist/offers.js');
const V = require('../views/presenters');

module.exports = ({ models, now }) => {
  const today = user => R.yktDay(now()) + (user.day_offset || 0);
  const days = (list, max) => [...new Set((Array.isArray(list) ? list : []).filter(d => Number.isInteger(d) && d <= max))];
  // Состояние для правил: оплаты и начисления — из базы, остальное — из сохранённого прогресса приложения.
  function state(user) {
    let s = {}; try { s = JSON.parse(user.state_json || '{}'); } catch {}
    const t = today(user);
    return { events: models.payments.history(user.id).map(V.payment), grants: models.grants.list(user.id).map(V.grant),
      frozenDays: days(s.frozenDays, t + 1), bonusDays: days(s.bonusDays, t), cashback: s.cashback, gamesWon: s.gamesWon ? 1 : 0, gameDay: s.gameDay, earnedGoal: !!s.earnedGoal, goal: s.goal };
  }
  function of(user) {
    const s = state(user), t = today(user), xp = R.xp(s, t), i = R.levelIndex(xp);
    return { today: t, xp, level: i + 1, levelName: R.LEVELS[i].name, streak: R.streak(s, t), best: R.bestStreak(s, t), freezes: R.freezesLeft(s, t),
      cashback: R.cashbackTotal(s, t), card: R.cardTotal(s, t), next: R.next(s, t)[0] || null, paidToday: R.markedDays(s, t).has(t),
      ledger: R.ledger(s, t), badges: R.badges(s, t).filter(b => b.won).map(b => b.title) };
  }
  // Кэшбэк за оплату: ставка на момент покупки.
  function cashback(user, event) {
    if (event.category === 'utilities') return { rate: 0, amount: 0 };
    const p = catalog.partners.find(x => x.id === event.terminalId);
    const rate = R.rate(state(user), today(user), event.category, { smile: !!p?.smile, smileBonus: catalog.smileBonus });
    return { rate, amount: Math.round(event.amount * rate / 100) };
  }
  return { today, state, of, cashback };
};

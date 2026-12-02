/* Рейтинг города: общий для всех аккаунтов. Очки — засчитанные антифродом оплаты улыбкой за 7 дней,
 * при равенстве выше тот, у кого длиннее серия. Оплата одного пользователя двигает места у всех. */
'use strict';
const { displayName } = require('../views/presenters');
const R = require('../../dist/rewards.js');
const DAY = 86400000;

module.exports = ({ models, now }) => {
  function rank(city = 'Якутск') {
    const t = now(), days = new Map(), users = new Map(models.users.inCity(city).map(u => [u.id, u]));
    for (const d of models.payments.countedDays(city, t - 60 * DAY)) {
      if (!days.has(d.user_id)) days.set(d.user_id, new Set());
      days.get(d.user_id).add(d.day);
    }
    // Серия — по тем же правилам, что в приложении: дни с оплатой и заморозки, время Якутска.
    const streak = id => {
      const u = users.get(id), today = R.yktDay(t) + (u?.day_offset || 0), s = new Set(days.get(id) || []);
      try { for (const d of JSON.parse(u?.state_json || '{}').frozenDays || []) if (d <= today) s.add(d); } catch {}
      return R.runs(s, today).now;
    };
    const adjust = models.grants.ratingSince(t - 7 * DAY);
    const list = models.payments.weekly(city, t - 7 * DAY)
      .map(r => ({ id: r.id, name: displayName(r), demo: !!r.is_demo, smiles: Math.max(0, (r.smiles || 0) + (adjust[r.id] || 0)), streak: streak(r.id) }))
      .filter(r => r.smiles > 0 || !r.demo)
      .sort((a, b) => b.smiles - a.smiles || b.streak - a.streak || a.name.localeCompare(b.name, 'ru'));
    list.forEach((r, i) => { r.rank = i + 1; });
    return list;
  }

  const endsAt = () => (R.weekStart(R.yktDay(now())) + 7) * DAY - 9 * 3600e3;  // понедельник 00:00 по Якутску

  // Соревнование городов: сумма улыбок участников за 7 дней.
  function cities() {
    const all = models.users.cities().map(city => { const people = rank(city).filter(r => r.smiles > 0); return { city, smiles: people.reduce((n, r) => n + r.smiles, 0), people: people.length }; })
      .filter(c => c.people).sort((a, b) => b.smiles - a.smiles || a.city.localeCompare(b.city, 'ru'));
    return all.map((c, i) => ({ ...c, rank: i + 1 }));
  }

  function view(list, meId, city = 'Якутск') {
    const me = list.find(r => r.id === meId), first = list[0], third = list[2];
    const gap = r => me && r ? Math.max(0, r.smiles - me.smiles + (r.streak >= me.streak ? 1 : 0)) : 0;  // сколько улыбок нужно, чтобы обойти
    return {
      city, updatedAt: now(), total: list.length, prizes: R.WEEK_PRIZES,
      endsAt: endsAt(), toTop3: me && me.rank > 3 ? gap(third) : 0, toFirst: me && me.rank > 1 ? gap(first) : 0, thirdSmiles: third?.smiles || 0,
      me: me ? { rank: me.rank, smiles: me.smiles, streak: me.streak, name: me.name } : null,
      top: list.slice(0, 20).map(r => ({ rank: r.rank, name: r.name, smiles: r.smiles, streak: r.streak, demo: r.demo, me: r.id === meId }))
    };
  }

  // Кого обошёл пользователь: были выше него до оплаты и стали ниже после.
  function overtaken(before, after, userId) {
    const b = new Map(before.map(r => [r.id, r.rank])), a = new Map(after.map(r => [r.id, r.rank]));
    const mine = { before: b.get(userId), after: a.get(userId) };
    const passed = before.filter(r => r.id !== userId && mine.before && r.rank < mine.before && a.get(r.id) > mine.after);
    return { from: mine.before, to: mine.after, passed };
  }

  return { rank, view, cities, endsAt, overtaken };
};

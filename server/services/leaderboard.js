/* Рейтинг города: общий для всех аккаунтов. Очки — засчитанные антифродом оплаты улыбкой за 7 дней,
 * при равенстве выше тот, у кого длиннее серия. Оплата одного пользователя двигает места у всех. */
'use strict';
const { displayName } = require('../views/presenters');
const DAY = 86400000;

module.exports = ({ models, now }) => {
  function rank(city = 'Якутск') {
    const t = now(), today = Math.floor(t / DAY);
    const days = new Map();
    for (const d of models.payments.countedDays(city, t - 60 * DAY)) {
      if (!days.has(d.user_id)) days.set(d.user_id, new Set());
      days.get(d.user_id).add(d.day);
    }
    // Серия: подряд идущие дни с оплатой, последний — не раньше вчера (день в приложении — местный, допускаем +1).
    const streak = id => {
      const s = days.get(id); if (!s) return 0;
      let d = [today + 1, today, today - 1].find(x => s.has(x)); if (d === undefined) return 0;
      let n = 0; while (s.has(d)) { n++; d--; } return n;
    };
    const list = models.payments.weekly(city, t - 7 * DAY)
      .map(r => ({ id: r.id, name: displayName(r), demo: !!r.is_demo, smiles: r.smiles || 0, streak: streak(r.id) }))
      .filter(r => r.smiles > 0 || !r.demo)
      .sort((a, b) => b.smiles - a.smiles || b.streak - a.streak || a.name.localeCompare(b.name, 'ru'));
    list.forEach((r, i) => { r.rank = i + 1; });
    return list;
  }

  function view(list, meId, city = 'Якутск') {
    const me = list.find(r => r.id === meId);
    return {
      city, updatedAt: now(), total: list.length,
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

  return { rank, view, overtaken };
};

/* Оплаты: что, где, сколько, кто платил и решение антифрода. */
'use strict';
const REFUND = 'Покупка возвращена: награда за неё отменена.';
module.exports = q => ({
  get: (userId, id) => q('SELECT * FROM payments WHERE user_id = ? AND id = ?').get(userId, id),
  history: userId => q('SELECT * FROM payments WHERE user_id = ? ORDER BY ts').all(userId),
  insert(userId, e, verdict, ip, now) {
    q(`INSERT INTO payments (user_id, id, ts, day, amount, terminal_id, partner, category, kind, lat, lon, member, card, counted, rule, reason, received_at, ip, source, cashback, cashback_rate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(userId, e.id, e.ts, e.day, e.amount, e.terminalId, e.partner, e.category, e.kind, e.lat, e.lon, e.member, e.card, verdict.counted, verdict.rule, verdict.reason, now, ip, e.source || 'sandbox', e.cashback || 0, e.cashbackRate || 0);
    return this.get(userId, e.id);
  },
  refund: (userId, id) => q('UPDATE payments SET refunded = 1, rule = ?, reason = ? WHERE user_id = ? AND id = ? AND refunded = 0').run('refund', REFUND, userId, id).changes,
  removeForUser: userId => q('DELETE FROM payments WHERE user_id = ?').run(userId),
  summary: userId => q(`SELECT COUNT(*) AS total,
      SUM(CASE WHEN counted = 'full' AND refunded = 0 THEN 1 ELSE 0 END) AS counted,
      SUM(CASE WHEN counted = 'streak' AND refunded = 0 THEN 1 ELSE 0 END) AS streak_only,
      SUM(CASE WHEN counted = 'none' AND refunded = 0 THEN 1 ELSE 0 END) AS rejected,
      SUM(refunded) AS refunded, COALESCE(SUM(CASE WHEN refunded = 0 THEN amount END), 0) AS amount
    FROM payments WHERE user_id = ?`).get(userId),
  // Для рейтинга: засчитанные оплаты за период и дни с оплатами (для серии) — по всем пользователям города.
  weekly: (city, since) => q(`SELECT u.id, u.name, u.phone, u.is_demo,
      SUM(CASE WHEN p.counted = 'full' AND p.refunded = 0 AND p.ts >= ? THEN 1 ELSE 0 END) AS smiles
    FROM users u LEFT JOIN payments p ON p.user_id = u.id WHERE u.city = ? GROUP BY u.id`).all(since, city),
  lastFor: (userId, limit) => q('SELECT * FROM payments WHERE user_id = ? ORDER BY ts DESC LIMIT ?').all(userId, limit),
  countedDays: (city, since) => q(`SELECT p.user_id, p.day FROM payments p JOIN users u ON u.id = p.user_id
    WHERE u.city = ? AND p.refunded = 0 AND p.counted != 'none' AND p.ts >= ? GROUP BY p.user_id, p.day`).all(city, since),
  // Для карты: сколько раз за период платили улыбкой в каждой точке (без имён и сумм).
  terminalStats: since => Object.fromEntries(q("SELECT terminal_id, COUNT(*) AS n FROM payments WHERE ts >= ? AND refunded = 0 AND counted != 'none' GROUP BY terminal_id").all(since).map(r => [r.terminal_id, r.n])),
  count: () => q('SELECT COUNT(*) AS n FROM payments').get().n,
  adminList: () => q('SELECT p.id, p.ts, p.amount, p.partner, p.counted, p.rule, p.refunded, p.ip, p.source, p.cashback, u.phone, u.name FROM payments p JOIN users u ON u.id = p.user_id WHERE u.is_demo = 0 ORDER BY p.received_at DESC LIMIT 50').all()
});

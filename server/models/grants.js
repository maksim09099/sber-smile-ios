/* Начисления: опыт, кэшбэк, заморозки, зачтённые задания, поправки рейтинга — из админки и призы рейтинга. */
'use strict';
module.exports = q => ({
  list: userId => q('SELECT * FROM grants WHERE user_id = ? ORDER BY id').all(userId),
  add(userId, { kind, key = null, day, amount, title, source = 'admin' }, now) {
    const r = q('INSERT OR IGNORE INTO grants (user_id, kind, key, day, amount, title, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(userId, kind, key, day, amount, title, source, now);
    return r.changes ? q('SELECT * FROM grants WHERE id = ?').get(Number(r.lastInsertRowid)) : null;  // null — такое задание уже зачтено
  },
  remove: (userId, id) => q('DELETE FROM grants WHERE user_id = ? AND id = ?').run(userId, id).changes,
  ratingSince: since => Object.fromEntries(q("SELECT user_id, SUM(amount) AS n FROM grants WHERE kind = 'rating' AND created_at >= ? GROUP BY user_id").all(since).map(r => [r.user_id, r.n])),
  removeForUser: userId => q('DELETE FROM grants WHERE user_id = ?').run(userId)
});

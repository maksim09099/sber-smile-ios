/* Подписки браузеров на Web Push. */
'use strict';
module.exports = q => ({
  upsert: (userId, endpoint, p256dh, auth, now) => q(`INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, failures = 0`).run(userId, endpoint, p256dh, auth, now),
  remove: (userId, endpoint) => q('DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?').run(userId, endpoint),
  countFor: userId => q('SELECT COUNT(*) AS n FROM push_subscriptions WHERE user_id = ?').get(userId).n,
  byUser: userId => q('SELECT * FROM push_subscriptions WHERE user_id = ?').all(userId),
  ok: (id, now) => q('UPDATE push_subscriptions SET last_ok_at = ?, failures = 0 WHERE id = ?').run(now, id),
  fail: id => q('UPDATE push_subscriptions SET failures = failures + 1 WHERE id = ?').run(id),
  drop: id => q('DELETE FROM push_subscriptions WHERE id = ?').run(id),
  removeForUser: userId => q('DELETE FROM push_subscriptions WHERE user_id = ?').run(userId),
  count: () => q('SELECT COUNT(*) AS n FROM push_subscriptions').get().n
});

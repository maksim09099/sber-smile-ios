/* Токены нативных пушей (APNs) из iOS-сборки Capacitor. */
'use strict';
module.exports = q => ({
  upsert: (userId, token, platform, now) => q(`INSERT INTO native_tokens (token, user_id, platform, created_at) VALUES (?, ?, ?, ?)
      ON CONFLICT(token) DO UPDATE SET user_id = excluded.user_id, failures = 0`).run(token, userId, platform, now),
  byUser: userId => q('SELECT * FROM native_tokens WHERE user_id = ?').all(userId),
  remove: (userId, token) => q('DELETE FROM native_tokens WHERE user_id = ? AND token = ?').run(userId, token),
  ok: (token, now) => q('UPDATE native_tokens SET last_ok_at = ?, failures = 0 WHERE token = ?').run(now, token),
  fail: token => q('UPDATE native_tokens SET failures = failures + 1 WHERE token = ?').run(token),
  drop: token => q('DELETE FROM native_tokens WHERE token = ?').run(token),
  removeForUser: userId => q('DELETE FROM native_tokens WHERE user_id = ?').run(userId),
  countFor: userId => q('SELECT COUNT(*) AS n FROM native_tokens WHERE user_id = ?').get(userId).n,
  count: () => q('SELECT COUNT(*) AS n FROM native_tokens').get().n
});

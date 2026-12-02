/* Сессии: хэш токена, устройство, IP, браузер, срок. */
'use strict';
const crypto = require('node:crypto');
module.exports = q => ({
  create({ tokenHash, userId, deviceId, ip, ua, now, ttl }) {
    const id = crypto.randomUUID();
    q('INSERT INTO sessions (id, token_hash, user_id, device_id, ip, user_agent, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, tokenHash, userId, deviceId, ip, ua, now, now, now + ttl);
    return id;
  },
  byTokenHash: h => q('SELECT * FROM sessions WHERE token_hash = ?').get(h),
  touch: (id, ip, now) => q('UPDATE sessions SET last_seen_at = ?, ip = ? WHERE id = ?').run(now, ip, id),
  revoke: (id, now) => q('UPDATE sessions SET revoked_at = ? WHERE id = ?').run(now, id),
  revokeOwn: (id, userId, now) => q('UPDATE sessions SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL').run(now, id, userId).changes,
  active: (userId, now) => q('SELECT * FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ? ORDER BY last_seen_at DESC').all(userId, now),
  removeForUser: userId => q('DELETE FROM sessions WHERE user_id = ?').run(userId),
  activeCount: now => q('SELECT COUNT(*) AS n FROM sessions WHERE revoked_at IS NULL AND expires_at > ?').get(now).n,
  adminList: () => q('SELECT s.id, s.device_id, s.ip, s.user_agent, s.created_at, s.last_seen_at, s.revoked_at, u.phone, u.name FROM sessions s JOIN users u ON u.id = s.user_id ORDER BY s.last_seen_at DESC LIMIT 50').all()
});

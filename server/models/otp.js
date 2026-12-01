/* Коды входа: хранится только HMAC-хэш кода, срок и число попыток. */
'use strict';
module.exports = q => ({
  last: phone => q('SELECT * FROM otp_codes WHERE phone = ? ORDER BY created_at DESC LIMIT 1').get(phone),
  latestUnused: phone => q('SELECT * FROM otp_codes WHERE phone = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1').get(phone),
  create: (phone, hash, ip, now, ttl) => q('INSERT INTO otp_codes (phone, code_hash, created_at, expires_at, ip) VALUES (?, ?, ?, ?, ?)').run(phone, hash, now, now + ttl, ip),
  addAttempt: id => q('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(id),
  markUsed: (id, now) => q('UPDATE otp_codes SET used_at = ? WHERE id = ?').run(now, id),
  removeForPhone: phone => q('DELETE FROM otp_codes WHERE phone = ?').run(phone)
});

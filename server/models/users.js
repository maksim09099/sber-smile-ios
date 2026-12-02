/* Пользователи: аккаунт, имя, биометрия (только отметка), согласие на «рядом», прогресс. */
'use strict';
const crypto = require('node:crypto');
module.exports = q => ({
  byId: id => q('SELECT * FROM users WHERE id = ?').get(id),
  byPhone: phone => q('SELECT * FROM users WHERE phone = ?').get(phone),
  create(phone, { name = null, demo = false, city = 'Якутск', now = Date.now() } = {}) {
    const id = crypto.randomUUID();
    q('INSERT INTO users (id, phone, name, created_at, is_demo, city) VALUES (?, ?, ?, ?, ?, ?)').run(id, phone, name, now, demo ? 1 : 0, city);
    return this.byId(id);
  },
  touchLogin: (id, ip, now) => q('UPDATE users SET last_login_at = ?, last_ip = ? WHERE id = ?').run(now, ip, id),
  setName: (id, name) => q('UPDATE users SET name = ? WHERE id = ?').run(name, id),
  setNotifyGeo: (id, on) => q('UPDATE users SET notify_geo = ? WHERE id = ?').run(on ? 1 : 0, id),
  setState: (id, json, now) => q('UPDATE users SET state_json = ?, state_updated_at = ? WHERE id = ?').run(json, now, id),
  setBiometrics: (id, method, now) => q('UPDATE users SET biometrics_at = ?, biometrics_method = ? WHERE id = ?').run(now, method, id),
  setDayOffset: (id, n) => q('UPDATE users SET day_offset = ? WHERE id = ?').run(n, id),
  setNotifyPrefs: (id, prefs) => q('UPDATE users SET notify_prefs = ? WHERE id = ?').run(JSON.stringify(prefs), id),
  clearState: id => q('UPDATE users SET state_json = NULL, state_updated_at = NULL, day_offset = 0 WHERE id = ?').run(id),
  remove: id => q('DELETE FROM users WHERE id = ?').run(id),
  count: () => q('SELECT COUNT(*) AS n FROM users').get().n,
  real: () => q('SELECT * FROM users WHERE is_demo = 0').all(),
  cities: () => q('SELECT DISTINCT city FROM users').all().map(r => r.city),
  inCity: city => q('SELECT * FROM users WHERE city = ?').all(city),
  adminList: now => q(`SELECT u.*, (SELECT COUNT(*) FROM payments p WHERE p.user_id = u.id) AS payments,
      (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > ?) AS sessions
      FROM users u ORDER BY is_demo, created_at DESC LIMIT 100`).all(now)
});

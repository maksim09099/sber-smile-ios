/* Служебные отметки сервера (например, какая неделя рейтинга уже подведена). */
'use strict';
module.exports = q => ({
  get: key => q('SELECT value FROM meta WHERE key = ?').get(key)?.value ?? null,
  set: (key, value) => q('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value))
});

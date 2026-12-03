/* Заходы в приложение: одна строка на человека в день — для DAU/WAU/MAU. Что именно делал человек, здесь не хранится. */
'use strict';
module.exports = q => ({
  mark: (userId, day, ts) => q('INSERT OR IGNORE INTO activity (user_id, day, ts) VALUES (?, ?, ?)').run(userId, day, ts).changes,
  removeForUser: userId => q('DELETE FROM activity WHERE user_id = ?').run(userId)
});

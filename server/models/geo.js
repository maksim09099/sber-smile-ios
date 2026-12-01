/* Геопозиция: только последняя точка, округлённая до ~10 м. Истории перемещений нет. */
'use strict';
module.exports = q => ({
  last: userId => q('SELECT * FROM geo_last WHERE user_id = ?').get(userId),
  save: (userId, lat, lon, now) => q('INSERT INTO geo_last (user_id, lat, lon, ts) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET lat = excluded.lat, lon = excluded.lon, ts = excluded.ts')
    .run(userId, Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4, now),
  removeForUser: userId => q('DELETE FROM geo_last WHERE user_id = ?').run(userId)
});

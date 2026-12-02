/* Уведомления: что отправили пользователю и куда доставили. */
'use strict';
module.exports = q => ({
  insert: (userId, m, now) => Number(q('INSERT INTO notifications (user_id, kind, poi_id, title, body, url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(userId, m.kind, m.poiId || null, m.title, m.body, m.url || null, now).lastInsertRowid),
  setDelivery: (id, viaStream, viaPush) => q('UPDATE notifications SET via_stream = ?, via_push = ? WHERE id = ?').run(viaStream, viaPush, id),
  list: userId => q('SELECT id, kind, title, body, url, poi_id AS poiId, created_at AS createdAt, read_at AS readAt FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30').all(userId),
  markRead: (id, userId, now) => q('UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL').run(now, id, userId),
  recentForPoi: (userId, poiId, since) => !!q('SELECT 1 FROM notifications WHERE user_id = ? AND poi_id = ? AND created_at > ?').get(userId, poiId, since),
  geoCountSince: (userId, since) => q("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND kind LIKE 'geo_%' AND created_at > ?").get(userId, since).n,
  unread: userId => q('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL').get(userId).n,
  markAllRead: (userId, now) => q('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL').run(now, userId),
  kindSince: (userId, kind, since) => !!q('SELECT 1 FROM notifications WHERE user_id = ? AND kind = ? AND created_at > ?').get(userId, kind, since),
  removeForUser: userId => q('DELETE FROM notifications WHERE user_id = ?').run(userId),
  count: () => q('SELECT COUNT(*) AS n FROM notifications').get().n,
  adminList: () => q('SELECT n.id, n.kind, n.title, n.created_at, n.via_stream, n.via_push, u.phone, u.name FROM notifications n JOIN users u ON u.id = n.user_id ORDER BY n.id DESC LIMIT 50').all()
});

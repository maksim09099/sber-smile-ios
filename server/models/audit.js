/* Журнал действий: вход, ошибки входа, оплаты, согласия, удаление — с IP и браузером. */
'use strict';
module.exports = q => ({
  log: (action, req, userId = null, details = null, now = Date.now()) => q('INSERT INTO audit_log (ts, action, user_id, ip, user_agent, details) VALUES (?, ?, ?, ?, ?, ?)')
    .run(now, action, userId, req?.ip || null, req?.ua || null, details ? JSON.stringify(details) : null),
  adminList: () => q('SELECT a.ts, a.action, a.ip, a.details, u.phone, u.name FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 100').all()
});

/* Controller: админка (ключ в заголовке X-Admin-Token). */
'use strict';
const V = require('../views/presenters');

module.exports = ({ models, services, now, HttpError }) => [
  ['GET', /^\/api\/admin\/overview$/, ({ req }) => {
    models.audit.log('admin_view', req, null, null, now());
    return {
      counts: { users: models.users.count(), sessions: models.sessions.activeCount(now()), payments: models.payments.count(),
        notifications: models.notifications.count(), pushSubscriptions: models.pushSubs.count() },
      users: models.users.adminList(now()).map(u => ({ ...V.user(u), lastIp: u.last_ip, payments: u.payments, sessions: u.sessions, hasState: !!u.state_json, demo: !!u.is_demo })),
      leaderboard: services.leaderboard.view(services.leaderboard.rank(), null).top,
      sessions: models.sessions.adminList(),
      payments: models.payments.adminList(),
      notifications: models.notifications.adminList(),
      audit: models.audit.adminList()
    };
  }, { auth: false, admin: true }],

  ['POST', /^\/api\/admin\/notify$/, async ({ req, body }) => {
    const title = String(body.title || '').trim().slice(0, 80), text = String(body.body || '').trim().slice(0, 240);
    if (!title || !text) throw new HttpError(400, 'bad_message', 'Нужны заголовок и текст');
    const users = body.userId ? [models.users.byId(String(body.userId))].filter(Boolean) : models.users.inCity('Якутск').filter(u => !u.is_demo);
    for (const u of users) await services.notifier.deliver(u.id, { kind: 'system', title, body: text, url: '#home' });
    models.audit.log('admin_notify', req, null, { users: users.length }, now());
    return { sent: users.length };
  }, { auth: false, admin: true }]
];

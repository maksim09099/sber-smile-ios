/* Controller: профиль, прогресс, биометрия (только отметка), удаление аккаунта. */
'use strict';
const V = require('../views/presenters');

module.exports = ({ models, now, HttpError, services }) => {
  const summary = id => { const r = models.payments.summary(id); return { total: r.total, counted: r.counted || 0, streakOnly: r.streak_only || 0, rejected: r.rejected || 0, refunded: r.refunded || 0, amount: r.amount }; };
  return [
    // Профиль, прогресс и все оплаты — для нового устройства или после переустановки.
    ['GET', /^\/api\/me$/, ({ me }) => ({
      user: V.user(me.user), state: me.user.state_json ? JSON.parse(me.user.state_json) : null, stateUpdatedAt: me.user.state_updated_at,
      payments: models.payments.history(me.user.id).map(V.payment), summary: summary(me.user.id)
    })],

    ['PATCH', /^\/api\/me$/, ({ req, me, body }) => {
      if (body.name !== undefined) {
        models.users.setName(me.user.id, String(body.name || '').trim().slice(0, 40) || null);
        services.notifier.broadcast('leaderboard', { reason: 'name' });  // имя видно в рейтинге у всех
      }
      if (body.notifyGeo !== undefined) {
        models.users.setNotifyGeo(me.user.id, !!body.notifyGeo);
        models.audit.log(body.notifyGeo ? 'geo_consent_on' : 'geo_consent_off', req, me.user.id, null, now());
      }
      return { user: V.user(models.users.byId(me.user.id)) };
    }],

    // Настройки и прогресс мини-приложения (без оплат: они хранятся отдельно и проверяются антифродом).
    ['PUT', /^\/api\/me\/state$/, ({ me, body }) => {
      const state = body.state;
      if (!state || typeof state !== 'object' || Array.isArray(state)) throw new HttpError(400, 'bad_state', 'Нужен объект state');
      const { events, expert, dayOffset, ...rest } = state;
      const json = JSON.stringify(rest);
      if (json.length > 64 * 1024) throw new HttpError(413, 'too_large', 'Слишком большой прогресс');
      models.users.setState(me.user.id, json, now());
      return { ok: true, updatedAt: now() };
    }],

    // Биометрия: храним только факт и время. Снимков и видео лица на сервере нет.
    ['POST', /^\/api\/me\/biometrics$/, ({ req, me, body }) => {
      const method = body.method === 'smile-login' ? 'smile-login' : '4-pose';
      if (method === '4-pose') models.users.setBiometrics(me.user.id, method, now());
      models.audit.log(method === '4-pose' ? 'biometrics_enrolled' : 'login_smile', req, me.user.id, null, now());
      return { user: V.user(models.users.byId(me.user.id)) };
    }],

    // Удалить аккаунт и все данные — право пользователя (152-ФЗ).
    ['DELETE', /^\/api\/me$/, ({ req, me }) => {
      const id = me.user.id;
      models.transaction(() => {
        for (const m of ['payments', 'pushSubs', 'notifications', 'geo', 'sessions']) models[m].removeForUser(id);
        models.otp.removeForPhone(me.user.phone);
        models.users.remove(id);
      });
      models.audit.log('account_deleted', req, id, null, now());
      services.notifier.broadcast('leaderboard', { reason: 'account_deleted' });
      return { ok: true };
    }]
  ];
};

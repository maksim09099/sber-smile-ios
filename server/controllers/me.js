/* Controller: профиль, прогресс, биометрия (только отметка), удаление аккаунта. */
'use strict';
const V = require('../views/presenters');

module.exports = ({ models, now, HttpError, services }) => {
  return [
    // Профиль, прогресс и все оплаты — для нового устройства или после переустановки.
    ['GET', /^\/api\/me$/, ({ me }) => ({
      user: V.user(me.user), state: me.user.state_json ? JSON.parse(me.user.state_json) : null, stateUpdatedAt: me.user.state_updated_at,
      payments: models.payments.history(me.user.id).map(V.payment), grants: models.grants.list(me.user.id).map(V.grant),
      summary: services.payments.summary(me.user.id), unread: models.notifications.unread(me.user.id)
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
      if (body.notifyPrefs && typeof body.notifyPrefs === 'object') {
        const prefs = V.notifyPrefs(me.user);
        for (const k of Object.keys(V.PREFS)) if (typeof body.notifyPrefs[k] === 'boolean') prefs[k] = body.notifyPrefs[k];
        models.users.setNotifyPrefs(me.user.id, prefs);
      }
      return { user: V.user(models.users.byId(me.user.id)) };
    }],

    // Настройки и прогресс мини-приложения (без оплат: они хранятся отдельно и проверяются антифродом).
    ['PUT', /^\/api\/me\/state$/, ({ me, body }) => {
      const state = body.state;
      if (!state || typeof state !== 'object' || Array.isArray(state)) throw new HttpError(400, 'bad_state', 'Нужен объект state');
      const { events, grants, expert, dayOffset, lb, lbCities, lbCity, ...rest } = state;  // оплаты, начисления и рейтинг — только с сервера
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
        for (const m of ['payments', 'grants', 'pushSubs', 'nativeTokens', 'notifications', 'geo', 'sessions', 'activity']) models[m].removeForUser(id);
        models.otp.removeForPhone(me.user.phone);
        models.users.remove(id);
      });
      models.audit.log('account_deleted', req, id, null, now());
      services.notifier.broadcast('leaderboard', { reason: 'account_deleted' });
      return { ok: true };
    }]
  ];
};

/* Controller: защищённая админ-панель. Здесь вся отладка и показ для жюри: тестовый терминал, начисления, рейтинг,
 * задания, уведомления, «рядом», время. В приложении этих инструментов нет — оно только получает результат с сервера. */
'use strict';
const catalog = require('../../dist/offers.js');
const R = require('../../dist/rewards.js');
const V = require('../views/presenters');
const DAY = 86400000, MIN = 60000;

module.exports = ({ models, services, now, limit, HttpError, config }) => {
  const { notifier, payments, progress, leaderboard, nearby, adminAuth, apns, geo } = services;
  const A = { auth: false, admin: true };
  const userOf = id => { const u = models.users.byId(id); if (!u || u.is_demo) throw new HttpError(404, 'no_user', 'Пользователь не найден'); return u; };
  const mask = rows => rows.map(r => ({ ...r, phone: r.phone ? V.maskPhone(r.phone) : null }));
  const int = (v, min, max, msg) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, 'bad_value', msg); return n; };
  const text = (v, max) => String(v || '').trim().slice(0, max);
  const log = (req, action, user, details) => models.audit.log(action, req, user?.id || null, details, now());
  const secure = req => !!req.socket.encrypted || (config.trustProxy && req.headers['x-forwarded-proto'] === 'https');
  const U = (method, tail, handler) => [method, new RegExp('^/api/admin/users/([\\w-]+)' + tail + '$'), ctx => handler({ ...ctx, user: userOf(ctx.params[0]) }), A];
  const updated = (user, data) => notifier.send(user.id, 'update', data);
  // Готовые уведомления для показа — те же тексты, что приходят в жизни, на данных этого пользователя.
  function preset(name, user) {
    if (name === 'rank_down') {
      const rows = leaderboard.rank(), i = rows.findIndex(r => r.id === user.id);
      const rival = (i > 0 ? rows[i - 1] : rows.find(r => r.id !== user.id))?.name || 'Сосед по рейтингу';
      return i === 0
        ? { kind: 'rank_down', title: `${rival} догоняет вас в рейтинге`, body: 'Отрыв — одна улыбка. Заплатите улыбкой, чтобы удержать первое место.', url: '#ranking' }
        : { kind: 'rank_down', title: `${rival} обходит вас в рейтинге`, body: `Теперь вы на ${i < 0 ? rows.length + 1 : i + 1}-м месте. Заплатите улыбкой, чтобы вернуть место.`, url: '#ranking' };
    }
    if (name === 'nearby') {
      const p = catalog.partners.find(x => x.smile && x.id.startsWith('ykt-')) || catalog.partners[0];
      return { kind: 'geo_partner', title: `Рядом терминал улыбки: ${p.name}`, body: 'Оплатите улыбкой: кэшбэк выше, чем картой, и засчитается задание дня.', url: '#map' };
    }
    if (name === 'museum') {
      const poi = geo.POIS.find(x => x.kind === 'museum');
      return { ...geo.message({ poi, dist: 120 }, geo.rules.drivingKmh + 30), url: '#map' };
    }
    if (name === 'streak') {
      const p = progress.of(user), n = Math.max(1, p.streak);
      return { kind: 'streak_risk', title: `Серия ${n} ${R.dayWord(n)} сгорит сегодня`, body: p.freezes ? 'Заплатите улыбкой до полуночи или используйте заморозку.' : 'Заплатите улыбкой до полуночи, чтобы её сохранить.', url: '#streak' };
    }
    throw new HttpError(400, 'bad_preset', 'Неизвестное уведомление');
  }

  function grant(req, user, g) {
    const row = models.grants.add(user.id, { day: progress.today(user), ...g }, now());
    if (!row) throw new HttpError(409, 'already', 'Это задание сегодня уже зачтено');
    log(req, 'admin_grant', user, { kind: g.kind, key: g.key, amount: g.amount });
    return V.grant(row);
  }

  return [
    ['POST', /^\/api\/admin\/login$/, ({ req, res, body }) => {
      limit('admin-login:' + req.ip, 10, 15 * MIN);
      const t = adminAuth.login(String(body.key || '').trim());
      log(req, t ? 'admin_login' : 'admin_login_failed');
      if (!t) throw new HttpError(401, 'wrong_key', 'Неверный ключ');
      res.setHeader('Set-Cookie', adminAuth.cookie(t, secure(req)));
      return { ok: true };
    }, { auth: false }],
    ['POST', /^\/api\/admin\/logout$/, ({ req, res }) => {
      adminAuth.logout(req); log(req, 'admin_logout');
      res.setHeader('Set-Cookie', adminAuth.cookie('', secure(req)));
      return { ok: true };
    }, A],

    ['GET', /^\/api\/admin\/overview$/, ({ req }) => ({
      counts: { users: models.users.count(), sessions: models.sessions.activeCount(now()), payments: models.payments.count(),
        notifications: models.notifications.count(), pushSubscriptions: models.pushSubs.count(), nativeTokens: models.nativeTokens.count() },
      apns: apns.configured,
      terminals: [...catalog.partners.map(p => ({ id: p.id, name: p.name, category: catalog.categories[p.category], smile: !!p.smile })), ...Object.entries(payments.GOS).map(([id, name]) => ({ id, name, category: catalog.categories.utilities, smile: false }))],
      levels: R.LEVELS, prizes: R.WEEK_PRIZES,
      tasks: [...Object.entries(R.TASKS).map(([id, t]) => ({ id, title: t.title, xp: t.xp })), { id: 'weekly', title: R.WEEKLY.title, xp: R.WEEKLY.xp }],
      places: geo.POIS.map(p => ({ id: p.id, name: p.name, kind: p.kind })),
      rules: services.antifraud.rules, ruleNames: services.antifraud.ruleNames,
      users: models.users.adminList(now()).map(u => ({ ...V.user(u), phone: V.maskPhone(u.phone), payments: u.payments, sessions: u.sessions, demo: !!u.is_demo, online: notifier.isOpen(u.id), lastIp: u.last_ip })),
      leaderboard: leaderboard.view(leaderboard.rank(), null).top,
      sessions: mask(models.sessions.adminList()),
      payments: mask(models.payments.adminList()),
      notifications: mask(models.notifications.adminList()),
      audit: mask(models.audit.adminList())
    }), A],

    U('GET', '', ({ user }) => {
      const p = progress.of(user);
      return { user: { ...V.user(user), phone: V.maskPhone(user.phone) }, online: notifier.isOpen(user.id), push: { web: models.pushSubs.countFor(user.id), native: models.nativeTokens.countFor(user.id), apns: apns.configured },
        progress: { ...p, ledger: p.ledger.slice(0, 8) }, rank: leaderboard.rank().find(r => r.id === user.id)?.rank || null,
        payments: models.payments.lastFor(user.id, 15).map(V.payment), grants: models.grants.list(user.id).slice(-15).reverse().map(V.grant) };
    }),

    // Тестовый терминал: оплата проходит весь путь (антифрод, кэшбэк, рейтинг, уведомления), деньги не списываются.
    U('POST', '/payments', ({ req, user, body }) => payments.record(user, body, { req })),
    U('POST', '/payments/([\\w-]+)/refund', ({ req, user, params }) => payments.refund(user, params[1], req)),
    U('POST', '/scenario', async ({ req, user, body }) => {
      const pay = (terminalId, amount, minutesAgo = 0, opts = {}) => payments.record(user, { terminalId, amount, minutesAgo }, { req, ...opts });
      switch (body.name) {
        case 'small': return pay('ykt-metro-01', 50);
        case 'split': await pay('ykt-coffee-07', 400, 3, { silent: true }); return pay('ykt-coffee-07', 390);
        case 'teleport': await pay('ykt-shop-03', 760, 20, { silent: true }); return pay('msk-coffee-01', 310);
        case 'week': {  // неделя оплат — чтобы показать серию, бейджи и кэшбэк
          const plan = [[6, 'ykt-coffee-07', 280], [5, 'ykt-shop-03', 1240], [4, 'ykt-coffee-12', 310], [3, 'ykt-pharm-02', 620], [2, 'ykt-food-05', 410], [1, 'ykt-fuel-04', 1850], [0, 'ykt-coffee-21', 320]];
          for (const [d, t, sum] of plan) await pay(t, sum, d * 24 * 60 + (d ? 90 : 0), { seed: true });
          updated(user, { kind: 'sync' });
          return { ok: true, payments: plan.length };
        }
        default: throw new HttpError(400, 'bad_scenario', 'Неизвестный сценарий');
      }
    }),

    // Уровень сразу: опыт добирается до порога — в приложении открываются привилегии этого уровня.
    U('POST', '/level', async ({ req, user, body }) => {
      const lv = int(body.level, 2, R.LEVELS.length, `Уровень от 2 до ${R.LEVELS.length}`), L = R.LEVELS[lv - 1], p = progress.of(user);
      const delta = L.at + 10 - p.xp;
      if (delta <= 0) throw new HttpError(409, 'already', `Уже уровень ${p.level} «${p.levelName}». Чтобы начать заново — «Всё с нуля»`);
      if (delta > 5000) throw new HttpError(400, 'too_much', 'Слишком большой скачок опыта');
      grant(req, user, { kind: 'xp', amount: delta, title: `Уровень «${L.name}»` });
      updated(user, { kind: 'sync' });
      await notifier.deliver(user.id, { kind: 'grant', title: `Новый уровень: «${L.name}»`, body: `Открыто: ${L.gives}.`, url: '#home' });
      return { level: lv, name: L.name, xp: L.at + 10 };
    }),
    // Приз недели за выбранное место — как в понедельник после подсчёта рейтинга.
    U('POST', '/prize', async ({ req, user, body }) => {
      const place = int(body.place, 1, 3, 'Место от 1 до 3'), prize = R.WEEK_PRIZES[place - 1], day = progress.today(user);
      models.grants.add(user.id, { kind: 'xp', key: 'prize', day, amount: prize.xp, title: `${place}-е место за неделю`, source: 'prize' }, now());
      if (prize.rate) models.grants.add(user.id, { kind: 'boost', key: 'prize', day, amount: prize.rate, title: `Кэшбэк ${prize.rate}% на неделю`, source: 'prize' }, now());
      if (prize.freeze) models.grants.add(user.id, { kind: 'freeze', key: 'prize', day, amount: prize.freeze, title: 'Приз рейтинга', source: 'prize' }, now());
      log(req, 'admin_prize', user, { place });
      updated(user, { kind: 'sync' });
      await notifier.deliver(user.id, { kind: 'prize', title: `${place}-е место за неделю`, body: `Приз: ${prize.rate ? `кэшбэк ${prize.rate}% на неделю и ` : ''}+${prize.xp} XP${prize.freeze ? ' и заморозка серии' : ''}.`, url: '#ranking' });
      return { place, xp: prize.xp, rate: prize.rate || 0, freeze: prize.freeze || 0 };
    }),

    U('POST', '/grants', async ({ req, user, body }) => {
      const kind = String(body.kind), LIM = { xp: 5000, cashback: 50000, freeze: 10 };
      if (!LIM[kind]) throw new HttpError(400, 'bad_kind', 'Можно начислить опыт, кэшбэк или заморозку');
      const amount = int(body.amount, -LIM[kind], LIM[kind], 'Неверная сумма начисления');
      if (!amount) throw new HttpError(400, 'bad_value', 'Сумма не может быть нулём');
      const g = grant(req, user, { kind, amount, title: text(body.title, 60) || { xp: 'Начисление опыта', cashback: 'Начисление кэшбэка', freeze: 'Заморозка серии' }[kind] });
      updated(user, { kind: 'grant', grant: g });
      const what = { xp: `${amount > 0 ? '+' : ''}${amount} XP`, cashback: `${amount > 0 ? '+' : ''}${amount} ₽ кэшбэка`, freeze: `Заморозки: ${amount > 0 ? '+' : ''}${amount}` }[kind];
      await notifier.deliver(user.id, { kind: 'grant', title: what, body: g.title, url: '#home' }, { quietInApp: true });
      return { grant: g, progress: progress.of(user) };
    }),
    U('DELETE', '/grants/(\\d+)', ({ req, user, params }) => {
      if (!models.grants.remove(user.id, Number(params[1]))) throw new HttpError(404, 'not_found', 'Начисление не найдено');
      log(req, 'admin_grant_removed', user, { id: params[1] });
      updated(user, { kind: 'sync' }); notifier.broadcast('leaderboard', { reason: 'grant' });
      return { ok: true };
    }),

    U('POST', '/rating', async ({ req, user, body }) => {
      const delta = int(body.delta, -100, 100, 'Поправка от −100 до 100 улыбок');
      if (!delta) throw new HttpError(400, 'bad_value', 'Поправка не может быть нулём');
      const before = leaderboard.rank();
      const g = grant(req, user, { kind: 'rating', amount: delta, title: 'Поправка рейтинга' });
      const after = leaderboard.rank(), { from, to } = leaderboard.overtaken(before, after, user.id);
      notifier.broadcast('leaderboard', { reason: 'admin' });
      if (from !== to) await notifier.deliver(user.id, { kind: to < from ? 'rank_up' : 'rank_down', title: `Вы на ${to}-м месте в рейтинге Якутска`, body: `Было ${from}-е место.`, url: '#ranking' });
      return { grant: g, from, to };
    }),

    U('POST', '/tasks', async ({ req, user, body }) => {
      const key = String(body.task), t = key === 'weekly' ? R.WEEKLY : R.TASKS[key];
      if (!t) throw new HttpError(400, 'bad_task', 'Нет такого задания');
      const g = grant(req, user, { kind: 'task', key, amount: t.xp, title: t.title });
      updated(user, { kind: 'task', title: t.title, xp: t.xp });
      await notifier.deliver(user.id, { kind: 'grant', title: 'Задание выполнено', body: `${t.title} · +${t.xp} XP`, url: '#quests' }, { quietInApp: true });
      return { grant: g, progress: progress.of(user) };
    }),

    U('POST', '/geo', async ({ req, user, body }) => {
      const poi = geo.POIS.find(p => p.id === body.poiId);
      if (!poi) throw new HttpError(400, 'bad_place', 'Нет такого места');
      const r = await nearby(user, { lat: poi.lat + 0.0005, lon: poi.lon, speedMs: int(body.speedKmh ?? 5, 0, 200, 'Скорость 0–200 км/ч') / 3.6 }, { force: body.force !== false });
      log(req, 'admin_geo', user, { poi: poi.id, reason: r.reason || 'sent' });
      return r;
    }),

    U('POST', '/time', ({ req, user, body }) => {
      const days = body.reset ? 0 : (user.day_offset || 0) + int(body.days, 1, 10, 'Сдвиг на 1–10 дней');
      if (days > 40) throw new HttpError(400, 'bad_value', 'Сдвиг не больше 40 дней');
      models.users.setDayOffset(user.id, days);
      log(req, 'admin_time', user, { days });
      updated(user, { kind: 'time', dayOffset: days });
      return { dayOffset: days };
    }),

    // Тестовая биометрия: вход без камеры на показе. Отмечается отдельно от настоящей.
    U('POST', '/biometrics', ({ req, user }) => {
      if (user.biometrics_method !== '4-pose') models.users.setBiometrics(user.id, 'test', now());  // настоящую отметку не трогаем
      log(req, 'admin_test_biometrics', user);
      const opened = updated(user, { kind: 'biometrics' });
      return { ok: true, opened };
    }),

    U('POST', '/reset', ({ req, user }) => {
      models.transaction(() => { for (const m of ['payments', 'grants', 'notifications', 'geo']) models[m].removeForUser(user.id); models.users.clearState(user.id); models.users.setDayOffset(user.id, 0); });
      log(req, 'admin_reset', user);
      updated(user, { kind: 'reset' }); notifier.broadcast('leaderboard', { reason: 'reset' });
      return { ok: true, reset: true, level: 1, name: R.LEVELS[0].name };
    }),

    ['POST', /^\/api\/admin\/notify$/, async ({ req, body }) => {
      const title = text(body.title, 80), msg = text(body.body, 240), channel = ['auto', 'push', 'inapp'].includes(body.channel) ? body.channel : 'auto';
      if (body.preset) {
        const user = userOf(String(body.userId || '')), note = preset(String(body.preset), user);
        const r = await notifier.deliver(user.id, note, { channel });
        log(req, 'admin_notify', user, { preset: String(body.preset), channel });
        return { sent: 1, inApp: r.viaStream, push: r.viaPush, title: note.title };
      }
      if (!title || !msg) throw new HttpError(400, 'bad_message', 'Нужны заголовок и текст');
      const users = body.userId ? [userOf(String(body.userId))] : models.users.real();
      let inApp = 0, push = 0;
      for (const u of users) { const r = await notifier.deliver(u.id, { kind: 'system', title, body: msg, url: '#home' }, { channel }); inApp += r.viaStream; push += r.viaPush; }
      log(req, 'admin_notify', users.length === 1 ? users[0] : null, { users: users.length, channel });
      return { sent: users.length, inApp, push };
    }, A]
  ];
};

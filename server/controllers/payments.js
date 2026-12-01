/* Controller: оплаты. Решение антифрода принимает сервер; оплата двигает рейтинг города у всех,
 * а тем, кого обошли, приходит уведомление. */
'use strict';
const catalog = require('../../dist/offers.js');
const V = require('../views/presenters');
const DAY = 86400000, MIN = 60000;
const GOS = { 'gos-power': 'Электроэнергия', 'gos-water': 'Вода и отопление', 'gos-tax': 'Налог на имущество', 'gos-fine': 'Штраф ГИБДД', 'gos-kids': 'Детский сад' };
const kindFor = c => ({ coffee: 'coffee', groceries: 'shop', food: 'food' })[c] || c;
const place = n => `${n}-м месте`;

module.exports = ({ models, services, limit, now, HttpError }) => {
  const { antifraud, leaderboard, notifier } = services;
  const summary = id => { const r = models.payments.summary(id); return { total: r.total, counted: r.counted || 0, streakOnly: r.streak_only || 0, rejected: r.rejected || 0, refunded: r.refunded || 0, amount: r.amount }; };
  const history = userId => models.payments.history(userId).map(V.payment);

  function validate(body) {
    const id = String(body.id || '');
    if (!/^[\w-]{4,40}$/.test(id)) throw new HttpError(400, 'bad_id', 'Неверный id оплаты');
    const amount = Number(body.amount);
    if (!Number.isInteger(amount) || amount < 1 || amount > 1_000_000) throw new HttpError(400, 'bad_amount', 'Сумма от 1 до 1 000 000 ₽');
    const ts = Number(body.ts);
    // Время оплаты присылает эмулятор терминала; режим эксперта сдвигает дни, поэтому окно ±45 дней.
    if (!Number.isFinite(ts) || Math.abs(ts - now()) > 45 * DAY) throw new HttpError(400, 'bad_ts', 'Время оплаты вне допустимого окна');
    const day = Number(body.day);
    if (!Number.isInteger(day) || Math.abs(day - Math.floor(ts / DAY)) > 1) throw new HttpError(400, 'bad_day', 'День оплаты не совпадает со временем');
    const terminalId = String(body.terminalId || '');
    const partner = catalog.partners.find(p => p.id === terminalId);
    if (!partner && !GOS[terminalId]) throw new HttpError(400, 'unknown_terminal', 'Неизвестный терминал');
    const p = partner || { id: terminalId, name: GOS[terminalId], category: 'utilities', lat: null, lon: null };
    return { id, ts, day, amount, terminalId, partner: p.name, category: p.category, kind: kindFor(p.category), lat: p.lat ?? null, lon: p.lon ?? null,
      member: String(body.member || 'me').slice(0, 20), card: String(body.card || 'card-4512').slice(0, 40) };
  }

  function store(user, event, req) {
    const existing = models.payments.get(user.id, event.id);
    if (existing) return { payment: V.payment(existing), duplicate: true };
    const verdict = antifraud.evaluate(event, history(user.id));
    return { payment: V.payment(models.payments.insert(user.id, event, verdict, req.ip, now())), duplicate: false };
  }

  // После оплаты: рейтинг у всех обновляется, обойдённым — уведомление, себе — «вы поднялись».
  async function afterPayment(user, before) {
    const after = leaderboard.rank();
    const { from, to, passed } = leaderboard.overtaken(before, after, user.id);
    notifier.broadcast('leaderboard', { reason: 'payment' });
    if (from && to && to < from) {
      const me = after.find(r => r.id === user.id);
      await notifier.deliver(user.id, { kind: 'rank_up', title: `Вы на ${place(to)} в рейтинге Якутска`, body: passed.length ? `Вы обошли: ${passed.map(p => p.name).join(', ')}.` : 'Так держать!', url: '#ranking' });
      for (const p of passed.filter(x => !x.demo)) {
        await notifier.deliver(p.id, { kind: 'rank_down', title: `${me.name} обошёл вас в рейтинге`, body: `Теперь вы на ${place(after.find(r => r.id === p.id).rank)}. Заплатите улыбкой, чтобы вернуть место.`, url: '#ranking' });
      }
    }
    return { rank: to || null };
  }

  return [
    ['POST', /^\/api\/payments$/, async ({ req, me, body }) => {
      limit('pay:' + me.user.id, 60, MIN);
      const before = leaderboard.rank();
      const { payment, duplicate } = store(me.user, validate(body), req);
      let rank = null;
      if (!duplicate) {
        models.audit.log('payment', req, me.user.id, { id: payment.id, amount: payment.amount, counted: payment.counted, rule: payment.rule }, now());
        ({ rank } = await afterPayment(me.user, before));
      }
      return { payment, duplicate, summary: summary(me.user.id), rank };
    }],

    // Перенос оплат, сделанных без сети или до входа: по порядку времени, каждая — через антифрод.
    ['POST', /^\/api\/payments\/bulk$/, ({ req, me, body }) => {
      const list = Array.isArray(body.events) ? body.events : [];
      if (list.length > 500) throw new HttpError(413, 'too_many', 'Не больше 500 оплат за раз');
      const events = list.map(validate).sort((a, b) => a.ts - b.ts);
      models.transaction(() => { for (const e of events) store(me.user, e, req); });
      for (const id of new Set((Array.isArray(body.refunded) ? body.refunded : []).map(String))) models.payments.refund(me.user.id, id);
      models.audit.log('payments_sync', req, me.user.id, { count: events.length }, now());
      notifier.broadcast('leaderboard', { reason: 'sync' });
      return { payments: history(me.user.id), summary: summary(me.user.id) };
    }],

    ['POST', /^\/api\/payments\/([\w-]+)\/refund$/, ({ req, me, params }) => {
      if (!models.payments.refund(me.user.id, params[0])) throw new HttpError(404, 'not_found', 'Оплата не найдена или уже возвращена');
      models.audit.log('refund', req, me.user.id, { id: params[0] }, now());
      notifier.broadcast('leaderboard', { reason: 'refund' });
      return { payment: V.payment(models.payments.get(me.user.id, params[0])), summary: summary(me.user.id) };
    }]
  ];
};

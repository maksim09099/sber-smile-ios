/* Приём оплаты. Оплату сообщает терминал (сейчас — тестовый, из админ-панели; в продукте — банк), не приложение:
 * антифрод → кэшбэк → прогресс → рейтинг города → событие в приложение и уведомления. */
'use strict';
const crypto = require('node:crypto');
const catalog = require('../../dist/offers.js');
const R = require('../../dist/rewards.js');
const V = require('../views/presenters');
const { HttpError } = require('../http/kit');
const DAY = 86400000, MIN = 60000;
const GOS = { 'gos-power': 'Электроэнергия', 'gos-water': 'Вода и отопление', 'gos-tax': 'Налог на имущество', 'gos-fine': 'Штраф ГИБДД', 'gos-kids': 'Детский сад' };
const kindFor = c => ({ coffee: 'coffee', groceries: 'shop', food: 'food' })[c] || c;
const place = n => `${n}-м месте`;

module.exports = ({ models, services, now }) => {
  const { antifraud, leaderboard, notifier, progress } = services;
  const history = userId => models.payments.history(userId).map(V.payment);
  const summary = id => { const r = models.payments.summary(id); return { total: r.total, counted: r.counted || 0, streakOnly: r.streak_only || 0, rejected: r.rejected || 0, refunded: r.refunded || 0, amount: r.amount }; };

  function build(user, body, { onlyGos = false } = {}) {
    const terminalId = String(body.terminalId || '');
    const partner = onlyGos ? null : catalog.partners.find(p => p.id === terminalId);
    if (!partner && !GOS[terminalId]) throw new HttpError(400, 'unknown_terminal', 'Неизвестный терминал');
    const amount = Number(body.amount);
    if (!Number.isInteger(amount) || amount < 1 || amount > 1_000_000) throw new HttpError(400, 'bad_amount', 'Сумма от 1 до 1 000 000 ₽');
    const minutesAgo = Number(body.minutesAgo || 0);
    if (!Number.isFinite(minutesAgo) || minutesAgo < 0 || minutesAgo > 40 * 24 * 60) throw new HttpError(400, 'bad_time', 'Оплата не старше 40 дней');
    const id = String(body.id || 'p' + crypto.randomBytes(6).toString('hex'));
    if (!/^[\w-]{4,40}$/.test(id)) throw new HttpError(400, 'bad_id', 'Неверный id оплаты');
    const member = /^[\w-]{1,20}$/.test(String(body.member || 'me')) ? String(body.member || 'me') : 'me';
    const p = partner || { id: terminalId, name: GOS[terminalId], category: 'utilities' };
    const ts = now() + (user.day_offset || 0) * DAY - minutesAgo * MIN;
    return { id, ts, day: R.yktDay(ts), amount, terminalId, partner: p.name, category: p.category, kind: kindFor(p.category), lat: p.lat ?? null, lon: p.lon ?? null,
      member, card: body.sameCard || member === 'me' ? 'card-4512' : 'card-' + member, source: 'sandbox' };
  }

  // После оплаты: рейтинг у всех обновляется; обойдённым — уведомление, себе — «вы поднялись».
  async function moveRating(user, before, notifyPeople = true) {
    const after = leaderboard.rank();
    const { from, to, passed } = leaderboard.overtaken(before, after, user.id);
    notifier.broadcast('leaderboard', { reason: 'payment' });
    if (notifyPeople && from && to && to < from) {
      const me = after.find(r => r.id === user.id);
      await notifier.deliver(user.id, { kind: 'rank_up', title: `Вы на ${place(to)} в рейтинге Якутска`, body: passed.length ? `Вы обошли: ${passed.map(p => p.name).join(', ')}.` : 'Так держать!', url: '#ranking' });
      for (const p of passed.filter(x => !x.demo))
        await notifier.deliver(p.id, { kind: 'rank_down', title: `${me.name} обходит вас в рейтинге`, body: `Теперь вы на ${place(after.find(r => r.id === p.id).rank)}. Заплатите улыбкой, чтобы вернуть место.`, url: '#ranking' });
    }
    return to || null;
  }

  async function record(user, body, { req = null, onlyGos = false, silent = false, seed = false } = {}) {
    const event = build(user, body, { onlyGos });
    const existing = models.payments.get(user.id, event.id);
    if (existing) return { payment: V.payment(existing), duplicate: true, gain: 0, earned: [], rank: null };
    const ranks = leaderboard.rank(), before = progress.of(user), seen = new Set(before.ledger.map(e => e.key + ':' + e.day));
    const verdict = antifraud.evaluate(event, history(user.id));
    const cb = verdict.counted === 'none' ? { rate: 0, amount: 0 } : progress.cashback(user, event);  // отклонено антифродом — без кэшбэка
    const payment = V.payment(models.payments.insert(user.id, { ...event, cashback: cb.amount, cashbackRate: cb.rate }, verdict, req?.ip || null, now()));
    const after = progress.of(user);
    const earned = after.ledger.filter(e => !seen.has(e.key + ':' + e.day)).map(({ key, title, sub, xp, art }) => ({ key, title, sub, xp, art }));
    const result = { payment, duplicate: false, gain: after.xp - before.xp, earned };
    models.audit.log('payment', req, user.id, { id: payment.id, amount: payment.amount, counted: payment.counted, rule: payment.rule, source: payment.source }, now());
    if (!silent && !seed) {
      notifier.send(user.id, 'update', { kind: 'payment', ...result });
      await notifier.deliver(user.id, { kind: 'payment', title: `Оплата улыбкой · ${payment.amount} ₽`, body: [payment.partner, cb.amount ? `кэшбэк ${cb.amount} ₽` : '', result.gain ? `+${result.gain} XP` : ''].filter(Boolean).join(' · '), url: '#txs' }, { quietInApp: true });
    }
    return { ...result, rank: await moveRating(user, ranks, !seed) };
  }

  function refund(user, id, req) {
    if (!models.payments.refund(user.id, id)) throw new HttpError(404, 'not_found', 'Оплата не найдена или уже возвращена');
    models.audit.log('refund', req, user.id, { id }, now());
    const payment = V.payment(models.payments.get(user.id, id));
    notifier.send(user.id, 'update', { kind: 'refund', payment });
    notifier.broadcast('leaderboard', { reason: 'refund' });
    return { payment, summary: summary(user.id) };
  }
  return { record, refund, summary, history, GOS };
};

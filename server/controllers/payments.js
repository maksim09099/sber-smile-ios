/* Controller: оплаты пользователя. Покупки на кассе сообщает терминал (services/payments, сейчас — тестовый из админ-панели),
 * приложение их не создаёт. Пользователь сам проводит только платежи ЖКХ и налогов — с подтверждением улыбкой. */
'use strict';
const MIN = 60000;

module.exports = ({ services, limit }) => [
  ['POST', /^\/api\/payments$/, async ({ req, me, body }) => {
    limit('pay:' + me.user.id, 20, MIN);
    const r = await services.payments.record(me.user, { id: body.id, terminalId: body.terminalId, amount: body.amount }, { req, onlyGos: true, silent: true });
    return { ...r, summary: services.payments.summary(me.user.id) };
  }]
];

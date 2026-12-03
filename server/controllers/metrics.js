/* Controller: метрики продукта для админки и Grafana. Только для администратора: cookie админки, X-Admin-Token
 * или Authorization: Bearer <ключ> (так ходят Prometheus и Grafana). */
'use strict';
const { Raw } = require('../http/kit');

module.exports = ({ models, services, now, HttpError }) => {
  const A = { auth: false, admin: true };
  const { metrics } = services;
  const int = (v, min, max, msg) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, 'bad_value', msg); return n; };
  return [
    // ?days=7…90 — период графиков; ?demo=0 — только настоящие данные, даже если демо-данные заполнены.
    ['GET', /^\/api\/admin\/metrics$/, ({ url }) => metrics.compute({
      days: int(url.searchParams.get('days') ?? 30, 7, 90, 'Период от 7 до 90 дней'),
      demo: url.searchParams.get('demo') === '0' ? false : undefined
    }), A],
    ['GET', /^\/api\/admin\/metrics\/prometheus$/, () => new Raw(metrics.prometheus(), 'text/plain; version=0.0.4; charset=utf-8'), A],
    ['POST', /^\/api\/admin\/metrics\/demo$/, ({ req, body }) => {
      const r = metrics.seedDemo({ users: int(body.users ?? 500, 50, 5000, 'Демо-пользователей от 50 до 5000') });
      models.audit.log('admin_metrics_demo', req, null, r, now());
      return { ok: true, ...r };
    }, A],
    ['DELETE', /^\/api\/admin\/metrics\/demo$/, ({ req }) => {
      metrics.clearDemo();
      models.audit.log('admin_metrics_demo_cleared', req, null, null, now());
      return { ok: true };
    }, A]
  ];
};

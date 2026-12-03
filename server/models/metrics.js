/* Метрики для админки и Grafana: выборки для DAU/MAU, удержания, воронки и оплат.
 * Демо-соперники рейтинга (users.is_demo = 1) в метрики не попадают.
 * demo = true — к настоящим данным добавляются демо-данные метрик (таблицы demo_*), чтобы графики на показе не были пустыми.
 * Приложение и рейтинг демо-данные метрик не видят: это отдельные таблицы. */
'use strict';
const DAY_OF = col => `((${col}) + 32400000) / 86400000`;  // календарный день Якутска (UTC+9), как R.yktDay

module.exports = q => {
  const users = demo => 'SELECT id, created_at, biometrics_at FROM users WHERE is_demo = 0'
    + (demo ? ' UNION ALL SELECT id, created_at, biometrics_at FROM demo_users' : '');
  // Время оплаты — не позже, чем её принял сервер: сдвиг «сегодня» на стенде не уводит оплату в будущее.
  const pays = demo => 'SELECT p.user_id, MIN(p.ts, p.received_at) AS ts, p.amount, p.partner, p.category, p.counted, p.refunded, p.cashback FROM payments p JOIN users u ON u.id = p.user_id AND u.is_demo = 0'
    + (demo ? ' UNION ALL SELECT user_id, ts, amount, partner, category, counted, refunded, cashback FROM demo_payments' : '');
  // Активен в день: открыл приложение или заплатил улыбкой.
  const act = demo => `SELECT user_id, day FROM activity UNION SELECT user_id, ${DAY_OF('ts')} FROM P`
    + (demo ? ' UNION SELECT user_id, day FROM demo_activity' : '');
  const W = (demo, sql) => q(`WITH U AS (${users(demo)}), P AS (${pays(demo)}), A AS (${act(demo)}) ${sql}`);
  let ins = null;
  const inserts = () => ins || (ins = {
    user: q('INSERT INTO demo_users (id, created_at, biometrics_at) VALUES (?, ?, ?)'),
    activity: q('INSERT OR IGNORE INTO demo_activity (user_id, day) VALUES (?, ?)'),
    payment: q('INSERT INTO demo_payments (user_id, ts, amount, partner, category, counted, refunded, cashback) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
  });

  return {
    users: demo => W(demo, 'SELECT id, created_at, biometrics_at FROM U').all(),
    activity: (demo, fromDay) => W(demo, 'SELECT user_id, day FROM A WHERE day >= ?').all(fromDay),
    paymentsByDay: (demo, fromDay) => W(demo, `SELECT ${DAY_OF('ts')} AS day, COUNT(*) AS n, COUNT(DISTINCT user_id) AS payers, SUM(amount) AS amount, SUM(cashback) AS cashback, SUM(counted = 'none') AS rejected
      FROM P WHERE refunded = 0 AND ${DAY_OF('ts')} >= ? GROUP BY day`).all(fromDay),
    paymentsByUser: demo => W(demo, 'SELECT user_id, COUNT(*) AS n, MAX(ts) AS last FROM P WHERE refunded = 0 GROUP BY user_id').all(),
    payersSince: (demo, since) => W(demo, 'SELECT COUNT(DISTINCT user_id) AS n FROM P WHERE refunded = 0 AND ts >= ?').get(since).n,
    totals: demo => W(demo, "SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS amount, COALESCE(SUM(cashback), 0) AS cashback, COALESCE(SUM(counted = 'none'), 0) AS rejected FROM P WHERE refunded = 0").get(),
    partners: (demo, since, limit) => W(demo, `SELECT partner, category, COUNT(*) AS n, SUM(amount) AS amount, COUNT(DISTINCT user_id) AS payers
      FROM P WHERE refunded = 0 AND ts >= ? GROUP BY partner, category ORDER BY n DESC, amount DESC LIMIT ?`).all(since, limit),
    categories: (demo, since) => W(demo, `SELECT category, COUNT(*) AS n, SUM(amount) AS amount FROM P WHERE refunded = 0 AND ts >= ? GROUP BY category ORDER BY n DESC`).all(since),

    demoCount: () => q('SELECT COUNT(*) AS n FROM demo_users').get().n,
    demoClear() { for (const t of ['demo_payments', 'demo_activity', 'demo_users']) q(`DELETE FROM ${t}`).run(); },
    demoUser: (id, createdAt, biometricsAt) => inserts().user.run(id, createdAt, biometricsAt),
    demoActivity: (userId, day) => inserts().activity.run(userId, day),
    demoPayment: (userId, p) => inserts().payment.run(userId, p.ts, p.amount, p.partner, p.category, p.counted, p.refunded, p.cashback)
  };
};

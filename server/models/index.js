/* Model: доступ к данным. Каждый модуль — одна таблица и запросы к ней; SQL есть только в моделях. */
'use strict';
module.exports = db => {
  const q = sql => db.prepare(sql);
  return {
    users: require('./users')(q, db),
    otp: require('./otp')(q),
    sessions: require('./sessions')(q),
    payments: require('./payments')(q, db),
    notifications: require('./notifications')(q),
    pushSubs: require('./push-subscriptions')(q),
    nativeTokens: require('./native-tokens')(q),
    grants: require('./grants')(q),
    meta: require('./meta')(q),
    geo: require('./geo')(q),
    audit: require('./audit')(q),
    activity: require('./activity')(q),
    metrics: require('./metrics')(q),
    transaction(fn) { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } }
  };
};

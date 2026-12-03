/* Метрики продукта — для вкладки «Метрики» в админке и для Grafana (формат Prometheus).
 * Активный пользователь — в этот день открыл приложение (любой запрос с сессией) или заплатил улыбкой.
 * День — календарный день Якутска. Демо-соперники рейтинга не считаются.
 * Демо-данные метрик — отдельная выдуманная аудитория для показа; включаются и стираются из админки, помечены в ответе. */
'use strict';
const R = require('../../dist/rewards.js');
const catalog = require('../../dist/offers.js');
const DAY = 86400000, HOUR = 3600e3, TZ = 9 * HOUR;
const RETENTION_DAYS = [1, 3, 7, 14, 30];
const COHORT_WEEKS = 8;

const DEFINITIONS = {
  dau: 'DAU — сколько разных людей за день открыли приложение или заплатили улыбкой',
  wau: 'WAU — то же за последние 7 дней',
  mau: 'MAU — то же за последние 30 дней',
  stickiness: 'DAU/MAU — средний DAU за 30 дней, делённый на MAU: какую часть месяца человек в среднем с нами. Чем выше, тем чаще возвращаются',
  retention: 'Удержание дня N — какая доля новых пользователей вернулась ровно через N дней после первого входа',
  cohorts: 'Когорты — люди, пришедшие за одну неделю: какая доля была активна в каждую следующую неделю',
  funnel: 'Воронка — сколько людей дошли до каждого шага по порядку: от входа до привычки платить улыбкой',
  payments: 'Оплаты — улыбкой, без возвратов. «Без награды» — оплата прошла, но антифрод не начислил за неё кэшбэк и опыт'
};

const date = d => new Date(d * DAY).toISOString().slice(0, 10);   // день Якутска → «2026-12-03»
const startOf = d => d * DAY - TZ;                                 // день Якутска → время его начала
const ratio = (a, b) => b ? Math.round(a / b * 1000) / 1000 : null;
const weekday = d => new Date(d * DAY).getUTCDay();                // 0 — воскресенье
const monday = d => d - (weekday(d) + 6) % 7;

// Детерминированный генератор: демо-данные одинаковые при каждом заполнении.
function mulberry32(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

module.exports = ({ models, now }) => {
  // Заход в приложение: в базу — раз в день на человека.
  const seen = new Map();
  function touch(userId) {
    const t = now(), d = R.yktDay(t);
    if (seen.get(userId) === d) return;
    if (seen.size > 50000) seen.clear();
    seen.set(userId, d);
    models.activity.mark(userId, d, t);
  }

  function compute({ days = 30, demo } = {}) {
    const demoUsers = models.metrics.demoCount(), withDemo = demo ?? demoUsers > 0;
    const t = now(), today = R.yktDay(t), from = today - days + 1;
    const since = Math.min(from - 29, today - 89);  // MAU в первый день периода, MAU месяц назад и удержание до 30 дней
    const users = models.metrics.users(withDemo);
    const reg = new Map(users.map(u => [u.id, R.yktDay(u.created_at)]));
    const byDay = new Map(), daysOf = new Map();
    for (const { user_id: id, day } of models.metrics.activity(withDemo, since)) {
      if (!reg.has(id) || day > today) continue;
      if (!byDay.has(day)) byDay.set(day, new Set());
      if (!daysOf.has(id)) daysOf.set(id, new Set());
      byDay.get(day).add(id); daysOf.get(id).add(day);
    }
    const dau = d => byDay.get(d)?.size || 0;
    const uniq = (d, span) => { const s = new Set(); for (let k = d - span + 1; k <= d; k++) for (const id of byDay.get(k) || []) s.add(id); return s.size; };
    const newBy = new Map();
    for (const d of reg.values()) newBy.set(d, (newBy.get(d) || 0) + 1);
    const sumNew = (a, b) => { let n = 0; for (let d = a; d <= b; d++) n += newBy.get(d) || 0; return n; };
    const pays = new Map(models.metrics.paymentsByDay(withDemo, since).map(r => [r.day, r]));

    const series = [];
    for (let d = from; d <= today; d++) {
      const p = pays.get(d) || {}, mau = uniq(d, 30);
      series.push({ date: date(d), dau: dau(d), wau: uniq(d, 7), mau, stickiness: ratio(dau(d), mau), newUsers: newBy.get(d) || 0,
        payments: p.n || 0, payers: p.payers || 0, amount: p.amount || 0, cashback: p.cashback || 0, rejected: p.rejected || 0 });
    }
    const period = series.reduce((a, s) => ({ payments: a.payments + s.payments, amount: a.amount + s.amount, cashback: a.cashback + s.cashback, rejected: a.rejected + s.rejected }), { payments: 0, amount: 0, cashback: 0, rejected: 0 });
    const payers = models.metrics.payersSince(withDemo, startOf(from));
    // «Липкость» — по полным дням: сегодняшний день ещё не закончился.
    let dauSum = 0;
    for (let d = today - 30; d < today; d++) dauSum += dau(d);
    const mauFull = uniq(today - 1, 30), todayPays = pays.get(today) || {}, totals = models.metrics.totals(withDemo);

    const summary = {
      users: reg.size, newToday: newBy.get(today) || 0, newWeek: sumNew(today - 6, today),
      dau: dau(today), dauYesterday: dau(today - 1),
      wau: uniq(today, 7), wauPrev: uniq(today - 7, 7),
      mau: uniq(today, 30), mauPrev: uniq(today - 30, 30),
      avgDau: Math.round(dauSum / 30 * 10) / 10, stickiness: ratio(dauSum / 30, mauFull),
      paymentsToday: todayPays.n || 0, amountToday: todayPays.amount || 0, cashbackToday: todayPays.cashback || 0,
      ...period, payers, avgCheck: period.payments ? Math.round(period.amount / period.payments) : 0,
      paymentsPerPayer: ratio(period.payments, payers),
      totals: { payments: totals.n, amount: totals.amount, cashback: totals.cashback, rejected: totals.rejected }
    };

    // Удержание дня N: пришли не раньше 90 дней назад и уже прожили N дней.
    const retention = RETENTION_DAYS.map(n => {
      let eligible = 0, kept = 0;
      for (const [id, r] of reg) if (r <= today - n && r >= today - 89) { eligible++; if (daysOf.get(id)?.has(r + n)) kept++; }
      return { day: n, users: eligible, retained: kept, rate: ratio(kept, eligible) };
    });

    // Недельные когорты: строка — неделя прихода, столбец — номер недели после прихода.
    const thisWeek = monday(today), cohorts = [];
    for (let w = thisWeek - 7 * (COHORT_WEEKS - 1); w <= thisWeek; w += 7) {
      const ids = [...reg].filter(([, r]) => r >= w && r < w + 7).map(([id]) => id), weeks = [];
      for (let a = w; a <= thisWeek; a += 7) {
        const active = ids.filter(id => { const s = daysOf.get(id); if (s) for (let d = a; d < a + 7; d++) if (s.has(d)) return true; return false; }).length;
        weeks.push(ratio(active, ids.length));
      }
      cohorts.push({ week: date(w), users: ids.length, weeks });
    }

    // Воронка по порядку шагов: на каждый шаг считаются только те, кто прошёл предыдущие.
    const paid = new Map(models.metrics.paymentsByUser(withDemo).map(r => [r.user_id, r])), weekAgo = startOf(today - 6);
    const bio = users.filter(u => u.biometrics_at), first = bio.filter(u => paid.has(u.id)), habit = first.filter(u => paid.get(u.id).n >= 3);
    const steps = [
      ['registered', 'Вошли в приложение', users.length],
      ['biometrics', 'Подключили оплату улыбкой', bio.length],
      ['first_payment', 'Первая оплата улыбкой', first.length],
      ['habit', 'Три оплаты и больше', habit.length],
      ['this_week', 'Платят улыбкой и на этой неделе', habit.filter(u => paid.get(u.id).last >= weekAgo).length]
    ];
    const funnel = steps.map(([key, title, n], i) => ({ key, title, users: n, rate: ratio(n, steps[0][2]), fromPrev: i ? ratio(n, steps[i - 1][2]) : null }));

    const cat = c => catalog.categories[c] || c;
    const partners = models.metrics.partners(withDemo, startOf(from), 5).map(r => ({ name: r.partner, category: cat(r.category), payments: r.n, amount: r.amount, payers: r.payers }));
    const categories = models.metrics.categories(withDemo, startOf(from)).map(r => ({ key: r.category, name: cat(r.category), payments: r.n, amount: r.amount, share: ratio(r.n, period.payments) }));

    return {
      generatedAt: t, timezone: 'Asia/Yakutsk', today: date(today),
      period: { days, from: date(from), to: date(today) },
      demo: { on: withDemo && demoUsers > 0, users: demoUsers },
      summary, series, retention, cohorts, funnel, partners, categories, definitions: DEFINITIONS
    };
  }

  // Формат Prometheus — его читает Grafana (источник Prometheus) или любой сборщик метрик.
  function prometheus() {
    const m = compute({ days: 30 }), s = m.summary, out = [];
    const esc = v => String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
    const metric = (name, type, help, rows) => {
      out.push(`# HELP ${name} ${help}`, `# TYPE ${name} ${type}`);
      for (const [labels, v] of rows) out.push(`${name}${labels ? `{${Object.entries(labels).map(([k, x]) => `${k}="${esc(x)}"`).join(',')}}` : ''} ${v ?? 'NaN'}`);
    };
    const one = (name, type, help, v) => metric(name, type, help, [[null, v]]);
    one('smile_dau', 'gauge', 'Уникальные пользователи сегодня (день Якутска)', s.dau);
    one('smile_wau', 'gauge', 'Уникальные пользователи за 7 дней', s.wau);
    one('smile_mau', 'gauge', 'Уникальные пользователи за 30 дней', s.mau);
    one('smile_stickiness_ratio', 'gauge', 'DAU/MAU: средний DAU за 30 полных дней, делённый на MAU', s.stickiness);
    one('smile_users_total', 'gauge', 'Пользователи мини-приложения', s.users);
    one('smile_users_new_today', 'gauge', 'Новые пользователи сегодня', s.newToday);
    one('smile_payments_today', 'gauge', 'Оплаты улыбкой сегодня', s.paymentsToday);
    one('smile_payments_amount_today_rub', 'gauge', 'Сумма оплат улыбкой сегодня, ₽', s.amountToday);
    one('smile_cashback_today_rub', 'gauge', 'Кэшбэк за оплаты сегодня, ₽', s.cashbackToday);
    one('smile_payments_total', 'counter', 'Оплаты улыбкой за всё время, без возвратов', s.totals.payments);
    one('smile_payments_amount_rub_total', 'counter', 'Сумма оплат улыбкой за всё время, ₽', s.totals.amount);
    one('smile_cashback_rub_total', 'counter', 'Кэшбэк за всё время, ₽', s.totals.cashback);
    one('smile_antifraud_rejected_total', 'counter', 'Оплаты, за которые антифрод не начислил награду', s.totals.rejected);
    metric('smile_retention_ratio', 'gauge', 'Удержание дня N: доля новых пользователей, вернувшихся ровно через N дней', m.retention.map(r => [{ day: r.day }, r.rate]));
    metric('smile_funnel_users', 'gauge', 'Воронка: сколько людей дошли до шага', m.funnel.map(f => [{ step: f.key }, f.users]));
    metric('smile_partner_payments_30d', 'gauge', 'Оплаты улыбкой у партнёра за 30 дней (топ-5)', m.partners.map(p => [{ partner: p.name }, p.payments]));
    one('smile_demo_data', 'gauge', '1 — к метрикам добавлены демо-данные', m.demo.on ? 1 : 0);
    return out.join('\n') + '\n';
  }

  // Демо-аудитория для показа: приходят люди за 90 дней (всё больше к сегодняшнему дню), часть уходит сразу,
  // часть заходит иногда, часть платит улыбкой почти каждый день. Числа выдуманные — в ответе метрик стоит demo.on.
  function seedDemo({ users: N = 500 } = {}) {
    const rnd = mulberry32(20261203), t = now(), today = R.yktDay(t), first = today - 89, dayPart = ((t + TZ) % DAY) / DAY;
    const partners = catalog.partners.filter(p => p.id.startsWith('ykt-'));
    const weight = { coffee: 3, groceries: 2, food: 2 }, pool = partners.flatMap(p => Array(weight[p.category] || 1).fill(p));
    const PRICE = { coffee: [180, 450], groceries: [400, 2600], food: [350, 1500], pharmacy: [300, 1800], fuel: [1500, 3500], transport: [40, 60], education: [400, 1500] };
    const at = (d, lo = 0) => Math.round(Math.min(t - 60000, Math.max(lo, startOf(d) + (8 + rnd() * 14) * HOUR)));  // днём, не в будущем
    const out = { users: N, activity: 0, payments: 0 };
    models.transaction(() => {
      models.metrics.demoClear();
      for (let i = 0; i < N; i++) {
        const x = (-1 + Math.sqrt(1 + 8 * rnd())) / 2;  // плотность прихода растёт к сегодняшнему дню
        const r = Math.min(today, first + Math.floor(x * 90)), regTs = at(r);
        const kind = (u => u < 0.35 ? 'churn' : u < 0.75 ? 'casual' : 'loyal')(rnd()), bio = rnd() < 0.85;
        const id = 'demo-m-' + String(i).padStart(4, '0');
        models.metrics.demoUser(id, regTs, bio ? regTs : null);
        for (let d = r; d <= today; d++) {
          const k = d - r, weekend = weekday(d) === 0 || weekday(d) === 6;
          let p = k === 0 ? 1 : kind === 'churn' ? 0.5 * 0.55 ** (k - 1) : kind === 'casual' ? 0.06 + 0.3 * Math.exp(-k / 35) : 0.55;
          if (k) p *= weekend ? (kind === 'loyal' ? 0.8 : 1.25) : 1;
          if (k && d === today) p *= Math.max(0.15, dayPart);  // сегодняшний день ещё идёт
          if (rnd() >= p) continue;
          models.metrics.demoActivity(id, d); out.activity++;
          if (!bio || rnd() >= { churn: 0.45, casual: 0.6, loyal: 0.8 }[kind]) continue;
          for (let n = rnd() < 0.2 ? 2 : 1; n > 0; n--) {
            const pt = pool[Math.floor(rnd() * pool.length)], [lo, hi] = PRICE[pt.category] || [300, 1500];
            const amount = Math.round((lo + rnd() * (hi - lo)) / 10) * 10, counted = rnd() < 0.03 ? 'none' : 'full';
            models.metrics.demoPayment(id, { ts: at(d, k ? 0 : regTs + 120000), amount, partner: pt.name, category: pt.category, counted,
              refunded: rnd() < 0.01 ? 1 : 0, cashback: counted === 'none' ? 0 : Math.round(amount * (3 + Math.floor(rnd() * 5)) / 100) });
            out.payments++;
          }
        }
      }
    });
    return out;
  }

  return { touch, compute, prometheus, seedDemo, clearDemo: () => models.metrics.demoClear(), DEFINITIONS };
};

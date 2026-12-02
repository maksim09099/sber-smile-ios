/* Детерминированная логика Сбер Улыбка: антифрод, «умный бюджет», семейный стрик, пауза.
 * Всё, что влияет на прогресс, считается детерминированными правилами. */
window.smileFeatures = (function features() {
  'use strict';
  const MIN = 60000;

  // Пороги вынесены в один объект, чтобы их было видно в «Режиме эксперта».
  const rules = {
    minAmount: 100,          // ₽: дешевле — только в стрик
    splitWindowMin: 10,      // мин: повторная оплата в той же точке = одна покупка
    dailyCap: 5,             // зачётных оплат в день
    maxSpeedKmh: 120         // быстрее — подозрение на «телепорт»
  };

  const ruleNames = {
    ok: 'Зачтено',
    min_amount: 'Минимальная сумма',
    split_purchase: 'Дробление покупки',
    daily_cap: 'Лимит в день',
    velocity: 'Скорость перемещения',
    refund: 'Возврат покупки',
    family_card: 'Одна карта в семье'
  };

  function distanceKm(a, b) {
    const rad = d => d * Math.PI / 180, R = 6371;
    const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  /* Проверяет новое событие оплаты относительно истории.
   * Возвращает counted: 'full' (всё засчитано), 'streak' (только стрик) или 'none'. */
  function evaluate(event, history) {
    const payments = history.filter(e => e.ts && !e.refunded);
    const sameCardToday = payments.filter(e => e.day === event.day && e.card && e.card === event.card && e.member && e.member !== event.member);
    if (event.member && event.member !== 'me' && sameCardToday.length)
      return { counted: 'none', rule: 'family_card', reason: 'Этой картой сегодня уже платил другой член семьи: в семейный стрик идёт одна оплата на карту в день.' };

    const split = payments.find(e => e.terminalId === event.terminalId && event.ts - e.ts >= 0 && event.ts - e.ts < rules.splitWindowMin * MIN);
    if (split)
      return { counted: 'none', rule: 'split_purchase', reason: `Две оплаты в одной точке за ${rules.splitWindowMin} минут считаются одной покупкой.` };

    const last = payments.filter(e => e.ts <= event.ts && e.lat != null && e.rule !== 'velocity').sort((a, b) => b.ts - a.ts)[0];
    if (last && event.lat != null) {
      const hours = Math.max((event.ts - last.ts) / 3600000, 1 / 60);
      const speed = distanceKm(last, event) / hours;
      if (speed > rules.maxSpeedKmh)
        return { counted: 'none', rule: 'velocity', reason: `Между оплатами ${Math.round(distanceKm(last, event))} км за ${Math.round(hours * 60)} мин. Награда заморожена до проверки.` };
    }

    const countedToday = payments.filter(e => e.day === event.day && e.counted === 'full').length;
    if (countedToday >= rules.dailyCap)
      return { counted: 'none', rule: 'daily_cap', reason: `Сегодня уже ${rules.dailyCap} зачётных оплат. Остальные проходят как обычно, но не двигают прогресс.` };

    if (event.amount < rules.minAmount)
      return { counted: 'streak', rule: 'min_amount', reason: `Покупка меньше ${rules.minAmount} ₽ продлевает стрик, но не идёт в задания и уровень.` };

    return { counted: 'full', rule: 'ok', reason: 'Все правила пройдены.' };
  }

  /* «Умный бюджет»: нематериальная выгода — время и спокойствие, а не только рубли. */
  function budget(events, today) {
    const week = events.filter(e => e.ts && !e.refunded && e.day > today - 7);
    const prev = events.filter(e => e.ts && !e.refunded && e.day <= today - 7 && e.day > today - 14);
    const byCat = {};
    for (const e of week) byCat[e.category] = (byCat[e.category] || 0) + e.amount;
    const sum = list => list.reduce((s, e) => s + e.amount, 0);
    const top = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    return {
      count: week.length,
      total: sum(week),
      prevTotal: sum(prev),
      byCategory: top,
      secondsSaved: week.length * 18,   // ~18 секунд: не доставать телефон и карту на кассе
      phoneFree: week.length
    };
  }

  /* Семейный стрик: день засчитан, если улыбкой платил хотя бы один член семьи. */
  function familyStreak(events, today) {
    const days = new Set(events.filter(e => e.ts && !e.refunded && e.counted !== 'none').map(e => e.day));
    let run = 0;
    for (let d = days.has(today) ? today : today - 1; days.has(d); d--) run++;
    return run;
  }

  function daysSinceSmile(events, today) {
    const mine = events.filter(e => e.ts && !e.refunded && (e.member || 'me') === 'me');
    if (!mine.length) return null;
    return today - Math.max(...mine.map(e => e.day));
  }

  return { rules, ruleNames, evaluate, budget, familyStreak, daysSinceSmile, distanceKm };
})();

/* ИИ-помощник Ули: клиент к ИИ-прокси (/api/uli) с шаблонным фолбэком.
 * В прокси уходит только обезличенный контекст: без имени, карты и координат. */
window.uliAI = (function uliAI() {
  'use strict';
  const catalog = window.smileCatalog;
  const TIMEOUT_MS = 4000;
  const endpoint = () => window.ULI_API_URL || (location.protocol.startsWith('http') ? '/api/uli' : null);

  const templates = {
    weekly: c => c.count
      ? `За неделю ты ${c.count} раз платил улыбкой и сэкономил около ${Math.max(1, Math.round(c.secondsSaved / 60))} мин у касс. Больше всего — ${c.topLabel || 'покупки рядом с домом'}.`
      : 'На этой неделе оплат улыбкой ещё не было. Начни с привычной покупки — я подскажу, где есть терминал.',
    pause: c => `Давно не виделись! ${c.topLabel ? `В категории «${c.topLabel}»` : 'Рядом с тобой'} можно платить улыбкой — без карты и телефона.`,
    question: () => 'Биометрия хранится в защищённой системе банка, а не в телефоне. Терминал сравнивает лицо с образцом; если совпадение ниже порога, он попросит ПИН-код.',
    payment: c => c.counted === 'full' ? 'Улыбка засчитана! Ещё шаг к новому уровню.' : c.counted === 'streak' ? 'Стрик продлён. Для заданий нужна покупка от 100 ₽.' : 'Оплата прошла, но в прогресс не попала. Причина — в истории.'
  };

  function fallbackOffer(context) {
    if (context.trigger !== 'pause' && context.trigger !== 'weekly') return null;
    const cat = context.topCategories?.[0];
    return catalog.offers.find(o => o.category === cat) || catalog.offers.find(o => o.id === 'charity_round');
  }

  function fallback(context) {
    const offer = fallbackOffer(context);
    return { message: (templates[context.trigger] || templates.weekly)(context), offer, emotion: context.trigger === 'pause' ? 'wave' : 'happy', source: 'template' };
  }

  async function ask(context) {
    const url = endpoint();
    if (!url || !navigator.onLine) return fallback(context);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(anonymize(context)),
        signal: controller.signal
      });
      if (!response.ok) return fallback(context);
      const data = await response.json();
      if (typeof data.message !== 'string' || !data.message.trim()) return fallback(context);
      const offer = data.offer_id ? catalog.offers.find(o => o.id === data.offer_id) || null : null;
      return { message: data.message.slice(0, 280), offer, emotion: data.emotion || 'happy', source: 'llm' };
    } catch {
      return fallback(context);
    } finally {
      clearTimeout(timer);
    }
  }

  // Явный список полей: в прокси не попадёт ничего лишнего, даже если контекст расширят.
  function anonymize(c) {
    return {
      trigger: c.trigger,
      question: c.trigger === 'question' ? String(c.question || '').slice(0, 300) : undefined,
      ageGroup: c.ageGroup,
      simpleMode: !!c.simpleMode,
      level: c.level,
      streak: c.streak,
      familyStreak: c.familyStreak,
      daysSinceSmile: c.daysSinceSmile,
      weekCount: c.count,
      minutesSaved: Math.round((c.secondsSaved || 0) / 60),
      topCategories: (c.topCategories || []).slice(0, 3)
    };
  }

  return { ask, fallback, templates };
})();

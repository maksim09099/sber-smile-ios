/* Выгода от оплаты улыбкой: опыт, уровни, серия, бейджи, кэшбэк и «сколько осталось до награды».
 * Один файл для приложения (window.smileRewards) и сервера (require): считают одинаково.
 * Всё выводится из оплат, прошедших антифрод, и начислений банка — придумать награду на клиенте нельзя. */
(function (root) {
  'use strict';
  const plural = (n, one, few, many) => n % 10 === 1 && n % 100 !== 11 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many;
  const dayWord = n => plural(n, 'день', 'дня', 'дней');
  const weekStart = d => d - ((d + 3) % 7);  // день 0 (1.01.1970) — четверг; неделя с понедельника
  const yktDay = ts => Math.floor((ts + 9 * 3600e3) / 864e5);  // календарный день Якутска (UTC+9)

  /* ---------- Что даёт прогресс ---------- */
  // Серия: дни подряд → опыт, прибавка к кэшбэку, заморозка.
  const STREAK = [
    { days: 3, badge: 'Искра', art: 'sparkle', xp: 100, bonus: 0.5, freeze: 0 },
    { days: 7, badge: 'Молния', art: 'bolt', xp: 250, bonus: 1, freeze: 1 },
    { days: 14, badge: 'Северное сияние', art: 'party', xp: 500, bonus: 1.5, freeze: 1 },
    { days: 30, badge: 'Полярная ночь', art: 'podium', xp: 1000, bonus: 2, freeze: 1 }
  ];
  // Уровень: опыт → привилегии.
  const LEVELS = [
    { name: 'Льдинка', at: 0, gives: 'быстрая поддержка' },
    { name: 'Снежинка', at: 300, gives: 'кэшбэк на обучение' },
    { name: 'Иней', at: 800, gives: 'рассрочка 0%' },
    { name: 'Айсберг', at: 1500, gives: 'статус «Надёжный гражданин»' },
    { name: 'Алмаз', at: 2500, gives: '+1% к любому кэшбэку' }
  ];
  // Задания по категориям: раз в день, поэтому дробить покупки бессмысленно.
  const TASKS = {
    coffee: { title: 'Кофе улыбкой', xp: 80, icon: 'coffee', tone: 'orange' },
    transport: { title: 'Поездка улыбкой', xp: 50, icon: 'bus', tone: 'blue' },
    groceries: { title: 'Продукты улыбкой', xp: 60, icon: 'bag', tone: 'green' },
    pharmacy: { title: 'Аптека улыбкой', xp: 60, icon: 'health', tone: 'pink' },
    food: { title: 'Обед улыбкой', xp: 60, icon: 'food', tone: 'orange' },
    fuel: { title: 'АЗС улыбкой', xp: 60, icon: 'gas', tone: 'blue' },
    utilities: { title: 'ЖКХ и налоги улыбкой', xp: 70, icon: 'bank', tone: 'green' }
  };
  const WEEKLY = { title: '3 оплаты за неделю', xp: 120, need: 3, icon: 'calendar', tone: 'violet' };
  const DAILY = ['coffee', 'weekly', 'transport'];
  const WEEK_PRIZES = [{ xp: 300, rate: 10, freeze: 0 }, { xp: 200, freeze: 1 }, { xp: 100, freeze: 1 }];  // топ-3 рейтинга города за неделю
  const CITY_PRIZE = 50;  // XP каждому участнику города-победителя
  const BOOST_DAYS = 7;   // сколько действует приз «кэшбэк на неделю»

  /* ---------- Прогресс из событий ---------- */
  const mine = e => !e.refunded && (e.member || 'me') === 'me';
  const counted = e => e.counted || 'full';
  const full = s => s.events.filter(e => mine(e) && counted(e) === 'full');
  const inStreak = s => s.events.filter(e => mine(e) && counted(e) !== 'none');
  const grants = (s, kind) => (s.grants || []).filter(g => g.kind === kind);
  // Заморозка может стоять на завтра: в серию она идёт, только когда этот день наступит.
  const markedDays = (s, today) => new Set([...inStreak(s).map(e => e.day), ...(s.frozenDays || [])].filter(d => d <= today));
  function runs(days, today) {
    let run = 0, best = 0, prev = -Infinity;
    for (const d of [...days].sort((a, b) => a - b)) { run = d === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
    return { now: prev >= today - 1 ? run : 0, best };
  }
  const streak = (s, today) => runs(markedDays(s, today), today).now;
  const bestStreak = (s, today) => runs(markedDays(s, today), today).best;
  const freezesLeft = (s, today) => Math.max(0, 1 + STREAK.filter(b => b.freeze && bestStreak(s, today) >= b.days).length +
    grants(s, 'freeze').reduce((n, g) => n + g.amount, 0) - (s.frozenDays || []).length);

  // Лента наград: за что и сколько опыта. duoDone — задание с другом (считает приложение).
  function ledger(s, today, { duoDone = false } = {}) {
    const out = [];
    const evs = inStreak(s).slice().sort((a, b) => a.day - b.day || (a.ts || 0) - (b.ts || 0));
    const list = evs.filter(e => counted(e) === 'full');
    if (list.length) out.push({ key: 'first', day: list[0].day, title: 'Первая оплата улыбкой', sub: 'Бейдж «Первооткрыватель»', xp: 100, icon: 'star', tone: 'violet' });
    const seen = new Set();
    const task = (key, day) => {
      if (!TASKS[key] || seen.has(day + key)) return;
      seen.add(day + key);
      out.push({ key, day, title: TASKS[key].title, sub: 'Задание дня', xp: TASKS[key].xp, icon: TASKS[key].icon, tone: TASKS[key].tone });
    };
    // Поездка дешевле 100 ₽ идёт только в серию, но задание «Поездка» засчитываем.
    for (const e of evs) if (counted(e) === 'full' || e.category === 'transport') task(e.category, e.day);
    for (const g of grants(s, 'task')) if (g.key !== 'weekly') task(g.key, g.day);
    const weeks = new Map();
    for (const e of list) weeks.set(weekStart(e.day), [...(weeks.get(weekStart(e.day)) || []), e.day]);
    for (const g of grants(s, 'task')) if (g.key === 'weekly') weeks.set(weekStart(g.day), [g.day, g.day, g.day]);
    for (const ds of weeks.values()) if (ds.length >= WEEKLY.need) out.push({ key: 'weekly', day: ds[WEEKLY.need - 1], title: WEEKLY.title, sub: 'Задание недели', xp: WEEKLY.xp, icon: WEEKLY.icon, tone: WEEKLY.tone });
    let run = 0, prev = -Infinity;
    const got = new Set();
    for (const d of [...markedDays(s, today)].sort((a, b) => a - b)) {
      run = d === prev + 1 ? run + 1 : 1; prev = d;
      for (const b of STREAK) if (run === b.days && !got.has(b.days)) { got.add(b.days); out.push({ key: 'streak-' + b.days, day: d, title: `Серия ${b.days} ${dayWord(b.days)}`, sub: `Бейдж «${b.badge}»`, xp: b.xp, icon: 'flash', tone: 'violet', art: b.art }); }
    }
    for (const d of s.bonusDays || []) out.push({ key: 'bonus', day: d, title: 'Бонус дня', sub: 'За вход', xp: 10, icon: 'gift', tone: 'green' });
    if (duoDone) out.push({ key: 'duo', day: s.duo.start, title: 'Вместе теплее', sub: 'Задание с другом', xp: 100, icon: 'people', tone: 'pink' });
    if (s.gamesWon) out.push({ key: 'game', day: s.gameDay ?? today, title: 'Северные пары', sub: 'Мини-игра', xp: 50, icon: 'game', tone: 'blue' });
    // Мини-игры раздела «Игры»: +50 XP за первую победу дня в каждой игре.
    const MINI = { pairs: 'Пары карточек', wordle: 'Слово дня', blocks: 'Льдинки', cross: 'Кроссворд', tower: 'Построй башню' };
    for (const w of s.miniWins || []) if (MINI[w.g]) out.push({ key: 'mini-' + w.g, day: w.day, title: MINI[w.g], sub: 'Мини-игра', xp: 50, icon: 'game', tone: 'blue' });
    if (s.earnedGoal) out.push({ key: 'goal', day: s.goal?.start ?? today, title: 'Цель недели', sub: 'Личная цель', xp: 150, icon: 'target', tone: 'green' });
    for (const g of grants(s, 'xp')) out.push({ key: 'grant-' + g.id, day: g.day, title: g.title, sub: g.source === 'prize' ? 'Приз рейтинга' : 'Начисление', xp: g.amount, icon: g.source === 'prize' ? 'trophy' : 'gift', tone: 'violet' });
    return out.sort((a, b) => b.day - a.day);
  }
  const xp = (s, today, o) => Math.max(0, ledger(s, today, o).reduce((n, e) => n + e.xp, 0));
  const levelIndex = points => LEVELS.reduce((i, l, k) => points >= l.at ? k : i, 0);
  const weekCount = (s, today) => full(s).filter(e => weekStart(e.day) === weekStart(today)).length;
  function taskDone(s, today, key) {
    const L = ledger(s, today);
    return key === 'weekly' ? L.some(e => e.key === 'weekly' && weekStart(e.day) === weekStart(today)) : L.some(e => e.key === key && e.day === today);
  }
  // Пропущено вчера: что не сделал и сколько опыта не получил (если вчера уже пользовался).
  function missed(s, today) {
    const first = Math.min(...inStreak(s).map(e => e.day), Infinity);
    if (first >= today) return [];
    const L = ledger(s, today);
    return ['coffee', 'transport'].filter(k => !L.some(e => e.key === k && e.day === today - 1)).map(k => ({ key: k, title: TASKS[k].title, xp: TASKS[k].xp }));
  }
  // Серия прервалась: сколько дней было и сгорело.
  function lostStreak(s, today) {
    const days = markedDays(s, today);
    if (!days.size || days.has(today) || days.has(today - 1)) return 0;
    const last = Math.max(...days);
    let n = 0; for (let d = last; days.has(d); d--) n++;
    return last >= today - 4 && n >= 2 ? n : 0;
  }

  /* ---------- Бейджи: каждый что-то даёт ---------- */
  const places = s => new Set(full(s).map(e => e.placeKey || String(e.partner || '').toLocaleLowerCase('ru-RU')).filter((k, i, a) => k && a.indexOf(k) === i)).size;
  const hasCoffee = s => full(s).some(e => e.category === 'coffee');
  function badges(s, today) {
    const best = bestStreak(s, today), pl = places(s), n = full(s).length;
    const streakBadge = days => { const b = STREAK.find(x => x.days === days); return { id: 'streak-' + days, title: b.badge, art: b.art, target: days, value: Math.min(best, days), how: `Платите улыбкой ${days} ${dayWord(days)} подряд`, gives: `+${b.xp} XP · +${fmtRate(b.bonus)}% к кэшбэку${b.freeze ? ' · заморозка' : ''}` }; };
    return [
      { id: 'first', title: 'Первооткрыватель', art: 'pioneer', target: 1, value: Math.min(n, 1), how: 'Заплатите улыбкой первый раз', gives: '+100 XP' },
      streakBadge(3),
      { id: 'coffee', title: 'Кофеман', art: 'coffee', target: 1, value: hasCoffee(s) ? 1 : 0, how: 'Оплатите улыбкой в кофейне', gives: '+1% кэшбэка в кофейнях' },
      streakBadge(7),
      { id: 'city', title: 'Город улыбается', art: 'podium', target: 5, value: Math.min(pl, 5), how: 'Оплатите улыбкой в 5 разных местах', gives: '+1% в терминалах улыбки' },
      streakBadge(14)
    ].map(b => ({ ...b, won: b.value >= b.target }));
  }

  /* ---------- Кэшбэк ---------- */
  const fmtRate = r => String(Math.round(r * 10) / 10).replace('.', ',');
  const SPONSORS = ['Кинотеатр «Северное сияние»', 'Книжный «Полярная звезда»', 'Фитнес-клуб «Айсберг»', 'Пекарня «Хлеб Севера»'];
  const monthKey = day => new Date(day * 864e5).toISOString().slice(0, 7);
  const sponsor = day => SPONSORS[Number(monthKey(day).slice(5)) % SPONSORS.length];
  const cashbackOptions = day => [['coffee', 'Кофейни', 5, 'coffee'], ['groceries', 'Продукты', 3, 'bag'], ['pharmacy', 'Аптеки', 5, 'health'], ['food', 'Кафе и столовые', 5, 'food'],
    ['transport', 'Транспорт', 3, 'bus'], ['fuel', 'АЗС', 3, 'gas'], ['education', 'Книги и курсы', 7, 'book'], ['sponsor', sponsor(day), 10, 'gift']];
  const chosen = (s, day) => s.cashback?.month === monthKey(day) ? s.cashback.cats : ['coffee', 'groceries', 'pharmacy', 'sponsor'];
  const MAX_RATE = 10, CARD_RATE = 1;
  const streakBonus = days => STREAK.reduce((b, x) => days >= x.days ? x.bonus : b, 0);
  // Из чего складывается кэшбэк улыбкой в этой категории: части видны пользователю.
  function rateParts(s, today, category, { smile = false, smileBonus = 2 } = {}, o) {
    if (category === 'utilities') return [];
    const boost = grants(s, 'boost').find(g => g.day <= today && today < g.day + BOOST_DAYS);
    if (boost) return [['Приз недели', Math.min(MAX_RATE, boost.amount)]];  // приз заменяет обычный расчёт
    const opt = cashbackOptions(today).find(x => x[0] === category), st = streak(s, today), parts = [];
    parts.push(opt && chosen(s, today).includes(category) ? ['Категория месяца', opt[2]] : ['Базовый', CARD_RATE]);
    if (smile) parts.push(['Терминал улыбки', smileBonus]);
    if (streakBonus(st)) parts.push([`Серия ${st} ${dayWord(st)}`, streakBonus(st)]);
    if (category === 'coffee' && hasCoffee(s)) parts.push(['Бейдж «Кофеман»', 1]);
    if (smile && places(s) >= 5) parts.push(['Бейдж «Город улыбается»', 1]);
    if (levelIndex(xp(s, today, o)) >= 4) parts.push(['Уровень «Алмаз»', 1]);
    return parts;
  }
  const rate = (...a) => Math.min(MAX_RATE, rateParts(...a).reduce((n, p) => n + p[1], 0));
  const monthEvents = (s, today) => s.events.filter(e => e.ts && !e.refunded && (e.member || 'me') === 'me' && e.day > today - 30);
  const cashbackTotal = (s, today) => monthEvents(s, today).reduce((n, e) => n + (e.cashback || 0), 0) +
    grants(s, 'cashback').filter(g => g.day > today - 30).reduce((n, g) => n + g.amount, 0);
  // Сравнение с картой — по тем же покупкам, за которые начислен кэшбэк улыбкой.
  const cardTotal = (s, today) => monthEvents(s, today).filter(e => e.cashbackRate > 0).reduce((n, e) => n + Math.round(e.amount * CARD_RATE / 100), 0);

  /* ---------- Следующая награда: что ближе всего ---------- */
  function next(s, today, o) {
    const out = [], st = streak(s, today), best = bestStreak(s, today), points = xp(s, today, o), i = levelIndex(points), lv = LEVELS[i + 1];
    const b = STREAK.find(x => x.days > best);
    if (b) out.push({ id: 'streak', title: `«${b.badge}»`, left: b.days - st, leftText: `Ещё ${b.days - st} ${dayWord(b.days - st)} подряд`, pct: Math.round(st * 100 / b.days), gives: `+${b.xp} XP · +${fmtRate(b.bonus)}% к кэшбэку${b.freeze ? ' · заморозка' : ''}`, art: b.art, href: 'streak' });
    if (lv) out.push({ id: 'level', title: `Уровень «${lv.name}»`, left: lv.at - points, leftText: `Ещё ${lv.at - points} XP`, pct: Math.round((points - LEVELS[i].at) * 100 / (lv.at - LEVELS[i].at)), gives: lv.gives, art: 'pioneer', action: 'level' });
    const w = weekCount(s, today);
    if (!taskDone(s, today, 'weekly')) out.push({ id: 'weekly', title: WEEKLY.title, left: WEEKLY.need - w, leftText: `Ещё ${WEEKLY.need - w} ${plural(WEEKLY.need - w, 'оплата', 'оплаты', 'оплат')}`, pct: Math.round(Math.min(w, WEEKLY.need) * 100 / WEEKLY.need), gives: `+${WEEKLY.xp} XP`, art: 'sparkle', href: 'quests' });
    return out.sort((a, b2) => b2.pct - a.pct);
  }

  const api = { STREAK, LEVELS, TASKS, WEEKLY, DAILY, WEEK_PRIZES, CITY_PRIZE, BOOST_DAYS, MAX_RATE, CARD_RATE, plural, dayWord, weekStart, yktDay, mine, full, markedDays, runs, streak, bestStreak, freezesLeft, ledger, xp, levelIndex,
    weekCount, taskDone, missed, lostStreak, badges, fmtRate, sponsor, monthKey, cashbackOptions, chosen, streakBonus, rateParts, rate, cashbackTotal, cardTotal, next };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.smileRewards = api;
})(typeof self !== 'undefined' ? self : this);

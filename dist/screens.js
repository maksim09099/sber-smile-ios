/* Сбер Улыбка — экраны мини-приложения по макетам Figma «POLAR X трек 1 (сбер)», iOS 01–06:
 * Вход, Вход по номеру, Главная, Награды, Успех оплаты, Профиль. Шрифт Onest, цвета из стилей
 * макета (Brand color/*). Геймификация — опыт (XP) за задания, серии и бейджи. Всё считается
 * из событий оплаты, прошедших антифрод (features.js), поэтому накрутить прогресс нельзя. */
window.makeSmileScreens = function makeSmileScreens({getState, today, goalDays, goalDone, duoDone, btn, escapeHTML, features, catalog}) {
  const state = getState;
  const fmt = n => new Intl.NumberFormat('ru-RU').format(n);
  const plural = (n, one, few, many) => n % 10 === 1 && n % 100 !== 11 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many;
  const dayWord = n => plural(n, 'день', 'дня', 'дней');

  /* ---------- Иконки в духе набора из макета (линейные, 1.5 px) ---------- */
  const ICONS = {
    plus: 'M12 5v14M5 12h14',
    'arrow-right': 'M5 12h14m-6-6 6 6-6 6',
    'arrow-left': 'M19 12H5m6-6-6 6 6 6',
    dots: 'M12 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7.5 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16.5 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    coffee: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3v3m3-3v3m3-3v3',
    monitor: 'M4 4.5h16v11H4zM8.5 20h7M12 15.5V20',
    bus: 'M6 3.5h12a2 2 0 0 1 2 2V17H4V5.5a2 2 0 0 1 2-2zM4 11h16M7.5 17v3m9-3v3M8 14h.01M16 14h.01',
    flash: 'M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6z',
    gas: 'M4.5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M3 21h12M7 8h4M13.5 9H16a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3',
    pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    filter: 'M5 4h14a1 1 0 0 1 .8 1.6L14 12.5V19l-4-2v-4.5L4.2 5.6A1 1 0 0 1 5 4z',
    home: ['M3.5 10.2 12 3.5l8.5 6.7V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19z', 'M9.5 20.5v-5h5v5'],
    tasks: 'M19.5 12a7.5 7.5 0 0 1-13.4 4.6M4.5 12a7.5 7.5 0 0 1 13.4-4.6M18.3 3.5v4.2h-4.2M5.7 20.5v-4.2h4.2',
    card: ['M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z', 'M3 9.5h18M7 15.5h4'],
    badge: ['M12 2.5l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 21.5l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z', 'M9 15l6-6M9.5 9.5h.01M14.5 14.5h.01'],
    more: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M8 12h.01M12 12h.01M16 12h.01'],
    call: 'M20.5 16.6v2.9a1.5 1.5 0 0 1-1.6 1.5A17 17 0 0 1 3 5.1 1.5 1.5 0 0 1 4.5 3.5h2.9a1.5 1.5 0 0 1 1.5 1.3c.1.9.4 1.8.7 2.7a1.5 1.5 0 0 1-.3 1.6l-1.3 1.2a13.5 13.5 0 0 0 5.6 5.6l1.2-1.3a1.5 1.5 0 0 1 1.6-.3c.9.3 1.8.6 2.7.7a1.5 1.5 0 0 1 1.4 1.5z',
    mail: 'M3.5 6.5A1.5 1.5 0 0 1 5 5h14a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5zM4 6.5l8 5.5 8-5.5',
    level: 'M4.5 4.5h15v15h-15zM8.5 16v-3m3.5 3V8m3.5 8v-5',
    bell: 'M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
    question: 'M4 5.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-5l-4 4v-4H6a2 2 0 0 1-2-2zM9.8 8.3a2.2 2.2 0 1 1 3.2 2c-.6.3-1 .8-1 1.5M12 13.8h.01',
    settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2.8l1.6 2.1 2.6-.6.7 2.6 2.5 1.2-1 2.5 1 2.5-2.5 1.2-.7 2.6-2.6-.6L12 21.2l-1.6-2.1-2.6.6-.7-2.6-2.5-1.2 1-2.5-1-2.5 2.5-1.2.7-2.6 2.6.6z',
    logout: 'M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M14.5 16l4-4-4-4M18.5 12H9',
    'chev-right': 'm9.5 6 6 6-6 6',
    'chev-down': 'm6 9.5 6 6 6-6',
    backspace: 'M21 5.5H8.5L2.5 12l6 6.5H21zM17 9.5l-5 5m0-5 5 5',
    face: 'M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M9 10h.01M15 10h.01M8.5 14q3.5 3 7 0',
    gift: 'M4.5 11h15v9h-15zM3.5 7.5h17V11h-17zM12 7.5V20M12 7.5S10.5 3.5 8 4.3s.5 3.2 4 3.2c3.5 0 6.5-2 4-3.2S12 7.5 12 7.5',
    people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a5.5 5.5 0 0 1 3.5 6',
    chart: 'M4 20V10m5.5 10V4m5.5 16v-7m5 7H3',
    shield: 'M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6zM9 12l2 2 4-4',
    bank: 'M3 9.5 12 4l9 5.5M5.5 10v8m4.5-8v8m4-8v8m4.5-8v8M3 20.5h18',
    percent: 'M18.5 5.5l-13 13M7.5 9.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    headset: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14a2 2 0 0 1 2-2h1v6H6a2 2 0 0 1-2-2zM20 14a2 2 0 0 0-2-2h-1v6h1a2 2 0 0 0 2-2zM17 18c0 2-2 3-5 3',
    book: 'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13',
    doc: 'M6.5 3h7.5l4.5 4.5V21h-12zM14 3v4.5h4.5M9.5 13h5M9.5 17h3.5',
    piggy: 'M5 11.5a7 6 0 0 1 12.8-2.2h1.7v4h-1.4a7 6 0 0 1-3.1 3.4V19h-3v-1.5h-2V19H7v-2.6A6 6 0 0 1 5 11.5zM9.5 6.5 11.5 4M15 11h.01',
    calendar: 'M4 5.5h16V20H4zM4 10h16M8 3v4m8-4v4M8 14h3',
    star: 'm12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5l-5.4 3 1.2-6-4.5-4.2 6.1-.7z',
    lock: 'M6 10.5h12V20H6zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5',
    game: 'M6.5 7h11a4 4 0 0 1 4 4v1a5 5 0 0 1-9 3h-1a5 5 0 0 1-9-3v-1a4 4 0 0 1 4-4zM8 10v4M6 12h4M15.5 11h.01M17.5 13h.01',
    trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20.5h7M10 17h4v3.5h-4z',
    heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z',
    bag: 'M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8',
    health: 'M4 8h16v12H4zM9 8V5h6v3M12 11v6M9 14h6',
    food: 'M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2.5 1.5-4 4-4 8h4',
    map: 'M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z',
    camera: 'M3.5 8.5A2 2 0 0 1 5.5 6.5h2.5L9.5 4h5l1.5 2.5h2.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
    check: 'm5 12.5 4.5 4.5L19 7.5',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'
  };
  function ic(name, cls = '') {
    const d = ICONS[name] || ICONS.star, [outer, inner] = Array.isArray(d) ? d : [d, ''];
    return `<svg class="fx-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path class="o" d="${outer}"/>${inner ? `<path class="i" d="${inner}"/>` : ''}</svg>`;
  }
  // Звезда-«снежинка» из макета «Успех оплаты»: четыре бруска с общим контуром.
  function asterisk(tone = '#BEFF6C', cls = '') {
    const bars = [0, 45, 90, 135].map(a => `<rect x="66.7" y="16" width="26.7" height="128" transform="rotate(${a} 80 80)"/>`).join('');
    return `<svg class="fx-asterisk ${cls}" viewBox="0 0 160 160" aria-hidden="true"><g fill="none" stroke="#000" stroke-width="2.4">${bars}</g><g fill="${tone}">${bars}</g></svg>`;
  }
  // Стикер-улыбка остаётся для кнопки на главной банка (под QR и «щитом»).
  const sticker = (tone = 'lime', label = '') => `<span class="sticker ${tone}" aria-hidden="true"><i class="sticker-cut"></i>${label ? `<b>${label}</b>` : '<svg class="sticker-face" viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="32" cy="46" rx="5.5" ry="8.6"/><ellipse cx="69" cy="46" rx="5.5" ry="8.6"/><path d="M41 58 Q50 66 60 57" fill="none" stroke-width="4.7" stroke-linecap="round"/></svg>'}</span>`;

  /* ---------- Компоненты макета ---------- */
  function row({tone = 'blue', icon = 'star', title, sub = '', val = '', action = '', id = '', href = '', chevron = false, cls = ''}) {
    const inner = `<i class="fx-ava ${tone}">${ic(icon)}</i><span class="fx-row-main"><strong>${title}</strong>${sub ? `<small>${sub}</small>` : ''}</span>${val ? `<span class="fx-row-val">${val}</span>` : ''}${chevron ? ic('chev-right', 'fx-chev') : ''}`;
    if (href) return `<a class="fx-row ${cls}" href="#${href}">${inner}</a>`;
    if (action) return `<button class="fx-row ${cls}" data-action="${action}"${id ? ` data-id="${id}"` : ''}>${inner}</button>`;
    return `<div class="fx-row ${cls}">${inner}</div>`;
  }
  const sheet = (title, inner, filterAction = '') => `<div class="fx-sheet">${title ? `<div class="fx-sheet-head"><h2>${title}</h2>${filterAction ? `<button class="fx-icon-btn" data-action="${filterAction}" aria-label="Фильтр">${ic('filter')}</button>` : ''}</div>` : ''}${inner}</div>`;
  const dayLabel = text => `<h3 class="fx-day">${text}</h3>`;
  const fab = (label, icon, action, href) => href ? `<a class="fx-fab" href="#${href}"><i>${ic(icon)}</i>${label}</a>` : `<button class="fx-fab" data-action="${action}"><i>${ic(icon)}</i>${label}</button>`;
  const chip = (value, label, tone) => `<span class="fx-chip"><b class="${tone}">${value}</b>${label}</span>`;
  const big = (value, unit) => `<div class="fx-big"><strong>${value}</strong><span>${unit}</span></div>`;

  /* ---------- Прогресс: события → опыт, серия, уровень ---------- */
  const mine = e => !e.refunded && (e.member || 'me') === 'me';
  const fullEvents = () => state().events.filter(e => mine(e) && (e.counted || 'full') === 'full');
  const streakEvents = () => state().events.filter(e => mine(e) && (e.counted || 'full') !== 'none');
  // Заморозка может стоять на завтра: в серию она идёт, только когда этот день наступит.
  const markedDays = () => new Set([...streakEvents().map(e => e.day), ...(state().frozenDays || [])].filter(d => d <= today()));
  const weekStart = d => d - ((d + 3) % 7);  // день 0 (1.01.1970) — четверг; неделя с понедельника
  function streak(best = false) {
    const values = [...markedDays()].sort((a, b) => a - b);
    let run = 0, record = 0, prev = -Infinity;
    for (const d of values) { run = d === prev + 1 ? run + 1 : 1; record = Math.max(record, run); prev = d; }
    return best ? record : prev >= today() - 1 ? run : 0;
  }
  // Бейджи серии: «Молния» за 7 дней — как в макете «Успех оплаты».
  const BADGES = [[3, 'Искра', 100, 'greeny'], [7, 'Молния', 250, 'orange'], [14, 'Северное сияние', 500, 'violet'], [30, 'Полярная ночь', 1000, 'blue']];
  // Задания по категориям: засчитываются один раз в день, поэтому дробить покупки бессмысленно.
  const TASKS = {
    coffee: {title: 'Улыбнись в кофейне', sub: 'Партнёр · кофейня', xp: 80, tone: 'blue', icon: 'coffee'},
    transport: {title: 'Оплата в метро', sub: 'Транспорт', xp: 50, tone: 'violet', icon: 'bus'},
    groceries: {title: 'Продукты улыбкой', sub: 'Партнёр · продукты', xp: 60, tone: 'magenta', icon: 'bag'},
    pharmacy: {title: 'Аптека улыбкой', sub: 'Партнёр · аптека', xp: 60, tone: 'orange', icon: 'health'},
    food: {title: 'Обед улыбкой', sub: 'Партнёр · столовая', xp: 60, tone: 'warning', icon: 'food'},
    fuel: {title: 'Оплата на АЗС', sub: 'Партнёр · АЗС', xp: 60, tone: 'magenta', icon: 'gas'},
    utilities: {title: 'Госплатёж улыбкой', sub: 'Госбонус · ЖКХ и налоги', xp: 70, tone: 'green', icon: 'bank'}
  };
  function ledger() {
    const s = state(), out = [];
    const evs = s.events.filter(e => mine(e) && (e.counted || 'full') !== 'none').sort((a, b) => a.day - b.day || (a.ts || 0) - (b.ts || 0));
    const full = evs.filter(e => (e.counted || 'full') === 'full');
    if (full.length) out.push({key: 'first', day: full[0].day, title: 'Первая оплата в городе', sub: 'Якутск', xp: 100, tone: 'violet', icon: 'pin'});
    const seen = new Set();
    for (const e of evs) {
      const task = TASKS[e.category];
      // Метро дешевле 100 ₽: оплата идёт в серию, а задание дня всё равно засчитываем — один раз.
      if (!task || ((e.counted || 'full') !== 'full' && e.category !== 'transport') || seen.has(e.day + e.category)) continue;
      seen.add(e.day + e.category);
      out.push({key: e.category, day: e.day, ...task});
    }
    const weeks = new Map();
    for (const e of full) weeks.set(weekStart(e.day), [...(weeks.get(weekStart(e.day)) || []), e]);
    for (const list of weeks.values()) if (list.length >= 3) out.push({key: 'weekly', day: list[2].day, title: '3 оплаты за неделю', sub: 'Прогресс 3 из 3', xp: 120, tone: 'warning', icon: 'monitor'});
    let run = 0, prev = -Infinity;
    const got = new Set();
    for (const d of [...markedDays()].sort((a, b) => a - b)) {
      run = d === prev + 1 ? run + 1 : 1; prev = d;
      for (const [n, name, xp] of BADGES) if (run === n && !got.has(n)) { got.add(n); out.push({key: 'streak-' + n, day: d, title: `Серия ${n} ${dayWord(n)}`, sub: `Бейдж «${name}»`, xp, tone: 'orange', icon: 'flash'}); }
    }
    for (const d of s.bonusDays || []) out.push({key: 'bonus', day: d, title: 'Бонус дня', sub: 'Энергия за ежедневный вход', xp: 10, tone: 'greeny', icon: 'flash'});
    if (duoDone()) out.push({key: 'duo', day: s.duo.start, title: 'Вместе теплее', sub: 'Задание с другом', xp: 100, tone: 'magenta', icon: 'people'});
    if (s.gamesWon) out.push({key: 'game', day: s.gameDay ?? today(), title: 'Северные пары', sub: 'Мини-игра', xp: 50, tone: 'blue', icon: 'game'});
    if (s.earnedGoal) out.push({key: 'goal', day: s.goal?.start ?? today(), title: 'Цель недели', sub: 'Личная цель выполнена', xp: 150, tone: 'green', icon: 'target'});
    return out.sort((a, b) => b.day - a.day);
  }
  const xp = () => ledger().reduce((n, e) => n + e.xp, 0);
  const levels = ['Льдинка', 'Снежинка', 'Иней', 'Айсберг', 'Алмаз'];
  const levelSteps = [0, 300, 800, 1500, 2500];
  const levelIndex = (points = xp()) => levelSteps.reduce((i, step, k) => points >= step ? k : i, 0);
  const levelName = () => levels[levelIndex()];
  const earnedBadges = () => { const best = streak(true); return BADGES.filter(([n]) => best >= n); };
  const freezesLeft = () => Math.max(0, 1 + earnedBadges().filter(([n]) => n >= 7).length - (state().frozenDays || []).length);
  const name = () => escapeHTML(state().nickname || 'Алина');
  const days = () => new Set(fullEvents().map(e => e.day)).size;
  const filters = {award: 'Все', rank: 'Друзья', limit: 9};
  const monthKey = () => new Date(today() * 864e5).toISOString().slice(0, 7);

  /* ---------- Кэшбэк месяца: 4 категории на выбор, одна из них — спонсор ---------- */
  const SPONSORS = ['Кинотеатр «Северное сияние»', 'Книжный «Полярная звезда»', 'Фитнес-клуб «Айсберг»', 'Пекарня «Хлеб Севера»'];
  const sponsor = () => SPONSORS[Number(monthKey().slice(5)) % SPONSORS.length];
  const cashbackOptions = () => [['coffee', 'Кофейни', 5, 'coffee'], ['groceries', 'Продукты', 3, 'bag'], ['pharmacy', 'Аптеки', 5, 'health'], ['food', 'Кафе и столовые', 5, 'food'], ['transport', 'Транспорт', 3, 'bus'], ['fuel', 'АЗС', 3, 'gas'], ['education', 'Книги и курсы', 7, 'book'], ['sponsor', 'Спонсор: ' + sponsor(), 10, 'gift']];
  const cashbackChosen = () => state().cashback?.month === monthKey() ? state().cashback.cats : ['coffee', 'groceries', 'pharmacy', 'sponsor'];
  const cashbackRate = category => { const o = cashbackOptions().find(c => c[0] === category); return o && cashbackChosen().includes(category) ? o[2] : 1; };

  /* ---------- 01 Вход ---------- */
  function welcome() {
    return `<section class="fx-welcome">
      <button class="fx-skip" data-action="skip">Пропустить</button>
      <img class="fx-hero-art" src="onboarding-money.webp" alt="" width="154" height="154">
      <div class="fx-modal">
        <h1>Плати улыбкой.<br>Растопи лёд</h1>
        <button class="fx-lang" data-action="lang"><span class="fx-flag" aria-hidden="true"></span>Русский${ic('chev-down')}</button>
        <div class="fx-stack"><a class="fx-btn" href="#phone">Войти через Сбер ID</a>${btn('existing', ic('face') + 'Войти улыбкой', 'fx-btn fx-btn-light')}</div>
      </div>
    </section>`;
  }

  /* ---------- 02 Вход по номеру ---------- */
  const phoneText = digits => {
    const d = digits.padEnd(0);
    const parts = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)];
    return [parts[0], parts[1] && ' ' + parts[1], parts[2] && '-' + parts[2], parts[3] && '-' + parts[3]].filter(Boolean).join('');
  };
  const keypadKeys = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['', ''], ['0', ''], ['del', '']];
  function phone(digits = '') {
    return `<section class="fx-phone">
      <header class="fx-phone-head"><a class="fx-back" href="#welcome" aria-label="Назад">${ic('arrow-left')}</a><h1>Вход</h1></header>
      <div class="fx-phone-sheet">
        <button class="fx-country" data-action="lang" aria-label="Страна: Россия"><span class="fx-flag" aria-hidden="true"></span>${ic('chev-down')}</button>
        <p class="fx-number" aria-live="polite"><span>+7&nbsp;</span><span id="phone-digits">${phoneText(digits)}</span><i class="fx-caret" aria-hidden="true"></i></p>
        <small class="fx-hint">Номер телефона</small>
        ${btn('phonenext', 'Продолжить', 'fx-btn', digits.length === 10 ? '' : 'disabled')}
      </div>
      <div class="fx-keypad" role="group" aria-label="Цифровая клавиатура">${keypadKeys.map(([k, letters]) => !k ? '<span></span>' : k === 'del' ? btn('phonedel', ic('backspace'), 'fx-key fx-key-del', 'aria-label="Стереть"') : btn('phonekey', `${k}${letters ? `<small>${letters}</small>` : ''}`, 'fx-key', `data-id="${k}"`)).join('')}</div>
    </section>`;
  }

  /* ---------- 03 Главная ---------- */
  function heroHome() {
    const points = xp(), st = streak();
    return `<header class="fx-hero green">
      <button class="fx-xp" data-action="points" aria-label="Опыт: ${points} XP"><strong>${fmt(points)}</strong><sup>XP</sup></button>
      <div class="fx-fabs">${fab('Задания', 'plus', '', 'quests')}${fab('Серия', 'arrow-right', 'streak')}${fab('Бейджи', 'dots', '', 'collection')}</div>
      <div class="fx-chips">${chip(`${st} дн`, 'Серия', 'greeny')}${chip(`${freezesLeft()} шт`, 'Лёд', 'blue')}${chip(`Ур. ${levelIndex() + 1}`, 'Ранг', 'violet')}</div>
    </header>`;
  }
  const ledgerRow = e => row({tone: e.tone, icon: e.icon, title: e.title, sub: e.sub, val: `+${e.xp} XP`});
  function dailyTasks() {
    const t = today(), L = ledger().filter(e => e.day === t), has = key => L.some(e => e.key === key);
    const week = new Set(fullEvents().filter(e => weekStart(e.day) === weekStart(t)).map(e => e.id)).size;
    const weekly = ledger().some(e => e.key === 'weekly' && weekStart(e.day) === weekStart(t));
    const task = (key, title, sub, doneSub, xpVal, tone, icon) => row({tone, icon, title, sub: has(key) ? doneSub : sub, val: has(key) ? `${ic('check', 'fx-done')}+${xpVal} XP` : `+${xpVal} XP`, action: 'task', id: key, cls: has(key) ? 'done' : ''});
    return {
      rows: [
        task('coffee', 'Улыбнись в кофейне', 'Партнёр · кофейня', 'Выполнено · кофейня', 80, 'blue', 'coffee'),
        row({tone: 'warning', icon: 'monitor', title: '3 оплаты за неделю', sub: `Прогресс ${Math.min(week, 3)} из 3`, val: weekly ? `${ic('check', 'fx-done')}+120 XP` : '+120 XP', action: 'task', id: 'weekly', cls: weekly ? 'done' : ''}),
        task('transport', 'Оплата в метро', 'Транспорт', 'Выполнено · транспорт', 50, 'violet', 'bus')
      ],
      done: ['coffee', 'transport'].filter(has).length + (weekly ? 1 : 0),
      extra: L.filter(e => !['coffee', 'transport', 'weekly'].includes(e.key))
    };
  }
  function forYou() {
    const s = state(), b = features.budget(s.events, today()), fam = features.familyStreak(s.events, today());
    const pause = s.pauseOffer?.day === today() && features.daysSinceSmile(s.events, today()) >= 3 ? s.pauseOffer : null;
    const offer = pause ? catalog.offers.find(o => o.id === pause.offerId) : null;
    const delta = b.prevTotal ? Math.round((b.total - b.prevTotal) * 100 / b.prevTotal) : null;
    return dayLabel('Для вас') +
      (offer ? row({tone: 'orange', icon: 'gift', title: 'Давно не виделись', sub: escapeHTML(offer.title), val: 'Оффер', action: 'pauseoffer', cls: 'accent'}) : '') +
      row({tone: 'magenta', icon: 'people', title: 'Семейный стрик', sub: (s.family || []).length ? `${(s.family || []).length + 1} участн. · платит любой` : 'Добавьте близких', val: `${fam} ${dayWord(fam)}`, action: 'family'}) +
      row({tone: 'green', icon: 'chart', title: 'Умный бюджет', sub: delta !== null && delta < 0 ? `Потратили на ${Math.abs(delta)}% меньше, чем неделей раньше` : `${b.count} оплат · ${Math.max(0, Math.round(b.secondsSaved / 60))} мин у касс сэкономлено`, val: `${fmt(b.total)} ₽`, action: 'budget'});
  }
  function home() {
    const t = today(), {rows, extra} = dailyTasks(), L = ledger();
    const yesterday = L.filter(e => e.day === t - 1), earlier = yesterday.length ? yesterday : L.filter(e => e.day < t).slice(0, 3);
    return `<section class="fx-screen">${heroHome()}
      ${sheet('Задания дня', dayLabel('Сегодня') + rows.join('') + extra.map(ledgerRow).join('') +
        (earlier.length ? dayLabel(yesterday.length ? 'Вчера' : 'Раньше') + earlier.map(ledgerRow).join('') : '') + forYou(), 'tasksfilter')}
      ${btn('pay', 'Я оплатил улыбкой', 'fx-cta')}
    </section>`;
  }

  /* ---------- 04 Награды (вкладка «Бейджи») ---------- */
  function dateLabel(d) {
    if (d === today()) return 'Сегодня';
    if (d === today() - 1) return 'Вчера';
    return new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'long', timeZone: 'UTC'}).format(new Date(d * 864e5));
  }
  function collection() {
    const st = streak(), L = ledger(), s = state(), frozen = (s.frozenDays || []).includes(today());
    const groups = [];
    for (const e of L) { const g = groups[groups.length - 1]; if (g && g.day === e.day) g.list.push(e); else groups.push({day: e.day, list: [e]}); }
    const shown = filters.award === 'Все' ? groups : groups.map(g => ({...g, list: g.list.filter(e => filters.award === 'Серии' ? e.key.startsWith('streak') || e.key === 'bonus' : !e.key.startsWith('streak'))})).filter(g => g.list.length);
    const best = streak(true);
    const badges = BADGES.map(([n, title, , tone], i) => {
      const won = best >= n;
      return btn('badge', `<i class="fx-ava ${won ? tone : 'locked'}">${ic(won ? 'flash' : 'lock')}</i><span>${title}</span><small>${won ? 'Получен' : `${Math.min(best, n)} из ${n}`}</small>`, 'fx-badge', `data-id="${i}"`);
    }).join('');
    return `<section class="fx-screen"><header class="fx-hero greeny">
        ${big(st, dayWord(st))}
        ${btn('freeze', frozen ? 'Серия заморожена' : 'Заморозить серию', 'fx-btn fx-btn-hero', frozen ? 'disabled' : '')}
      </header>
      ${sheet('Награды и квесты', (shown.length ? shown.map(g => dayLabel(dateLabel(g.day)) + g.list.map(ledgerRow).join('')).join('') : '<p class="fx-empty">Оплатите покупку улыбкой — здесь появится первая награда.</p>') +
        dayLabel('Бейджи') + `<div class="fx-badges">${badges}</div>`, 'awardsfilter')}
    </section>`;
  }

  /* ---------- Задания: бонус дня, кэшбэк месяца, цели и друзья ---------- */
  function quests() {
    const s = state(), t = today(), {rows, done} = dailyTasks(), bonus = (s.bonusDays || []).includes(t);
    const chosen = cashbackChosen().map(c => cashbackOptions().find(o => o[0] === c)?.[1]).filter(Boolean);
    const fam = features.familyStreak(s.events, t);
    return `<section class="fx-screen"><header class="fx-hero violet">
        ${big(`${done + (bonus ? 1 : 0)}/4`, 'заданий')}
        ${btn('dailybonus', bonus ? 'Бонус дня получен' : 'Забрать бонус дня · +10 XP', 'fx-btn fx-btn-hero', bonus ? 'disabled' : '')}
      </header>
      ${sheet('Задания', dayLabel('Сегодня') + rows.join('') + row({tone: 'greeny', icon: 'flash', title: 'Бонус дня', sub: bonus ? 'Получен · заходите завтра' : 'Энергия за ежедневный вход', val: bonus ? `${ic('check', 'fx-done')}+10 XP` : '+10 XP', action: 'dailybonus', cls: bonus ? 'done' : ''}) +
        dayLabel('Кэшбэк месяца') + row({tone: 'orange', icon: 'percent', title: '4 категории на месяц', sub: escapeHTML(chosen.join(', ')), val: 'до 10%', action: 'cashback', chevron: true}) +
        dayLabel('Цели и друзья') +
        row({tone: 'green', icon: 'target', title: 'Цель недели', sub: s.goal ? `${goalDays()} из ${s.goal.target} дн.${goalDone() ? ' · выполнена' : ''}` : 'Выберите привычную покупку', val: '+150 XP', action: 'goal'}) +
        row({tone: 'magenta', icon: 'people', title: 'Семейный стрик', sub: 'День засчитан, если платил кто-то из семьи', val: `${fam} ${dayWord(fam)}`, action: 'family'}) +
        row({tone: 'blue', icon: 'heart', title: 'Вместе теплее', sub: 'Пригласите друга платить улыбкой', val: '+100 XP', action: 'duo'}) +
        row({tone: 'violet', icon: 'trophy', title: 'Рейтинг города', sub: 'Статус «Надёжный гражданин»', href: 'ranking', chevron: true}) +
        row({tone: 'warning', icon: 'game', title: 'Северные пары', sub: 'Мини-игра после трёх дней с оплатой', val: '+50 XP', action: 'gameinfo'}))}
    </section>`;
  }

  /* ---------- Улыбка: виртуальная карта, карта мест, госплатежи, привилегии ---------- */
  const PRIVILEGES = [
    ['support', 'headset', 'blue', 'Быстрая поддержка', 'Чат без очереди для пользователей Smile Pay', 'Обращения клиентов Smile Pay идут в отдельную очередь: ответ в среднем за минуту.', 0],
    ['pension', 'piggy', 'violet', 'Кэшбэк на пенсию', 'Часть кэшбэка — на накопления или в НПФ', 'Выберите, какую долю кэшбэка за улыбки отправлять на накопительный счёт или в НПФ.', 0],
    ['tax', 'bank', 'green', 'Госбонусы', 'За госпошлины, штрафы, ЖКХ и налоги', 'Платежи через Госуслуги с подтверждением улыбкой дают госбонусы: ими можно оплатить следующую госпошлину.', 0],
    ['docs', 'doc', 'warning', 'Документы улыбкой', 'Подтверждение паспортных данных взглядом', 'Обновить паспортные данные в банке можно без визита в офис: подтвердите изменения улыбкой.', 1],
    ['courses', 'book', 'orange', 'Кэшбэк на обучение', 'Бонусы можно тратить на курсы', 'Накопленные бонусы можно направить на онлайн-курсы и книги у партнёров.', 1],
    ['installment', 'calendar', 'magenta', 'Рассрочка 0%', 'До 6 месяцев у партнёров', 'Беспроцентная рассрочка у партнёров Smile Pay для клиентов с уровнем «Иней» и выше.', 2],
    ['citizen', 'shield', 'greeny', 'Надёжный гражданин', 'Приоритет и повышенный кредитный лимит', 'Статус в рейтинге города: регулярные оплаты улыбкой без нарушений антифрода. Даёт приоритетное обслуживание и повышенный лимит.', 3]
  ];
  function smilepay() {
    const s = state(), lv = levelIndex();
    const partners = catalog.partners.filter(p => !p.id.startsWith('msk'));
    const gos = (window.smileGosList || []);
    return `<section class="fx-screen"><header class="fx-hero blue">
        <div class="fx-vcard"><div class="fx-vcard-top"><strong>Smile Pay</strong><span>Виртуальная карта</span></div>${ic('face', 'fx-vcard-face')}<div class="fx-vcard-bottom"><span>•• 4512</span><small>${escapeHTML(s.preferredCard || 'Карта Сбера')} · оплата взглядом</small></div></div>
        <div class="fx-fabs">${fab('Оплатить', 'face', 'pay')}${fab('Карта', 'map', 'scrollmap')}${fab('Привилегии', 'star', 'scrollprivileges')}</div>
      </header>
      ${sheet('Где платить улыбкой', `<p class="fx-note">Кэшбэк улыбкой — до ${Math.max(...cashbackOptions().filter(o => cashbackChosen().includes(o[0])).map(o => o[2]))}% в выбранных категориях. Картой — 1%.</p>
        <div id="live-map" class="fx-map" aria-label="Карта терминалов с оплатой улыбкой, Якутск"></div>
        ${partners.map(p => row({tone: cashbackRate(p.category) > 1 ? 'greeny' : 'grey', icon: TASKS[p.category]?.icon || 'pin', title: escapeHTML(p.name), sub: catalog.categories[p.category], val: `${cashbackRate(p.category)}%`, action: 'partner', id: p.id})).join('')}
        ${(s.places || []).length ? dayLabel('Мои места') + s.places.map(p => row({tone: 'violet', icon: 'pin', title: escapeHTML(p.name), sub: escapeHTML(p.address || 'Точка на карте'), action: 'pick', id: p.id})).join('') : ''}
        ${btn('addplace', 'Отметить своё место', 'fx-btn fx-btn-light fx-btn-wide')}
        ${dayLabel('Госуслуги и ЖКХ')}
        ${gos.map(([id, title, sub, sum]) => row({tone: 'green', icon: id === 'gos-fine' || id === 'gos-tax' ? 'bank' : 'home', title, sub: `${sub} · госбонус +70 XP`, val: `${fmt(sum)} ₽`, action: 'gospay', id})).join('')}
        <div id="privileges">${dayLabel('Привилегии Smile Pay')}</div>
        ${PRIVILEGES.map(([id, icon, tone, title, sub, , need]) => row({tone: lv >= need ? tone : 'locked', icon: lv >= need ? icon : 'lock', title, sub: lv >= need ? sub : `Откроется на уровне «${levels[need]}»`, action: 'privilege', id, chevron: true})).join('')}`)}
    </section>`;
  }
  function privilege(id) {
    const p = PRIVILEGES.find(x => x[0] === id);
    if (!p) return null;
    const [, icon, tone, title, , text, need] = p, open = levelIndex() >= need;
    return {title, html: `<div class="fx-sheet-ava"><i class="fx-ava ${open ? tone : 'locked'}">${ic(open ? icon : 'lock')}</i></div><p>${text}</p><p class="fx-note">${open ? 'Доступно на вашем уровне.' : `Откроется на уровне «${levels[need]}». Сейчас — «${levelName()}», ${fmt(xp())} XP из ${fmt(levelSteps[need])}.`}</p>${btn('close', 'Понятно', 'fx-btn')}`};
  }
  function cashbackSheet(draft) {
    return `<p class="fx-note">Выберите 4 категории на ${new Intl.DateTimeFormat('ru-RU', {month: 'long', timeZone: 'UTC'}).format(new Date(today() * 864e5))}. Спонсор месяца меняется каждый месяц.</p>
      <div class="fx-choice-grid">${cashbackOptions().map(([id, title, rate, icon]) => btn('cbtoggle', `<i class="fx-ava ${draft.includes(id) ? 'greeny' : 'grey'}">${ic(icon)}</i><span>${escapeHTML(title)}</span><b>${rate}%</b>`, 'fx-choice' + (draft.includes(id) ? ' on' : ''), `data-id="${id}" aria-pressed="${draft.includes(id)}"`)).join('')}</div>
      ${btn('cbsave', draft.length === 4 ? 'Сохранить' : `Выбрано ${draft.length} из 4`, 'fx-btn', draft.length === 4 ? '' : 'disabled')}`;
  }

  /* ---------- Рейтинг города ---------- */
  function ranking() {
    const mode = filters.rank;
    const lists = {'Друзья': [['Саша', 71], ['Тимур', 58], ['Дарья', 52], ['Миша', 44], ['Лена', 41]], 'Города': [['Якутск', 12480], ['Новосибирск', 11902], ['Казань', 10245], ['Иркутск', 9870], ['Томск', 9420]], 'Весь Сбер': [['Саша', 171], ['Артём', 158], ['Дарья', 152], ['Лена', 141], ['Миша', 132]]};
    const tones = ['greeny', 'magenta', 'blue', 'orange', 'warning'];
    const members = lists[mode].map(([n, sc], i) => ({n, sc, tone: tones[i]}));
    if (mode !== 'Города') members.push({n: name() + ' (вы)', sc: fullEvents().length, tone: 'violet', me: true});
    members.sort((a, b) => b.sc - a.sc || Number(!!b.me) - Number(!!a.me));
    const mePlace = members.findIndex(m => m.me) + 1;
    const citizen = levelIndex() >= 3 || streak(true) >= 14;
    return `<section class="fx-screen"><header class="fx-hero magenta">
        ${big(mode === 'Города' ? '1' : mePlace, mode === 'Города' ? 'место · Якутск' : 'место')}
        <div class="fx-segment">${Object.keys(lists).map(k => btn('filterrank', k, k === mode ? 'on' : '', `data-id="${k}" aria-pressed="${k === mode}"`)).join('')}</div>
      </header>
      ${sheet(mode === 'Города' ? 'Битва городов' : 'Лига улыбок', row({tone: citizen ? 'greeny' : 'locked', icon: citizen ? 'shield' : 'lock', title: 'Надёжный гражданин', sub: citizen ? 'Статус получен: приоритет и повышенный лимит' : 'Уровень «Айсберг» или серия 14 дней', action: 'privilege', id: 'citizen', chevron: true}) +
        dayLabel(mode === 'Города' ? 'Оплаты улыбкой за неделю' : 'Оплаты улыбкой') +
        members.map((m, i) => `<div class="fx-row${m.me ? ' me' : ''}"><i class="fx-ava ${m.tone} fx-initial">${escapeHTML(String(m.n).slice(0, 1))}</i><span class="fx-row-main"><strong>${i + 1}. ${m.n}</strong><small>${mode === 'Города' ? 'Город' : 'Лига улыбок'}</small></span><span class="fx-row-val">${fmt(m.sc)}</span></div>`).join('') +
        `<p class="fx-note">Соперники и города приведены для примера. Реальный челлендж — по коду с другом.</p>${btn('duo', 'Пригласить друга · +100 XP', 'fx-btn fx-btn-wide')}`)}
    </section>`;
  }

  /* ---------- 06 Профиль (вкладка «Ещё») ---------- */
  function profile() {
    const s = state(), lv = levelIndex();
    return `<section class="fx-screen fx-profile"><header class="fx-hero greeny fx-hero-short"></header>
      <div class="fx-sheet fx-profile-sheet">
        <div class="fx-avatar"><span>${escapeHTML((s.nickname || 'А').slice(0, 1))}</span><i>${ic('camera')}</i></div>
        <h2 class="fx-profile-name">${name()}</h2>
        ${row({tone: 'info', icon: 'call', title: escapeHTML(s.phone || '+7 900 000-00-00'), sub: 'Телефон · Сбер ID', action: 'editname'})}
        ${row({tone: 'blue', icon: 'mail', title: escapeHTML(s.email || 'Добавить почту'), sub: 'Эл. почта', action: 'editname'})}
        ${row({tone: 'warning', icon: 'level', title: 'Мой уровень', sub: `${levels[lv]} · ${fmt(xp())} XP`, action: 'level', chevron: true})}
        ${row({tone: 'magenta', icon: 'bell', title: 'Уведомления', action: 'updates'})}
        ${row({tone: 'violet', icon: 'question', title: 'Как это работает', action: 'help'})}
        ${row({tone: 'orange', icon: 'settings', title: 'Настройки', action: 'settings'})}
        ${row({tone: 'error', icon: 'logout', title: 'Выйти', action: 'logout', cls: 'danger'})}
      </div>
    </section>`;
  }
  function settingsSheet() {
    const s = state();
    const ages = {'18-29': 'до 30', '30-44': '30–44', '45-59': '45–59', '60+': '60 и старше'};
    return row({tone: 'warning', icon: 'sun', title: 'Простой режим', sub: s.simpleMode ? 'Включён · крупно, одна главная кнопка, озвучка' : 'Для старшего поколения: крупно и без лишнего', action: 'togglesimple'}) +
      row({tone: 'blue', icon: 'people', title: 'Возраст', sub: s.ageGroup ? ages[s.ageGroup] + ' · из профиля банка' : 'Для простого режима', action: 'agegroup'}) +
      row({tone: 'green', icon: 'piggy', title: 'Куда направлять бонусы', sub: {savings: 'На накопительный счёт', charity: 'В благотворительный фонд'}[s.bonusTarget] || 'Игровой счёт', action: 'bonustarget'}) +
      row({tone: 'magenta', icon: 'heart', title: 'Семья', sub: (s.family || []).length ? `${s.family.length} участн. · общий стрик` : 'Общий стрик для близких', action: 'family'}) +
      row({tone: 'violet', icon: 'camera', title: 'Биометрия', sub: 'Пройти четыре движения заново', action: 'registration'}) +
      row({tone: 'error', icon: 'bell', title: 'Уведомления «рядом»', sub: s.geoNotify ? 'Включены · музеи и партнёры поблизости' : 'Подскажем, где рядом заплатить улыбкой', action: 'geonotify'}) +
      row({tone: 'blue', icon: 'shield', title: 'Аккаунт и данные', sub: window.smileApi?.session ? 'Хранятся на сервере · сессии и IP' : 'Войти по номеру и хранить на сервере', action: 'account'}) +
      row({tone: 'info', icon: 'lock', title: 'Данные и камера', sub: 'Что хранится и где', action: 'privacy'}) +
      row({tone: 'green', icon: 'home', title: 'СберБанк Онлайн', sub: 'Кнопка Сбер Улыбки — под QR и «щитом»', action: 'gobank'}) +
      row({tone: 'orange', icon: 'shield', title: 'Режим эксперта', sub: s.expert ? 'Включён · антифрод и сценарии' : 'Для жюри: правила антифрода и сценарии', action: 'toggleexpert'});
  }
  function levelSheet() {
    const points = xp(), i = levelIndex(points), next = levelSteps[i + 1];
    return `<div class="fx-sheet-ava"><i class="fx-ava warning">${ic('level')}</i></div>${big(fmt(points), 'XP')}
      <p>Уровень ${i + 1} · «${levels[i]}»${next ? `. До «${levels[i + 1]}» — ${fmt(next - points)} XP.` : '. Максимальный уровень.'}</p>
      <div class="fx-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${next ? Math.round((points - levelSteps[i]) * 100 / (next - levelSteps[i])) : 100}"><i style="width:${next ? Math.round((points - levelSteps[i]) * 100 / (next - levelSteps[i])) : 100}%"></i></div>
      <div class="fx-levels">${levels.map((l, k) => `<span class="${k <= i ? 'on' : ''}"><b>${k + 1}</b>${l}<small>${fmt(levelSteps[k])} XP</small></span>`).join('')}</div>
      <p class="fx-note">Опыт дают задания дня, серии и бейджи. Оплаты, которые не прошли антифрод, опыт не приносят.</p>${btn('close', 'Понятно', 'fx-btn')}`;
  }

  /* ---------- 05 Успех оплаты ---------- */
  function success({event, gain, earned = []}, title) {
    const st = streak(), badge = earned.find(e => e.key.startsWith('streak-')), task = earned.find(e => !e.key.startsWith('streak-'));
    const counted = event.counted || 'full';
    const head = title || (counted === 'none' ? 'Оплата прошла' : counted === 'streak' ? 'Серия продлена' : 'Улыбка засчитана!');
    const text = counted === 'none' ? escapeHTML(event.reason || 'Оплата не засчитана в прогресс.')
      : badge ? `Серия ${st} ${dayWord(st)}. Новый бейдж «${badge.sub.replace(/^Бейдж «|»$/g, '')}»`
      : task ? `Серия ${st} ${dayWord(st)}. Задание «${task.title}» выполнено`
      : counted === 'streak' ? `Серия ${st} ${dayWord(st)}. ${escapeHTML(event.reason || '')}`
      : `Серия ${st} ${dayWord(st)}. Задание по этой категории сегодня уже засчитано`;
    return `<section class="fx-success-view">
      ${asterisk(counted === 'none' ? '#E4E9F2' : '#BEFF6C', 'pop')}
      <h2 id="sheet-title">${head}</h2>
      <p>${text}</p>
      ${counted === 'full' && gain > 0 ? btn('claim', `Забрать +${gain} XP`, 'fx-btn', `data-id="${gain}"`) : btn('close', 'Понятно', 'fx-btn')}
    </section>`;
  }

  /* ---------- Старая коллекция достижений: детали бейджей и счёт ---------- */
  function awards() {
    return BADGES.map(([n, title, xpVal], i) => [title, 'Серии', String(n), streak(true), n, `Платите улыбкой ${n} ${dayWord(n)} подряд — бейдж и +${xpVal} XP.`, i]);
  }

  /* ================= Новый дизайн (Figma «СБЕР POLAR X», страница «прототипы», кадры 85, 2–13) ================= */
  // Иллюстрации дизайнера (Figma «работаем»): маскот Улыбки, лёд, «серия под защитой», стикеры бейджей.
  const art = (file, cls = '', alt = '') => `<img class="p-art ${cls}" src="art/${file}" alt="${alt}"${alt ? '' : ' aria-hidden="true"'} draggable="false">`;
  const mascot = (cls = '') => art('mascot-pay.svg', 'p-mascot ' + cls);
  const STICKER = {'Первооткрыватель': 'pioneer', 'Молния': 'bolt', 'Кофеман': 'coffee', 'Город улыбается': 'podium', 'Искра': 'sparkle', 'Северное сияние': 'party'};
  const badgeArt = (name, cls = '') => art(`badge-${STICKER[name] || 'sparkle'}.webp`, 'p-sticker ' + cls);
  const logo = () => `<div class="p-logo">${ic('face', 'p-logo-ic')}<span>сбер улыбка</span></div>`;
  const pbtn = (action, label, extra = '') => btn(action, label, 'p-btn', extra);
  const pcard = (inner, cls = '') => `<div class="p-card ${cls}">${inner}</div>`;
  const tag = text => `<span class="p-tag">${text}</span>`;
  const back = () => btn('back', 'Назад', 'p-back');
  const prow = (r, opts = {}) => {
    const inner = `<i class="p-ava ${r.tone}">${ic(r.icon)}</i><span class="p-row-main"><strong>${r.title}</strong>${r.sub ? `<small>${r.sub}</small>` : ''}</span>${r.val ? `<span class="p-row-val">${r.val}</span>` : ''}${opts.chevron ? ic('chev-right', 'p-chev') : ''}`;
    if (opts.href) return `<a class="p-row ${opts.cls || ''}" href="#${opts.href}">${inner}</a>`;
    if (opts.action) return `<button class="p-row ${opts.cls || ''}" data-action="${opts.action}"${opts.id ? ` data-id="${opts.id}"` : ''}>${inner}</button>`;
    return `<div class="p-row ${opts.cls || ''}">${inner}</div>`;
  };
  const greeting = () => { const h = new Date().getHours(); return h < 6 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'; };
  const firstName = () => escapeHTML((state().nickname || 'Иван').split(' ')[0]);
  // Задания дня: что показываем и как выполнить (кадры 10 и 13).
  const TASK_INFO = {
    coffee: {title: 'Улыбнись в кофейне', sub: 'Партнёр · кофейня', xp: 80, tone: 'teal', icon: 'coffee', how: 'Оплати заказ улыбкой в кофейне-партнёре. Посмотри в камеру терминала и дождись подтверждения оплаты.', partner: 'ykt-coffee-07'},
    weekly: {title: '3 оплаты за неделю', sub: '', xp: 120, tone: 'yellow', icon: 'monitor', how: '', partner: 'ykt-shop-03'},
    transport: {title: 'Оплата в метро', sub: 'Транспорт', xp: 50, tone: 'violet', icon: 'bus', how: 'Оплати проезд улыбкой: посмотри в камеру терминала в салоне. Поездки дешевле 100 ₽ тоже считаются.', partner: 'ykt-metro-01'}
  };
  const weekCount = () => new Set(fullEvents().filter(e => weekStart(e.day) === weekStart(today())).map(e => e.id)).size;
  function taskState(key) {
    const t = TASK_INFO[key], L = ledger();
    const done = key === 'weekly' ? L.some(e => e.key === 'weekly' && weekStart(e.day) === weekStart(today())) : L.some(e => e.key === key && e.day === today());
    const sub = key === 'weekly' ? `Прогресс ${Math.min(weekCount(), 3)} из 3` : t.sub;
    const how = key === 'weekly' ? (done ? 'Задание выполнено: три оплаты улыбкой на этой неделе.' : `Оплати улыбкой ещё ${3 - Math.min(weekCount(), 3)} раз(а) на этой неделе. ${Math.min(weekCount(), 3)} из 3 уже засчитаны.`) : t.how;
    return {...t, key, done, sub: done ? 'Выполнено' : sub, how, val: done ? `${ic('check', 'p-done')}+${t.xp} XP` : `+${t.xp} XP`};
  }
  const taskRows = keys => keys.map(k => { const t = taskState(k); return prow(t, {action: 'task', id: k, cls: t.done ? 'done' : ''}); }).join('');

  // Кадр 85 — Вход
  function pWelcome() {
    return `<section class="p-welcome">
      <div class="p-welcome-top">${logo()}<img class="p-welcome-art" src="onboarding-money.webp" alt="" width="170" height="170"><span class="p-pill-white">Оплата без карты и телефона</span></div>
      <div class="p-welcome-sheet">
        <h1>Оплата с помощью улыбки</h1>
        <p>Выполняйте задания, сохраняйте серию и открывайте награды за каждую улыбку.</p>
        <a class="p-btn" href="#phone">Войти через Сбер ID</a>
        <button class="p-link" data-action="existing">Биометрия уже есть — войти улыбкой</button>
        <button class="p-lang" data-action="lang"><span class="fx-flag" aria-hidden="true"></span>Русский${ic('chev-down')}</button>
      </div>
    </section>`;
  }
  // Кадр 2 — Вход по номеру (демо-номер подставлен, его можно заменить)
  function pPhone(digits = '') {
    const shown = digits ? phoneText(digits) : '900 000-00-00';
    return `<section class="p-screen p-phone">
      <a class="p-back-link" href="#welcome" aria-label="Назад">${ic('arrow-left')}</a>
      <h1 class="p-title">Вход</h1><p class="p-sub">Один Сбер ID — и всё готово</p>
      <div class="p-field"><small>Номер телефона</small><b>+7 <span id="phone-digits"${digits ? '' : ' class="demo"'}>${shown}</span><i class="fx-caret"></i></b></div>
      <small class="p-hint" id="phone-hint">${digits ? (digits.length === 10 ? 'Номер введён' : 'Введите 10 цифр') : 'Демонстрационный номер'}</small>
      <p class="p-legal">Продолжая, вы принимаете условия использования сервиса и обработки данных.</p>
      ${pbtn('phonenext', 'Продолжить', digits && digits.length !== 10 ? 'disabled' : '')}
      <div class="p-keypad" role="group" aria-label="Цифровая клавиатура">${keypadKeys.map(([k, letters]) => !k ? '<span></span>' : k === 'del' ? btn('phonedel', ic('backspace'), 'p-key p-key-del', 'aria-label="Стереть"') : btn('phonekey', `${k}${letters ? `<small>${letters}</small>` : ''}`, 'p-key', `data-id="${k}"`)).join('')}</div>
    </section>`;
  }
  // Кадр 3 — Главная
  function pHome() {
    const points = xp(), i = levelIndex(points), next = levelSteps[i + 1], st = streak(), fz = freezesLeft();
    const pct = next ? Math.round((points - levelSteps[i]) * 100 / (next - levelSteps[i])) : 100;
    const s = state(), b = features.budget(s.events, today()), fam = features.familyStreak(s.events, today());
    const pause = s.pauseOffer?.day === today() && features.daysSinceSmile(s.events, today()) >= 3 ? s.pauseOffer : null;
    const offer = pause ? catalog.offers.find(o => o.id === pause.offerId) : null;
    return `<section class="p-screen p-home">
      ${logo()}
      <h2 class="p-hello">${greeting()}, ${firstName()}</h2>
      ${pStarter()}
      <button class="p-level" data-action="level">
        <small>ВАШ УРОВЕНЬ УЛЫБКИ</small><strong>${fmt(points)} XP</strong>
        <span class="p-level-pill">Уровень ${i + 1}</span>
        <i class="p-progress"><em style="width:${pct}%"></em></i>
        <small class="p-level-next">${next ? `До уровня ${i + 2} — ${fmt(next - points)} XP` : 'Максимальный уровень'}</small>
      </button>
      <div class="p-chips"><a class="p-chip light" href="#streak">${st} ${dayWord(st)} подряд</a><a class="p-chip teal" href="#freeze">${fz} ${plural(fz, 'заморозка', 'заморозки', 'заморозок')}</a></div>
      <h3 class="p-h3">Задания дня</h3>
      ${taskRows(['coffee', 'weekly', 'transport'])}
      ${offer ? prow({tone: 'orange', icon: 'gift', title: 'Давно не виделись', sub: escapeHTML(offer.title), val: 'Оффер'}, {action: 'pauseoffer'}) : ''}
      ${prow({tone: 'violet', icon: 'trophy', title: 'Рейтинг Якутска', sub: s.lb?.me ? `Вы на ${s.lb.me.rank}-м месте из ${s.lb.total}` : 'Соревнуйтесь с городом', val: s.lb?.me ? `#${s.lb.me.rank}` : ''}, {href: 'ranking', chevron: true})}
      ${btn('pay', 'Я оплатил улыбкой', 'p-cta')}
    </section>`;
  }
  // Кадр 4 — Задания
  function pQuests() {
    const mode = filters.quest || 'today', s = state(), bonus = (s.bonusDays || []).includes(today());
    const chosen = cashbackChosen().map(c => cashbackOptions().find(o => o[0] === c)?.[1]).filter(Boolean);
    const week = [
      prow(taskState('weekly'), {action: 'task', id: 'weekly'}),
      prow({tone: 'orange', icon: 'flash', title: 'Серия 7 дней', sub: `Сейчас ${streak()} ${dayWord(streak())} · бейдж «Молния»`, val: '+250 XP'}, {href: 'streak'})
    ].join('');
    return `<section class="p-screen">
      <h1 class="p-title">Задания</h1><p class="p-sub">Маленькие шаги — большие награды</p>
      <div class="p-seg">${btn('questmode', 'Сегодня', mode === 'today' ? 'on' : '', 'data-id="today"')}${btn('questmode', 'На неделе', mode === 'week' ? 'on' : '', 'data-id="week"')}</div>
      ${mode === 'today' ? taskRows(['coffee', 'weekly', 'transport']) + prow({tone: 'lime', icon: 'flash', title: 'Бонус дня', sub: bonus ? 'Получен · заходите завтра' : 'Энергия за ежедневный вход', val: bonus ? `${ic('check', 'p-done')}+10 XP` : '+10 XP'}, {action: 'dailybonus', cls: bonus ? 'done' : ''}) : week}
      <h3 class="p-h3">Ещё награды</h3>
      ${prow({tone: 'orange', icon: 'percent', title: '4 категории кэшбэка на месяц', sub: escapeHTML(chosen.join(', ')), val: 'до 10%'}, {action: 'cashback'})}
      ${prow({tone: 'violet', icon: 'trophy', title: 'Рейтинг Якутска', sub: s.lb?.me ? `Вы на ${s.lb.me.rank}-м месте` : 'Соревнуйтесь с городом'}, {href: 'ranking', chevron: true})}
    </section>`;
  }
  // Кадр 5 — Оплата улыбкой (вкладка «Улыбка») + карта точек, госплатежи, привилегии
  function pSmilePay() {
    const lv = levelIndex(), partners = catalog.partners.filter(p => !p.id.startsWith('msk')), gos = window.smileGosList || [];
    return `<section class="p-screen">
      <h1 class="p-title">Оплата улыбкой</h1><p class="p-sub">Карта и телефон могут отдохнуть</p>
      <button class="p-bigface" data-action="pay" aria-label="Оплатить улыбкой">${mascot()}</button>
      ${btn('pay', 'Я оплатил улыбкой', 'p-btn')}
      <h3 class="p-h3">Где платить улыбкой</h3>
      <div id="live-map" class="p-map" aria-label="Карта терминалов с оплатой улыбкой, Якутск"></div>
      ${partners.filter(p => cashbackRate(p.category) > 1).slice(0, 4).map(p => prow({tone: cashbackRate(p.category) > 1 ? 'green' : 'grey', icon: TASKS[p.category]?.icon || 'pin', title: escapeHTML(p.name), sub: catalog.categories[p.category], val: `${cashbackRate(p.category)}%`}, {action: 'partner', id: p.id})).join('')}
      <h3 class="p-h3" id="privileges">Ещё улыбкой</h3>
      ${prow({tone: 'green', icon: 'bank', title: 'Госуслуги и ЖКХ', sub: 'Подтверждать платежи улыбкой'}, {action: 'gosall', chevron: true})}
      ${prow({tone: 'teal', icon: 'shield', title: 'Привилегии', sub: `Открыто ${PRIVILEGES.filter(p => lv >= p[6]).length} из ${PRIVILEGES.length}`}, {action: 'privall', chevron: true})}
    </section>`;
  }
  function gosList() {
    return (window.smileGosList || []).map(([id, title, sub, sum]) => prow({tone: 'green', icon: 'bank', title, sub, val: `${fmt(sum)} ₽`}, {action: 'gospay', id})).join('');
  }
  function privList() {
    const lv = levelIndex();
    return PRIVILEGES.map(([id, icon, tone, title, sub, , need]) => prow({tone: lv >= need ? 'teal' : 'grey', icon: lv >= need ? icon : 'lock', title, sub: lv >= need ? sub : `С уровня «${levels[need]}»`}, {action: 'privilege', id, chevron: true})).join('');
  }
  // Кадр 7 — Твоя серия
  function pStreak() {
    const st = streak(), t = today(), first = t - ((t + 3) % 7), marks = markedDays();
    const left = Math.max(0, 7 - st);
    const names = ['П', 'В', 'С', 'Ч', 'П', 'С', 'В'];
    return `<section class="p-screen">
      <h1 class="p-title">Твоя серия</h1>
      <div class="p-streak">
        <strong>${st} ${dayWord(st)} подряд</strong>
        <small>${st >= 7 ? 'Бейдж «Молния» получен — дальше «Северное сияние»' : `Через ${left} ${dayWord(left)} появится новый бейдж`}</small>
        <div class="p-week">${names.map((n, k) => { const d = first + k, on = marks.has(d); return `<span><small>${n}</small><b class="${on ? 'on' : d === t ? 'now' : ''}">${on ? ic('check') : d === t ? 'сег' : new Date(d * 864e5).getUTCDate()}</b></span>`; }).join('')}</div>
        <small>Лёд защитит серию, если пропустишь день</small>
      </div>
      <h3 class="p-h3">Награда за 7 дней</h3>
      ${pcard(`${badgeArt('Молния', 'p-ast')}<span><strong>«Молния»</strong><small>За неделю улыбок подряд</small></span>`, 'p-reward')}
      <a class="p-btn" href="#freeze">Заморозить серию</a>
    </section>`;
  }
  // Кадр 8 — Твои бейджи
  function pBadges() {
    const s = state(), best = streak(true), full = fullEvents();
    const coffee = full.some(e => e.category === 'coffee'), places = new Set(full.map(e => e.placeKey).filter(Boolean)).size;
    const items = [
      ['Первооткрыватель', full.length > 0, full.length ? 'Первая оплата в городе' : 'Сделайте первую оплату'],
      ['Молния', best >= 7, best >= 7 ? 'Серия 7 дней' : `Осталось ${7 - best} ${dayWord(7 - best)}`],
      ['Кофеман', coffee, 'Оплата в кофейне'],
      ['Город улыбается', places >= 5, places >= 5 ? '5 разных мест' : `Скоро откроется · ${places} из 5 мест`],
      ['Искра', best >= 3, best >= 3 ? 'Серия 3 дня' : 'Серия 3 дня'],
      ['Северное сияние', best >= 14, best >= 14 ? 'Серия 14 дней' : `Серия 14 дней · ${Math.min(best, 14)} из 14`]
    ];
    const L = ledger().slice(0, 6);
    return `<section class="p-screen">
      <h1 class="p-title">Твои бейджи</h1>
      <span class="p-tag green">Уровень ${levelIndex() + 1}</span>
      <h3 class="p-h3">Коллекция достижений</h3>
      <div class="p-badges">${items.map(([t, on, sub], k) => btn('badgeinfo', `${badgeArt(t)}<strong>${t}</strong><small>${sub}</small>`, 'p-badge' + (on ? ' on' : ''), `data-id="${k}"`)).join('')}</div>
      <h3 class="p-h3">Последние награды</h3>
      ${L.length ? L.map(e => prow({tone: 'green', icon: e.icon, title: e.title, sub: e.sub, val: `+${e.xp} XP`})).join('') : '<p class="p-note">Оплатите покупку улыбкой — здесь появится первая награда.</p>'}
    </section>`;
  }
  // Кадр 9 — Профиль
  function pProfile() {
    const s = state();
    return `<section class="p-screen">
      <h1 class="p-title">Профиль</h1>
      <div class="p-user"><span class="p-avatar">${escapeHTML((s.nickname || 'И').slice(0, 1))}</span><span><strong>${escapeHTML(s.nickname || 'Иван Иванов')}</strong><small>Уровень ${levelIndex() + 1} · Сбер ID</small></span></div>
      ${prow({tone: 'blue', icon: 'call', title: escapeHTML(s.phone || '+7 900 000-00-00'), sub: 'Телефон · Сбер ID'}, {action: 'editname'})}
      ${prow({tone: 'green', icon: 'doc', title: 'История оплат', sub: historySub()}, {href: 'txs', chevron: true})}
      ${prow({tone: 'yellow', icon: 'level', title: 'Мой уровень'}, {action: 'level', chevron: true})}
      ${prow({tone: 'blue', icon: 'chart', title: 'Умный бюджет'}, {action: 'budget', chevron: true})}
      ${prow({tone: 'pink', icon: 'people', title: 'Семья'}, {action: 'family', chevron: true})}
      ${prow({tone: 'violet', icon: 'question', title: 'Как это работает'}, {action: 'help', chevron: true})}
      ${prow({tone: 'orange', icon: 'settings', title: 'Настройки'}, {action: 'settings', chevron: true})}
      ${prow({tone: 'red', icon: 'logout', title: 'Выйти'}, {action: 'logout', cls: 'danger'})}
    </section>`;
  }
  // Кадры 10 и 13 — карточка задания
  function pTask(key) {
    const t = taskState(TASK_INFO[key] ? key : 'coffee');
    return `<section class="p-screen">
      ${back()}
      ${tag('ЗАДАНИЕ ДНЯ')}
      <h1 class="p-title p-title-2">${{coffee: 'Улыбнись<br>в кофейне', weekly: '3 оплаты<br>за неделю', transport: 'Оплата<br>в метро'}[t.key] || t.title}</h1>
      ${pcard(prow(t) + `<small class="p-card-note">Награда за выполнение: +${t.xp} XP</small>`, 'p-taskcard')}
      <h3 class="p-h3">Как выполнить?</h3>
      <p class="p-text">${t.how}</p>
      <small class="p-hint">XP за задание начислится после проверки оплаты</small>
      ${t.done ? `<a class="p-btn p-btn-light" href="#home">Задание выполнено · на главную</a>` : btn('paytask', 'К оплате улыбкой', 'p-btn', `data-id="${t.key}"`)}
    </section>`;
  }
  // Кадр 11 — Сохрани свою серию
  function pFreeze() {
    const fz = freezesLeft(), t = today(), s = state();
    const frozen = (s.frozenDays || []).includes(t + 1) || (s.frozenDays || []).includes(t);
    const reason = frozen ? 'Серия уже под защитой.' : !fz ? 'Заморозки закончились: новая — за серию 7 и 14 дней.' : '';
    return `<section class="p-screen">
      ${back()}
      <div class="p-hero">${art('mascot-ice.svg', '', 'Кубик льда со щитом')}</div>
      <h1 class="p-title p-center">Сохрани свою серию</h1>
      <p class="p-text p-center">Есть планы на завтра? Используй лёд, чтобы сохранить прогресс на один день. Доступно: ${fz} ${plural(fz, 'заморозка', 'заморозки', 'заморозок')}.</p>
      <span class="p-pill-soft">${reason || 'Защита на один день'}</span>
      ${pbtn('freezeuse', 'Использовать заморозку', reason ? 'disabled' : '')}
    </section>`;
  }
  // Кадр 12 — Серия под защитой
  function pFrozen() {
    const fz = freezesLeft();
    return `<section class="p-screen">
      <h1 class="p-title">Серия под защитой</h1>
      <div class="p-hero p-hero-wide">${art('mascot-frozen.webp', '', 'Улыбка в пледе с чаем: серия под защитой')}</div>
      <h3 class="p-h3">Твой прогресс останется с тобой</h3>
      <p class="p-text">Заморозка активна на следующий день. Не забудь вернуться и улыбнуться снова.</p>
      <span class="p-pill-soft">Осталось заморозок: ${fz}</span>
      <a class="p-btn" href="#home">На главную</a>
    </section>`;
  }
  /* Экран результата оплаты. Две разные вещи — отдельно, чтобы не путать:
   * 1) оплата прошла (деньги списаны) — всегда зелёная галочка, сумма, место, время;
   * 2) награда Сбер Улыбки — засчитано в опыт и серию, только в серию или не засчитано и почему. */
  const RULE_TEXT = {
    min_amount: 'Покупки дешевле 100 ₽ продлевают серию, но опыт не дают.',
    split_purchase: 'Две оплаты в одной точке за 10 минут считаются одной покупкой — награду уже дали за первую.',
    daily_cap: 'Сегодня уже 5 зачётных оплат — это дневной лимит.',
    velocity: 'Оплаты в разных городах слишком быстро друг за другом — награда на проверке.',
    family_card: 'Этой картой сегодня уже платил другой член семьи.',
    refund: 'Покупка возвращена — награда отменена.'
  };
  const cashbackOf = e => e.category === 'utilities' ? 0 : Math.round(e.amount * cashbackRate(e.category) / 100);
  const monthCashback = () => paidEvents().filter(e => !e.refunded && e.day > today() - 30).reduce((t, e) => t + cashbackOf(e), 0);
  function rewardOf(event, gain, earned) {
    const st = streak(), counted = event.refunded ? 'none' : (event.counted || 'full');
    const badge = earned.find(e => e.key.startsWith('streak-')), task = earned.find(e => !e.key.startsWith('streak-'));
    const why = escapeHTML(RULE_TEXT[event.rule] || event.reason || '');
    if (counted === 'full' && gain > 0) return {cls: 'ok', icon: 'star', head: `+${gain} XP · серия ${st} ${dayWord(st)}`,
      text: badge ? `Новый бейдж «${escapeHTML(badge.sub.replace(/^Бейдж «|»$/g, ''))}»` : task ? `Задание «${escapeHTML(task.title)}» выполнено` : 'Опыт начислен'};
    if (counted === 'full') return {cls: 'ok', icon: 'check', head: `Серия продлена: ${st} ${dayWord(st)}`, text: 'Опыт за эту категорию сегодня уже получен. Новое задание — завтра.'};
    if (counted === 'streak') return {cls: 'part', icon: 'flash', head: `Серия продлена: ${st} ${dayWord(st)}`, text: `Опыт не начислен. ${why}`};
    return {cls: 'no', icon: 'shield', head: 'Не засчитано в серию и опыт', text: `${why} Деньги списаны как обычно — это касается только награды.`};
  }
  function pSuccess({event, gain, earned = []}, title) {
    if (state().simpleMode) return pSimpleSuccess(event, title);
    const r = rewardOf(event, gain, earned);
    const when = new Intl.DateTimeFormat('ru-RU', {hour: '2-digit', minute: '2-digit'}).format(new Date(event.ts || Date.now()));
    return `<section class="p-result">
      <div class="p-result-ok" aria-hidden="true">${ic('check')}</div>
      <h2 id="sheet-title">${title || 'Оплата прошла'}</h2>
      <p class="p-result-sum">−${fmt(event.amount)} ₽</p>
      <p class="p-result-where">${escapeHTML(event.partner || '')} · ${when}</p>
      ${cashbackOf(event) ? `<span class="p-result-cb">Кэшбэк +${fmt(cashbackOf(event))} ₽ · ${cashbackRate(event.category)}%</span>` : ''}
      <div class="p-reward ${r.cls}">
        <i class="p-reward-ic">${ic(r.icon)}</i>
        <div><small>Награда Сбер Улыбки</small><strong>${r.head}</strong><span>${r.text}</span></div>
      </div>
      ${r.cls === 'ok' && gain > 0 ? btn('claim', `Забрать +${gain} XP`, 'p-btn', `data-id="${gain}"`) : btn('close', 'Готово', 'p-btn')}
    </section>`;
  }


  /* ---------- История оплат: каждая оплата сохраняется (на сервере, если он подключён) ---------- */
  const paidEvents = () => state().events.filter(e => e.ts);
  function historySub() {
    const n = paidEvents().length, api = window.smileApi;
    return `${n} ${plural(n, 'оплата', 'оплаты', 'оплат')} · ${api?.session ? 'на сервере' : 'на устройстве'}`;
  }
  const verdictOf = e => e.refunded ? ['none', 'Возврат'] : e.counted === 'full' ? ['full', 'Засчитано'] : e.counted === 'streak' ? ['streak', 'Только серия'] : ['none', 'Не засчитано'];
  function dayTitle(d) {
    if (d === today()) return 'Сегодня';
    if (d === today() - 1) return 'Вчера';
    return new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'long', timeZone: 'UTC'}).format(new Date(d * 864e5));
  }
  function pHistory() {
    const list = paidEvents().slice().sort((a, b) => b.ts - a.ts), api = window.smileApi, simple = state().simpleMode;
    const month = list.filter(e => !e.refunded && e.day > today() - 30);
    const waiting = list.filter(e => !e.synced).length;
    const groups = [];
    for (const e of list) { const g = groups[groups.length - 1]; if (g && g.day === e.day) g.items.push(e); else groups.push({day: e.day, items: [e]}); }
    const time = ts => new Intl.DateTimeFormat('ru-RU', {hour: '2-digit', minute: '2-digit'}).format(new Date(ts));
    return `<section class="p-screen p-history">
      ${back()}
      <h1 class="p-title">История оплат</h1>
      <p class="p-sub">${api?.session ? (waiting ? `Сохраняется на сервере · ждут отправки: ${waiting}` : 'Сохраняется на сервере Сбер Улыбки') : 'Хранится на этом устройстве'}</p>
      <div class="p-hist-sum"><div><b>${fmt(month.reduce((t, e) => t + e.amount, 0))} ₽</b><small>за 30 дней</small></div><div><b>${month.length}</b><small>${plural(month.length, 'оплата', 'оплаты', 'оплат')} улыбкой</small></div></div>
      ${groups.length ? groups.map(g => `<h3 class="p-h3">${dayTitle(g.day)}</h3>` + g.items.map(e => {
        const [cls, text] = verdictOf(e);
        return prow({tone: cls === 'full' ? 'green' : cls === 'streak' ? 'yellow' : 'grey', icon: TASKS[e.category]?.icon || (e.category === 'utilities' ? 'bank' : 'card'), title: escapeHTML(e.partner),
          sub: `${time(e.ts)} · <span class="p-verdict ${cls}">${simple && cls === 'full' ? 'Оплачено' : text}</span>`, val: `−${fmt(e.amount)} ₽`}, {action: 'txdetail', id: e.id});
      }).join('')).join('') : '<p class="p-note">Оплат пока нет. Заплатите улыбкой — покупка появится здесь.</p>'}
    </section>`;
  }

  /* ---------- Простой режим для старшего поколения ----------
   * Не просто крупный шрифт: другая главная. Одна большая кнопка «Оплатить улыбкой», статус дня словами,
   * четыре плитки (история, где платить, прочитать вслух, позвонить в банк), без очков опыта и заданий. */
  function pSimpleHome() {
    const s = state(), st = streak();
    const paidToday = s.events.some(e => e.ts && !e.refunded && e.day === today() && e.counted !== 'none' && (e.member || 'me') === 'me');
    const last = paidEvents().sort((a, b) => b.ts - a.ts)[0];
    return `<section class="p-screen p-simple">
      <h1 class="p-simple-hello">${greeting()},<br>${firstName()}!</h1>
      <div class="p-simple-status ${paidToday ? 'ok' : ''}">
        <i class="p-simple-status-ic">${ic(paidToday ? 'check' : 'calendar')}</i>
        <strong>${paidToday ? 'Сегодня вы уже платили улыбкой' : 'Сегодня оплат улыбкой ещё не было'}</strong>
        <span>${st ? `Вы платите улыбкой ${st} ${dayWord(st)} подряд` : 'Заплатите улыбкой — начнётся серия'}</span>
      </div>
      ${btn('pay', `${ic('face')}<span>Оплатить улыбкой</span>`, 'p-simple-pay')}
      <div class="p-simple-cb"><small>Кэшбэк за 30 дней</small><b>${fmt(monthCashback())} ₽</b><span>Начисляется сам — ничего нажимать не нужно</span></div>
      <h3 class="p-simple-h">Где платить рядом</h3>
      ${catalog.partners.filter(p => p.id.startsWith('ykt-') && cashbackRate(p.category) > 1).slice(0, 3)
        .map(p => prow({tone: 'green', icon: TASKS[p.category]?.icon || 'pin', title: escapeHTML(p.name), sub: catalog.categories[p.category], val: `${cashbackRate(p.category)}%`}, {action: 'partner', id: p.id})).join('')}
      <a class="p-simple-map" href="#smilepay">${ic('map')}Показать все на карте</a>
      <div class="p-simple-tiles">
        <a class="p-simple-tile" href="#txs"><i class="p-ava green">${ic('doc')}</i><span>История оплат</span></a>
        <button class="p-simple-tile" data-action="speak"><i class="p-ava violet">${ic('headset')}</i><span>Прочитать вслух</span></button>
      </div>
      <a class="p-simple-call" href="tel:900"><i class="p-ava blue">${ic('call')}</i><span>Позвонить в банк: <b>900</b></span></a>
      ${last ? `<p class="p-simple-last">Последняя оплата: ${escapeHTML(last.partner)}, ${fmt(last.amount)} ₽</p>` : ''}
      ${btn('togglesimple', 'Перейти в обычный режим', 'p-simple-off')}
    </section>`;
  }
  function pSimpleSuccess(event, title) {
    const st = streak(), counted = event.refunded ? 'none' : (event.counted || 'full');
    const r = counted === 'none'
      ? {cls: 'no', icon: 'shield', head: 'В серию не засчитано', text: `${escapeHTML(RULE_TEXT[event.rule] || event.reason || '')} Деньги списаны как обычно.`}
      : {cls: 'ok', icon: 'check', head: 'Засчитано в серию', text: `Вы платите улыбкой ${st} ${dayWord(st)} подряд.`};
    return `<section class="p-result p-result-simple">
      <div class="p-result-ok" aria-hidden="true">${ic('check')}</div>
      <h2 id="sheet-title">${title || 'Оплата прошла'}</h2>
      <p class="p-result-sum">−${fmt(event.amount)} ₽</p>
      <p class="p-result-where">${escapeHTML(event.partner || '')}</p>
      ${cashbackOf(event) ? `<span class="p-result-cb">Кэшбэк +${fmt(cashbackOf(event))} ₽</span>` : ''}
      <div class="p-reward ${r.cls}"><i class="p-reward-ic">${ic(r.icon)}</i><div><strong>${r.head}</strong><span>${r.text}</span></div></div>
      ${btn('close', 'Хорошо', 'p-btn')}
    </section>`;
  }

  /* ---------- Рейтинг Якутска: общий для всех аккаунтов, с сервера, обновляется вживую ---------- */
  function pRanking() {
    const s = state(), lb = s.lb, api = window.smileApi;
    if (!api?.session || !lb) return `<section class="p-screen">${back()}<h1 class="p-title">Рейтинг Якутска</h1>
      <p class="p-sub">${api?.online ? (api.session ? 'Загружаем рейтинг…' : 'Войдите по номеру — и вы появитесь в рейтинге города') : 'Рейтинг работает с сервером: запустите npm start'}</p>
      ${api?.online && !api.session ? btn('serverlogin', 'Войти по номеру', 'p-btn') : ''}</section>`;
    const me = lb.me, tones = ['yellow', 'blue', 'pink', 'teal', 'orange', 'violet'];
    return `<section class="p-screen p-rank">
      ${back()}
      <h1 class="p-title">Рейтинг Якутска</h1>
      <p class="p-sub">Улыбки за 7 дней · обновляется вживую</p>
      ${me ? `<div class="p-rank-me"><small>Ваше место</small><b>${me.rank}</b><span>из ${lb.total} · ${me.smiles} ${plural(me.smiles, 'улыбка', 'улыбки', 'улыбок')} · серия ${me.streak} ${dayWord(me.streak)}</span></div>` : ''}
      <h3 class="p-h3">Лига улыбок</h3>
      ${lb.top.map(r => prow({tone: r.me ? 'green' : tones[r.rank % tones.length], icon: r.rank <= 3 ? 'trophy' : 'people', title: `${r.rank}. ${escapeHTML(r.name)}${r.me ? ' · вы' : ''}`,
        sub: `Серия ${r.streak} ${dayWord(r.streak)}${r.demo ? ' · демо' : ''}`, val: `${r.smiles}`}, {cls: r.me ? 'me' : ''})).join('')}
      <p class="p-note">Очки — оплаты улыбкой за неделю, прошедшие антифрод на сервере. Покупки дешевле 100 ₽ и дробление чека в рейтинг не идут.</p>
      ${prow({tone: 'violet', icon: 'shield', title: 'Надёжный гражданин', sub: 'Уровень «Айсберг» или серия 14 дней'}, {action: 'privilege', id: 'citizen', chevron: true})}
    </section>`;
  }

  /* ---------- Понятно с первого захода ---------- */
  // Чек-лист «Первые шаги» на главной: шаги отмечаются сами, когда человек их делает.
  function starterSteps() {
    const s = state(), seen = s.seen || {}, paid = s.events.some(e => e.ts && (e.member || 'me') === 'me');
    return [['Пройти биометрию', true, ''], ['Посмотреть, где платить улыбкой', !!seen.smilepay, 'href:smilepay'],
      ['Оплатить улыбкой на кассе', paid, 'action:pay'], ['Узнать свой уровень и опыт', !!seen.level, 'action:level'],
      ['Найти себя в рейтинге Якутска', !!seen.ranking, 'href:ranking']];
  }
  function pStarter() {
    const s = state(); if (s.starterHidden || s.simpleMode) return '';
    const steps = starterSteps(), done = steps.filter(x => x[1]).length;
    if (done === steps.length) return '';
    return `<button class="p-start-mini" data-action="starter"><span><strong>Первые шаги</strong><small>${done} из ${steps.length}</small></span><i class="p-start-bar"><em style="width:${Math.round(done * 100 / steps.length)}%"></em></i>${ic('chev-right', 'p-chev')}</button>`;
  }
  function starterList() {
    const steps = starterSteps(), done = steps.filter(x => x[1]).length;
    return `<div class="p-start"><i class="p-start-bar"><em style="width:${Math.round(done * 100 / steps.length)}%"></em></i>
      ${steps.map(([t, ok, target]) => {
        const inner = `<i class="p-start-check${ok ? ' on' : ''}">${ok ? ic('check') : ''}</i><span>${t}</span>${ok ? '' : ic('chev-right', 'p-chev')}`;
        if (ok || !target) return `<div class="p-start-row done">${inner}</div>`;
        const [k, v] = target.split(':');
        return k === 'href' ? `<a class="p-start-row" href="#${v}">${inner}</a>` : `<button class="p-start-row" data-action="${v}">${inner}</button>`;
      }).join('')}
      ${btn('help', 'Как это работает', 'p-start-link')}${btn('starterhide', 'Скрыть с главной', 'p-start-link muted')}
    </div>`;
  }
  // Тур «Как это работает»: три карточки при первом входе, потом — из профиля и «Первых шагов».
  const TOUR = [
    {icon: 'face', tone: 'green', title: 'Платите улыбкой', text: 'На кассе выберите оплату улыбкой и посмотрите в камеру терминала. Карта и телефон не нужны.', note: 'Где принимают — вкладка «Улыбка», там карта точек.'},
    {icon: 'flash', tone: 'yellow', title: 'Копите опыт и серию', text: 'Каждая оплата — это опыт (XP) и ещё один день серии. Задания дня дают больше опыта, бейджи — за 3, 7, 14 и 30 дней подряд.', note: 'Пропустили день — заморозка сохранит серию.'},
    {icon: 'trophy', tone: 'violet', title: 'Получайте пользу', text: 'Кэшбэк улыбкой до 10% вместо 1% картой, рейтинг Якутска и привилегии: рассрочка 0%, быстрая поддержка, госбонусы.', note: 'Антифрод следит, чтобы награды были честными.'}
  ];
  function tour(i = 0) {
    const t = TOUR[i] || TOUR[0], last = i >= TOUR.length - 1;
    return `<section class="p-tour">
      <div class="p-tour-art"><i class="p-ava ${t.tone}">${ic(t.icon)}</i></div>
      <small class="p-tour-step">Шаг ${i + 1} из ${TOUR.length}</small>
      <h2 id="sheet-title">${t.title}</h2>
      <p>${t.text}</p><p class="p-tour-note">${t.note}</p>
      <div class="p-tour-dots">${TOUR.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('')}</div>
      ${last ? btn('tourdone', 'Начать', 'p-btn') : btn('tournext', 'Далее', 'p-btn', `data-id="${i + 1}"`)}
      ${last ? '' : btn('tourdone', 'Пропустить', 'p-link')}
    </section>`;
  }

  /* ---------- Карта (центральная вкладка): 3D-карта Якутска со всеми точками, как в Blink ---------- */
  const MAP_KIND = {coffee: ['coffee', '#5FD8D0'], groceries: ['bag', '#FFCB52'], pharmacy: ['health', '#F4A9DD'], food: ['food', '#FF9B62'],
    transport: ['bus', '#B9A2F4'], fuel: ['gas', '#8ED3FF'], education: ['book', '#D9F75B'], gos: ['doc', '#00E55B'], office: ['bank', '#21A038'], museum: ['star', '#C9B6FF']};
  const MAP_KIND_NAME = {gos: 'Госуслуги и ЖКХ', office: 'Сбер', museum: 'Музей'};
  const MAP_FILTERS = [['all', 'Все точки'], ['smile', 'Терминалы улыбки'], ['coffee', 'Кофейни'], ['groceries', 'Продукты'], ['pharmacy', 'Аптеки'], ['food', 'Кафе'], ['fuel', 'АЗС'], ['gos', 'Госуслуги и ЖКХ'], ['museum', 'Музеи']];
  function mapPoints() {
    const bonus = catalog.smileBonus || 0;
    const pay = catalog.partners.filter(p => p.id.startsWith('ykt-')).map(p => { const rate = cashbackRate(p.category); return {...p, kind: p.category, pay: true, rate, total: rate + (p.smile ? bonus : 0)}; });
    return [...pay, ...(catalog.places || []).map(p => ({...p, pay: false}))];
  }
  const mapFiltered = f => mapPoints().filter(p => f === 'all' || (f === 'smile' ? p.smile : p.kind === f));
  function mapMarker(p, count) {
    const [icon, color] = MAP_KIND[p.kind] || ['pin', '#ffffff'];
    const badge = p.pay ? `+${p.total}%` : {gos: 'ЖКХ', office: 'Сбер', museum: 'музей'}[p.kind] || '';
    return `<span class="mk-b" style="--mk:${color}">${ic(icon)}</span>${badge ? `<b class="mk-badge">${badge}</b>` : ''}${p.smile ? `<i class="mk-smile">${ic('face')}</i>` : ''}${count ? `<i class="mk-count">${count}</i>` : ''}`;
  }
  function pMap() {
    const s = state(), f = filters.map || 'all', fl = MAP_FILTERS.find(x => x[0] === f) || MAP_FILTERS[0];
    const smileCount = mapPoints().filter(p => p.smile).length;
    return `<section class="p-mapx">
      <div id="big-map" class="mx-map" aria-label="Карта Якутска: где платить улыбкой"></div>
      <div class="mx-head">
        <h1>Центральный<br>округ</h1>
        <div class="mx-chips"><span class="mx-chip" id="map-temp">${ic('sun')} ${s.weatherC ?? '−30'} °C</span>
          ${f === 'all' ? `<span class="mx-chip">${ic('face')} ${smileCount} терминалов улыбки · +${catalog.smileBonus}%</span>` : `<span class="mx-chip on">${fl[1]}</span>`}</div>
      </div>
      <div class="mx-btns">
        ${btn('maplayer', ic('map'), 'mx-btn', 'aria-label="Спутник или улицы"')}
        ${btn('mapfilter', ic('filter'), 'mx-btn', `aria-label="Фильтр: ${fl[1]}"`)}
        ${btn('maplist', ic('tasks'), 'mx-btn', 'aria-label="Точки списком"')}
        ${btn('privall', ic('shield'), 'mx-btn', 'aria-label="Привилегии"')}
      </div>
      ${btn('maplocate', ic('pin'), 'mx-btn mx-locate', 'aria-label="Где я"')}
      ${btn('pay', `${ic('face')}<span>Оплатить улыбкой</span>`, 'mx-pay')}
    </section>`;
  }
  function mapListSheet(f) {
    return mapFiltered(f).sort((a, b) => Number(b.pay) - Number(a.pay) || (b.total || 0) - (a.total || 0)).map(p => {
      const [icon] = MAP_KIND[p.kind] || ['pin'];
      return prow({tone: p.smile ? 'green' : p.pay ? 'teal' : 'violet', icon, title: escapeHTML(p.name),
        sub: p.pay ? `${catalog.categories[p.category]}${p.smile ? ' · терминал улыбки' : ''}` : MAP_KIND_NAME[p.kind], val: p.pay ? `${p.total}%` : ''}, {action: 'mappoint', id: p.id, chevron: !p.pay});
    }).join('');
  }
  function mapPointSheet(id, count) {
    const p = mapPoints().find(x => x.id === id); if (!p) return '';
    const [icon, color] = MAP_KIND[p.kind] || ['pin', '#ffffff'];
    const head = `<div class="mx-card-head"><span class="mk-b" style="--mk:${color}">${ic(icon)}</span><div><h2 id="sheet-title">${escapeHTML(p.name)}</h2><small>${p.pay ? catalog.categories[p.category] : MAP_KIND_NAME[p.kind]}</small></div></div>`;
    if (!p.pay) return head + `<p class="mx-note">${escapeHTML(p.note || 'Билет можно оплатить улыбкой — визит засчитается в серию.')}</p>` +
      (p.kind === 'gos' ? btn('gosall', 'Оплатить улыбкой', 'p-btn') : p.kind === 'office' ? btn('privall', 'Привилегии Smile Pay', 'p-btn') : btn('close', 'Понятно', 'p-btn'));
    return head + `<div class="mx-rates"><div class="on"><b>${p.total}%</b><small>улыбкой</small></div><div><b>1%</b><small>картой</small></div></div>
      ${p.smile ? `<p class="mx-smile">${ic('face')} Терминал улыбки: +${catalog.smileBonus}% кэшбэка сверху</p>` : `<p class="mx-note">В терминалах улыбки кэшбэк выше на ${catalog.smileBonus}%.</p>`}
      ${count ? `<p class="mx-note">Сегодня здесь улыбнулись ${count} ${plural(count, 'раз', 'раза', 'раз')}</p>` : ''}
      ${btn('paystore', 'Оплатить улыбкой здесь', 'p-btn', `data-id="${p.id}"`)}`;
  }

  function tabbar(page) {
    const tabs = state().simpleMode ? [['home', 'Главная', 'home'], ['txs', 'История', 'doc'], ['profile', 'Ещё', 'more']]
      : [['home', 'Главная', 'home'], ['quests', 'Задания', 'tasks'], ['map', 'Карта', 'pin'], ['collection', 'Бейджи', 'badge'], ['profile', 'Ещё', 'more']];
    const current = {smilepay: 'map', ranking: 'quests', streak: 'home', freeze: 'home', frozen: 'home', task: 'quests', txs: state().simpleMode ? 'txs' : 'profile'}[page] || page;
    return `<nav class="fx-tabbar" aria-label="Разделы Сбер Улыбки">${tabs.map(([id, label, icon]) => `<a href="#${id}"${current === id ? ' class="active" aria-current="page"' : ''}>${ic(icon)}<span>${label}</span></a>`).join('')}</nav>`;
  }

  function view(page, extra) {
    const pages = {welcome: pWelcome, phone: () => pPhone(extra || ''), home: state().simpleMode ? pSimpleHome : pHome, txs: pHistory, map: pMap, quests: pQuests, smilepay: pSmilePay, collection: pBadges,
      profile: pProfile, ranking: pRanking, streak: pStreak, freeze: pFreeze, frozen: pFrozen, task: () => pTask(extra)};
    return (pages[page] || pHome)();
  }
  const BADGE_INFO = ['Первая оплата улыбкой в городе.', 'Серия из 7 дней с оплатой улыбкой. +250 XP.', 'Оплата улыбкой в кофейне-партнёре.', 'Оплаты улыбкой в 5 разных местах города.', 'Серия из 3 дней подряд. +100 XP.', 'Серия из 14 дней подряд. +500 XP и новый лёд.'];
  return {view, tabbar, tour, mapFiltered, mapMarker, mapListSheet, mapPointSheet, MAP_FILTERS, starterList, gosList, privList, phoneText, success: pSuccess, privilege, cashbackSheet, cashbackChosen, settingsSheet, levelSheet, asterisk, ic, row,
    sticker, awards, filters, balance: xp, xp, name, days, streak, levelName, fmt, freezesLeft, ledger, TASKS, TASK_INFO, BADGE_INFO, cashbackRate};
};

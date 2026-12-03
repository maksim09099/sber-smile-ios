/* Сбер Улыбка — экраны мини-приложения. Правила наград и кэшбэка — rewards.js (общие с сервером),
 * здесь только вид: закреплённый заголовок, содержимое, нижнее меню. */
window.makeSmileScreens = function makeSmileScreens({getState, today, goalDays, goalDone, duoDone, btn, escapeHTML, features, catalog, rewards: R}) {
  const state = getState;
  const {plural, dayWord, fmtRate} = R;
  const fmt = n => new Intl.NumberFormat('ru-RU').format(n);

  /* ---------- Иконки (линейные) ---------- */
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

  /* ---------- Прогресс (правила — rewards.js) ---------- */
  const opts = () => ({duoDone: duoDone()});
  const streak = (best = false) => best ? R.bestStreak(state(), today()) : R.streak(state(), today());
  const ledger = () => R.ledger(state(), today(), opts());
  const xp = () => R.xp(state(), today(), opts());
  const levelIndex = () => R.levelIndex(xp());
  const levelName = () => R.LEVELS[levelIndex()].name;
  const freezesLeft = () => R.freezesLeft(state(), today());
  const name = () => escapeHTML(state().nickname || 'Клиент');
  const firstName = () => escapeHTML((state().nickname || '').split(' ')[0]);
  const filters = {quest: 'today', map: 'all', rank: 'me', city: ''};
  const cashbackChosen = () => R.chosen(state(), today());
  const partnerRate = p => R.rate(state(), today(), p.category, {smile: !!p.smile, smileBonus: catalog.smileBonus}, opts());
  const partnerParts = p => R.rateParts(state(), today(), p.category, {smile: !!p.smile, smileBonus: catalog.smileBonus}, opts());
  const paidEvents = () => state().events.filter(e => e.ts);
  const partners = () => catalog.partners.filter(p => p.id.startsWith('ykt-'));

  /* ---------- Компоненты ---------- */
  const art = (file, cls = '', alt = '') => `<img class="p-art ${cls}" src="art/${file}" alt="${alt}"${alt ? '' : ' aria-hidden="true"'} draggable="false">`;
  const mascot = (cls = '') => art('mascot-pay.svg', 'p-mascot ' + cls);
  const badgeArt = (id, cls = '') => art(`badge-${id}.webp`, 'p-sticker ' + cls);
  const bar = (pct, cls = '') => `<i class="p-bar ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><em style="width:${Math.max(0, Math.min(100, pct))}%"></em></i>`;
  // Закреплённый заголовок: остаётся на месте при прокрутке, чтобы было понятно, в каком разделе человек.
  function page(title, inner, {back = false, right = '', under = '', cls = ''} = {}) {
    return `<section class="p-screen ${cls}"><div class="p-sticky"><header class="p-top">${back ? btn(back === true ? 'back' : back, ic('arrow-left'), 'p-back', `aria-label="${back === 'gobank' ? 'В СберБанк Онлайн' : 'Назад'}"`) : ''}<h1>${title}</h1>${right}</header>${under}</div><div class="p-body">${inner}</div></section>`;
  }
  const dock = inner => `<div class="p-dock">${inner}</div>`;
  const pbtn = (action, label, extra = '', cls = '') => btn(action, label, 'p-btn ' + cls, extra);
  const h3 = (text, link = '') => `<div class="p-h"><h2>${text}</h2>${link}</div>`;
  const more = (label, href) => `<a class="p-more" href="#${href}">${label}</a>`;
  function prow(r, {href = '', action = '', id = '', chevron = false, cls = ''} = {}) {
    const inner = `<i class="p-ava ${r.tone || 'green'}">${ic(r.icon || 'star')}</i><span class="p-row-main"><strong>${r.title}</strong>${r.sub ? `<small>${r.sub}</small>` : ''}</span>${r.val ? `<span class="p-row-val">${r.val}</span>` : ''}${chevron ? ic('chev-right', 'p-chev') : ''}`;
    if (href) return `<a class="p-row ${cls}" href="#${href}">${inner}</a>`;
    if (action) return `<button class="p-row ${cls}" data-action="${action}"${id ? ` data-id="${id}"` : ''}>${inner}</button>`;
    return `<div class="p-row ${cls}">${inner}</div>`;
  }
  const row = r => prow(r, r);
  const list = inner => `<div class="p-list">${inner}</div>`;
  const greeting = () => { const h = new Date().getHours(); return h < 6 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'; };

  /* ---------- Знакомство: 4 экрана до входа. Одна мысль — одна картинка ---------- */
  const week = n => `<span class="o-week">${'ПВСЧПСВ'.split('').map((d, i) => `<b class="${i < n ? 'on' : ''}">${i < n ? ic('check') : d}</b>`).join('')}</span>`;
  const ONBOARDING = [
    {title: 'Платите улыбкой', text: 'Без карты и телефона. Кэшбэк до 10% вместо 1% картой.',
      art: () => `<div class="o-pay">${mascot()}<div class="o-bars"><span><b>Улыбкой</b><i class="on"><em style="width:100%"></em></i><strong>10%</strong></span><span><b>Картой</b><i><em style="width:10%"></em></i><strong>1%</strong></span></div></div>`},
    {title: 'Задания открывают услуги', text: 'Покупка даёт опыт, опыт — уровень, уровень — привилегии банка.',
      art: () => `<div class="o-chain"><span>${badgeArt('coffee')}<small>Кофе улыбкой</small></span>${ic('chev-down')}<span class="o-pill">+80 XP</span>${ic('chev-down')}<span class="o-card"><b>Уровень 3</b><small>Рассрочка 0%</small></span></div>`},
    {title: 'Серия растит кэшбэк', text: 'Бейдж за 7 дней: +1% к кэшбэку и заморозка на случай пропуска.',
      art: () => `<div class="o-streak">${badgeArt('bolt', 'big')}${week(7)}<span class="o-pill">+1% к кэшбэку</span></div>`},
    {title: 'Город соревнуется', text: 'Поднимайтесь в рейтинге Якутска — топ-3 недели получает призы.',
      art: () => `<div class="o-podium"><span class="s2"><b>2</b><small>+200 XP</small></span><span class="s1">${badgeArt('podium')}<b>1</b><small>Кэшбэк 10%<br>на неделю</small></span><span class="s3"><b>3</b><small>+100 XP</small></span></div>`}
  ];
  function onboarding(i, {sheet = false} = {}) {
    const s = ONBOARDING[i] || ONBOARDING[0], last = i >= ONBOARDING.length - 1;
    const next = last ? (sheet ? btn('close', 'Понятно', 'p-btn') : btn('onbdone', 'Начать', 'p-btn')) : btn(sheet ? 'tournext' : 'onbnext', 'Далее', 'p-btn', `data-id="${i + 1}"`);
    return `<section class="o-slide${sheet ? ' in-sheet' : ''}">
      <div class="o-art">${s.art()}</div>
      <div class="o-copy"><h1${sheet ? ' id="sheet-title"' : ''}>${s.title}</h1><p>${s.text}</p></div>
      <div class="o-dots" aria-label="Шаг ${i + 1} из ${ONBOARDING.length}">${ONBOARDING.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('')}</div>
      ${next}${sheet ? '' : last ? '<span class="p-link" aria-hidden="true"></span>' : btn('onbdone', 'Пропустить', 'p-link')}
    </section>`;
  }
  const tour = i => onboarding(i, {sheet: true});
  let onbStep = 0;
  function pWelcome() {
    if (!state().onboarded) return onboarding(onbStep);
    return `<section class="p-welcome">
      <div class="p-welcome-art">${mascot()}</div>
      <h1>Сбер Улыбка</h1><p>Оплата улыбкой внутри СберБанк Онлайн</p>
      <a class="p-btn" href="#phone">Войти через Сбер ID</a>
      ${btn('existing', 'Войти улыбкой', 'p-btn p-btn-light')}
      ${btn('help', 'Как это работает', 'p-link')}
      <button class="p-lang" data-action="lang"><span class="fx-flag" aria-hidden="true"></span>Русский${ic('chev-down')}</button>
    </section>`;
  }

  const phoneText = digits => {
    const d = digits.padEnd(0);
    const parts = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)];
    return [parts[0], parts[1] && ' ' + parts[1], parts[2] && '-' + parts[2], parts[3] && '-' + parts[3]].filter(Boolean).join('');
  };
  const keypadKeys = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['', ''], ['0', ''], ['del', '']];

  function pPhone(digits = '') {
    return page('Вход', `<div class="p-field"><small>Номер телефона</small><b>+7 <span id="phone-digits"${digits ? '' : ' class="demo"'}>${digits ? phoneText(digits) : '900 000-00-00'}</span><i class="fx-caret"></i></b></div>
      <small class="p-hint" id="phone-hint">${digits ? (digits.length === 10 ? 'Номер введён' : 'Введите 10 цифр') : 'Введите номер или нажмите «Продолжить»'}</small>
      ${pbtn('phonenext', 'Продолжить', digits && digits.length !== 10 ? 'disabled' : '')}
      <p class="p-legal">Продолжая, вы принимаете условия сервиса и обработки данных.</p>
      <div class="p-keypad" role="group" aria-label="Цифровая клавиатура">${keypadKeys.map(([k, letters]) => !k ? '<span></span>' : k === 'del' ? btn('phonedel', ic('backspace'), 'p-key', 'aria-label="Стереть"') : btn('phonekey', `${k}${letters ? `<small>${letters}</small>` : ''}`, 'p-key', `data-id="${k}"`)).join('')}</div>`,
    {back: true, cls: 'p-phone'});
  }

  /* ---------- Главная: выгода → следующая награда → задания ---------- */
  const bell = () => `<button class="p-bell" data-action="updates" aria-label="Уведомления">${ic('bell')}${state().unread ? `<b>${Math.min(99, state().unread)}</b>` : ''}</button>`;
  function benefitCard() {
    const s = state(), sum = R.cashbackTotal(s, today()), card = R.cardTotal(s, today());
    if (!sum) return `<button class="p-benefit" data-action="benefit"><small>Кэшбэк улыбкой</small><strong>до ${R.MAX_RATE}%</strong><span>Картой — ${R.CARD_RATE}%. ${paidEvents().length ? 'Начислим за следующую оплату.' : 'Заплатите улыбкой первый раз.'}</span></button>`;
    return `<button class="p-benefit" data-action="benefit"><small>Кэшбэк улыбкой за 30 дней</small><strong>${fmt(sum)} ₽</strong>
      <span class="p-vs"><i style="width:100%"></i><em>улыбкой</em></span><span class="p-vs low"><i style="width:${sum ? Math.max(4, Math.min(100, Math.round(card * 100 / sum))) : 4}%"></i><em>картой за те же покупки ${fmt(card)} ₽</em></span></button>`;
  }
  function nextCard(n = R.next(state(), today(), opts())[0]) {
    if (!n) return '';
    const inner = `${badgeArt(n.art)}<span><small>Следующая награда</small><strong>${n.title}</strong>${bar(n.pct)}<span class="p-next-row"><b>${n.leftText}</b><em>${n.gives}</em></span></span>`;
    return n.action ? `<button class="p-next" data-action="${n.action}">${inner}</button>` : `<a class="p-next" href="#${n.href}">${inner}</a>`;
  }
  function taskRow(key) {
    const t = key === 'weekly' ? R.WEEKLY : R.TASKS[key], done = R.taskDone(state(), today(), key), w = Math.min(R.weekCount(state(), today()), 3);
    const best = key === 'weekly' ? null : Math.max(0, ...partners().filter(p => p.category === key).map(partnerRate));
    return prow({tone: t.tone, icon: done ? 'check' : t.icon, title: t.title, sub: done ? 'Выполнено' : key === 'weekly' ? `${w} из 3` : best ? `Кэшбэк до ${fmtRate(best)}%` : 'Подтверждение улыбкой', val: `+${t.xp} XP`}, {action: 'task', id: key, cls: done ? 'done' : ''});
  }
  // Серия прервалась: спокойная подсказка, что делать. Если пропущен один день и есть лёд — можно вернуть.
  function missedCard() {
    const lost = R.lostStreak(state(), today());
    if (!lost || state().lostSeen === today()) return '';
    const days = R.markedDays(state(), today()), restore = freezesLeft() > 0 && days.has(today() - 2) && !days.has(today() - 1);
    return `<div class="p-miss"><strong>Серия ${lost} ${dayWord(lost)} прервалась</strong><span>${restore ? 'Вчера не было оплаты. Заморозка вернёт серию.' : 'Заплатите сегодня — начнётся новая.'}</span><div>${restore ? btn('freezerestore', 'Вернуть серию', 'p-mini') : ''}${btn('misshide', 'Понятно', 'p-mini light')}</div></div>`;
  }
  // Пауза 3+ дня: личное предложение по любимой категории.
  function offerRow() {
    const s = state(), p = s.pauseOffer?.day === today() && features.daysSinceSmile(s.events, today()) >= 3 ? s.pauseOffer : null, o = p && catalog.offers.find(x => x.id === p.offerId);
    return o ? list(prow({tone: 'orange', icon: 'gift', title: 'Давно не виделись', sub: escapeHTML(o.title)}, {action: 'pauseoffer', chevron: true})) : '';
  }
  function rankRow() {
    const lb = state().lb, me = lb?.me;
    return prow({tone: 'violet', icon: 'trophy', title: 'Рейтинг Якутска', sub: !me ? 'Топ-3 недели получает призы' : me.rank <= 3 ? `Приз ваш — удержите место` : `До топ-3 — ${lb.toTop3} ${plural(lb.toTop3, 'улыбка', 'улыбки', 'улыбок')}`, val: me ? `${me.rank} место` : ''}, {href: 'ranking', chevron: !me});
  }
  function pHome() {
    const st = streak(), i = levelIndex(), points = xp(), nx = R.LEVELS[i + 1];
    const pct = nx ? Math.round((points - R.LEVELS[i].at) * 100 / (nx.at - R.LEVELS[i].at)) : 100, boost = R.streakBonus(st);
    return page(firstName() ? `${greeting()}, ${firstName()}` : greeting(), `
      ${pStarter()}${missedCard()}${offerRow()}
      ${benefitCard()}
      <div class="p-duo">
        <a class="p-tile" href="#streak"><small>Серия</small><strong>${st} ${dayWord(st)}</strong><span>${boost ? `+${fmtRate(boost)}% к кэшбэку` : 'Прибавка с 3 дней'}</span></a>
        <button class="p-tile" data-action="level"><small>Уровень ${i + 1}</small><strong>${R.LEVELS[i].name}</strong>${bar(pct)}</button>
      </div>
      ${nextCard()}
      ${h3('Сегодня', more('Все задания', 'quests'))}
      ${list(R.DAILY.map(taskRow).join(''))}
      ${list(rankRow())}`, {back: 'gobank', right: bell(), cls: 'p-home has-dock'}) + dock(`<a class="p-btn" href="#map">${ic('pin')}Где платить улыбкой</a>`);
  }
  // Откуда берётся кэшбэк — по частям.
  function benefitSheet() {
    const best = partners().map(p => ({p, r: partnerRate(p)})).sort((a, b) => b.r - a.r)[0];
    const parts = partnerParts(best.p);
    return `<h2 id="sheet-title">Откуда кэшбэк</h2><p class="p-lead">${escapeHTML(best.p.name)} — ${fmtRate(best.r)}%</p>
      <div class="p-parts">${parts.map(([t, v]) => `<div><span>${t}</span><b>+${fmtRate(v)}%</b></div>`).join('')}<div class="sum"><span>Улыбкой</span><b>${fmtRate(best.r)}%</b></div><div class="crd"><span>Картой</span><b>${R.CARD_RATE}%</b></div></div>
      <p class="p-note">Максимум ${R.MAX_RATE}%.</p>
      ${btn('cashback', 'Выбрать категории месяца', 'p-btn')}`;
  }

  /* ---------- Задания ---------- */
  function pQuests() {
    const s = state(), mode = filters.quest, bonus = (s.bonusDays || []).includes(today()), miss = R.missed(s, today());
    const chosen = cashbackChosen().map(c => R.cashbackOptions(today()).find(o => o[0] === c)?.[1]).filter(Boolean);
    const seg = `<div class="p-seg" role="tablist">${[['today', 'Сегодня'], ['week', 'Неделя']].map(([id, t]) => btn('questmode', t, mode === id ? 'on' : '', `data-id="${id}" role="tab" aria-selected="${mode === id}"`)).join('')}</div>`;
    const todayList = list(Object.keys(R.TASKS).map(taskRow).join('')) +
      list(prow({tone: 'green', icon: bonus ? 'check' : 'gift', title: 'Бонус дня', sub: bonus ? 'Получен, следующий завтра' : 'Просто за вход', val: '+10 XP'}, {action: 'dailybonus', cls: bonus ? 'done' : ''})) +
      (miss.length ? h3('Вчера пропущено') + list(miss.map(m => prow({tone: 'miss', icon: R.TASKS[m.key].icon, title: m.title, sub: 'Не выполнено', val: `${m.xp} XP`}, {cls: 'missed'})).join('')) : '');
    const weekList = list(taskRow('weekly') +
      prow({tone: 'green', icon: 'target', title: 'Личная цель', sub: s.goal ? `${goalDays()} из ${s.goal.target} дн.${goalDone() ? ' · выполнена' : ''}` : 'Выберите привычную покупку', val: '+150 XP'}, {action: 'goal'}) +
      prow({tone: 'pink', icon: 'people', title: 'Вместе теплее', sub: 'Заплатите улыбкой вместе с другом', val: '+100 XP'}, {action: 'duo'}) +
      prow({tone: 'blue', icon: s.gamesWon ? 'check' : 'game', title: 'Северные пары', sub: s.gamesWon ? 'Выполнено · можно сыграть ещё' : 'Мини-игра после трёх дней оплат', val: '+50 XP'}, {action: 'gameinfo', cls: s.gamesWon ? 'done' : ''}));
    return page('Задания', `${nextCard()}${mode === 'today' ? todayList : weekList}
      ${h3('Кэшбэк месяца')}${list(prow({tone: 'orange', icon: 'percent', title: '4 категории на выбор', sub: escapeHTML(chosen.join(', ')), val: ''}, {action: 'cashback', chevron: true}))}`, {under: seg});
  }
  // Где выполнить задание: три места с лучшим кэшбэком; «3 оплаты за неделю» — любые терминалы улыбки.
  const taskWhere = k => partners().filter(p => k === 'weekly' ? p.smile : p.category === k).sort((a, b) => partnerRate(b) - partnerRate(a)).slice(0, 3);
  const taskPlacesSheet = k => `<p class="p-note">Задание «${(k === 'weekly' ? R.WEEKLY : R.TASKS[k]).title}». Выберите место — покажем на карте. На кассе выберите оплату улыбкой и посмотрите в терминал.</p>`
    + list(taskWhere(k).map(p => partnerRow(p, 'mappoint')).join(''));
  function pTask(key) {
    const k = key === 'weekly' || R.TASKS[key] ? key : 'coffee', t = k === 'weekly' ? R.WEEKLY : R.TASKS[k], done = R.taskDone(state(), today(), k), w = Math.min(R.weekCount(state(), today()), 3);
    const where = taskWhere(k);
    const n = R.next(state(), today(), opts())[0];
    return page('Задание', `<div class="p-taskhead"><i class="p-ava ${t.tone} big">${ic(done ? 'check' : t.icon)}</i><h2>${t.title}</h2><b class="p-gain">+${t.xp} XP</b></div>
      ${k === 'weekly' ? bar(Math.round(w * 100 / 3)) + `<p class="p-note">${w} из 3 оплат на этой неделе</p>` : ''}
      ${done ? `<p class="p-ok">Выполнено. Следующее — ${k === 'weekly' ? 'на новой неделе' : 'завтра'}.</p>` : `<p class="p-lead">${k === 'utilities' ? 'Оплатите ЖКХ или налог и подтвердите улыбкой.' : k === 'transport' ? 'Оплатите поездку улыбкой, сумма любая.' : 'Оплатите улыбкой от 100 ₽.'}</p>`}
      ${n && !done ? `<p class="p-note">Ближайшая награда — ${n.title}: ${n.leftText[0].toLowerCase()}${n.leftText.slice(1)}</p>` : ''}
      ${where.length ? h3('Где выполнить') + list(where.map(p => partnerRow(p, 'taskplace')).join('')) : ''}
      ${done ? '<a class="p-btn p-btn-light" href="#quests">К заданиям</a>' : k === 'utilities' ? pbtn('gosall', 'Приступить к заданию') : btn('paytask', 'Приступить к заданию', 'p-btn', `data-id="${k}"`)}`, {back: true});
  }
  const partnerRow = (p, action = 'partner') => prow({tone: R.TASKS[p.category]?.tone || 'green', icon: R.TASKS[p.category]?.icon || 'book', title: escapeHTML(p.name), sub: `${catalog.categories[p.category]}${p.smile ? ' · терминал улыбки' : ''}`, val: `${fmtRate(partnerRate(p))}%`}, {action, id: p.id});

  /* ---------- Оплата ---------- */
  function pSmilePay() {
    const lv = levelIndex();
    return page('Оплата улыбкой', `<button class="p-bigface" data-action="pay" aria-label="Оплатить улыбкой">${mascot()}</button>
      ${pbtn('pay', 'Оплатить улыбкой')}
      ${h3('Где платить', more('На карте', 'map'))}
      <div id="live-map" class="p-map" aria-label="Карта терминалов с оплатой улыбкой, Якутск"></div>
      ${list(partners().sort((a, b) => partnerRate(b) - partnerRate(a)).slice(0, 4).map(p => partnerRow(p)).join(''))}
      ${h3('Ещё улыбкой')}
      ${list(prow({tone: 'green', icon: 'bank', title: 'Госуслуги и ЖКХ', sub: 'Подтверждение вместо СМС'}, {action: 'gosall', chevron: true}) +
        prow({tone: 'blue', icon: 'shield', title: 'Привилегии', sub: `Открыто ${PRIVILEGES.filter(p => lv >= p[6]).length} из ${PRIVILEGES.length}`}, {action: 'privall', chevron: true}))}`, {back: true});
  }
  // Ждём оплату с терминала: результат приходит с сервера сам.
  function payWait({status, partner}) {
    const p = partner && catalog.partners.find(x => x.id === partner);
    const text = {wait: ['Ждём оплату', 'На кассе выберите оплату улыбкой и посмотрите в камеру терминала.'], offline: ['Нет связи с сервером', 'Оплата на кассе пройдёт как обычно. Результат появится, когда вернётся связь.'], login: ['Нужен вход', 'Войдите по номеру, чтобы оплаты засчитывались.']}[status];
    return `<section class="p-wait ${status}"${p ? ` data-partner="${p.id}"` : ''}>${mascot()}
      <h2 id="sheet-title">Посмотрите в терминал</h2><p>${text[1]}</p>
      ${p ? `<div class="p-wait-at"><strong>${escapeHTML(p.name)}</strong><span>кэшбэк ${fmtRate(partnerRate(p))}%</span></div>` : ''}
      <span class="p-live" role="status"><i></i>${text[0]}</span>
      ${status === 'login' ? btn('serverlogin', 'Войти по номеру', 'p-btn') : status === 'offline' ? btn('payretry', 'Проверить связь', 'p-btn') : btn('map', 'Где платить рядом', 'p-btn p-btn-light')}</section>`;
  }
  const RULE_TEXT = {
    min_amount: 'Покупка меньше 100 ₽ продлевает серию, но не даёт опыт.',
    split_purchase: 'Две оплаты в одной точке за 10 минут считаются одной.',
    daily_cap: 'Сегодня уже 5 зачётных оплат — это предел.',
    velocity: 'Оплаты в разных городах слишком быстро. Награда на проверке.',
    family_card: 'Этой картой сегодня уже платили в семье.',
    refund: 'Покупка возвращена, награда отменена.'
  };
  // Результат: сначала деньги (прошла ли оплата), потом отдельно — что она дала.
  function success({payment: e, gain = 0, earned = []}) {
    const simple = state().simpleMode, counted = e.refunded ? 'none' : (e.counted || 'full'), st = streak();
    const badge = earned.find(x => x.art), task = earned.find(x => R.TASKS[x.key] || x.key === 'weekly'), n = R.next(state(), today(), opts())[0];
    const who = e.member && e.member !== 'me' ? (state().family || []).find(m => m.id === e.member)?.name : '';
    const when = new Intl.DateTimeFormat('ru-RU', {hour: '2-digit', minute: '2-digit'}).format(new Date(e.ts || Date.now()));
    const items = counted === 'none' ? [] : [
      e.cashback ? ['percent', `Кэшбэк +${fmt(e.cashback)} ₽`, `${fmtRate(e.cashbackRate)}% вместо ${R.CARD_RATE}% картой`] : null,
      ['flash', `Серия ${st} ${dayWord(st)}`, R.streakBonus(st) ? `+${fmtRate(R.streakBonus(st))}% к следующим покупкам` : 'Прибавка к кэшбэку — с 3 дней'],
      !simple && gain > 0 ? ['star', `+${gain} XP`, task ? task.title : 'Опыт начислен'] : null
    ].filter(Boolean);
    return `<section class="p-result ${simple ? 'simple' : ''}">
      <div class="p-result-ok" aria-hidden="true">${ic('check')}</div>
      <h2 id="sheet-title">${who ? `${escapeHTML(who)}: оплата прошла` : 'Оплата прошла'}</h2>
      <p class="p-result-sum">${fmt(e.amount)} ₽</p>
      <p class="p-result-where">${escapeHTML(e.partner || '')} · ${when}</p>
      ${badge ? `<div class="p-newbadge">${badgeArt(badge.art)}<span><small>Новый бейдж</small><strong>${escapeHTML(badge.sub.replace(/^Бейдж «|»$/g, ''))}</strong></span></div>` : ''}
      ${items.length ? `<div class="p-got">${items.map(([i, t, d]) => `<div>${ic(i)}<span><strong>${t}</strong><small>${d}</small></span></div>`).join('')}</div>`
        : `<div class="p-nogot"><strong>Награда не начислена</strong><span>${RULE_TEXT[e.rule] || escapeHTML(e.reason || '')} Сама оплата прошла.</span></div>`}
      ${counted === 'streak' ? `<p class="p-note">${RULE_TEXT[e.rule] || ''}</p>` : ''}
      ${!simple && n && counted !== 'none' ? nextCard(n) : ''}
      ${btn('close', 'Готово', 'p-btn')}</section>`;
  }
  function gosList() { return list((window.smileGosList || []).map(([id, title, sub, sum]) => prow({tone: 'green', icon: 'bank', title, sub, val: `${fmt(sum)} ₽`}, {action: 'gospay', id})).join('')); }

  /* ---------- Привилегии, уровень, кэшбэк ---------- */
  const PRIVILEGES = [
    ['support', 'headset', 'blue', 'Быстрая поддержка', 'Чат без очереди', 'Обращения клиентов Сбер Улыбки идут в отдельную очередь.', 0],
    ['pension', 'piggy', 'violet', 'Кэшбэк на накопления', 'Часть кэшбэка — на счёт или в НПФ', 'Выберите, какую долю кэшбэка отправлять на накопительный счёт или в НПФ.', 0],
    ['tax', 'bank', 'green', 'Госбонусы', 'За ЖКХ, штрафы и налоги', 'Платежи с подтверждением улыбкой дают бонусы на следующую госпошлину.', 0],
    ['docs', 'doc', 'orange', 'Документы улыбкой', 'Обновление данных без офиса', 'Обновите паспортные данные в банке без визита: подтвердите улыбкой.', 1],
    ['courses', 'book', 'pink', 'Кэшбэк на обучение', 'Курсы и книги у партнёров', 'Бонусы можно направить на онлайн-курсы и книги у партнёров.', 1],
    ['installment', 'calendar', 'violet', 'Рассрочка 0%', 'До 6 месяцев у партнёров', 'Беспроцентная рассрочка у партнёров Сбер Улыбки.', 2],
    ['citizen', 'shield', 'green', 'Надёжный гражданин', 'Приоритет и повышенный лимит', 'Статус за регулярные оплаты без нарушений антифрода: приоритетное обслуживание и повышенный лимит.', 3],
    ['max', 'percent', 'orange', '+1% к кэшбэку', 'Во всех категориях', 'Уровень «Алмаз» прибавляет 1% к любому кэшбэку улыбкой.', 4]
  ];
  const opened = p => levelIndex() >= p[6] || (p[0] === 'citizen' && streak(true) >= 14);
  const privList = () => list(PRIVILEGES.map(p => prow({tone: opened(p) ? p[2] : 'miss', icon: opened(p) ? p[1] : 'lock', title: p[3], sub: opened(p) ? p[4] : `С уровня «${R.LEVELS[p[6]].name}»`}, {action: 'privilege', id: p[0], chevron: true})).join(''));
  // Как привилегия выглядит в работе — на данных человека, где они есть.
  function privDemo(id) {
    const s = state(), cb = R.cashbackTotal(s, today()), ok = ic('check', 'pv-ok');
    const gos = paidEvents().filter(e => e.category === 'utilities' && !e.refunded), gosSum = gos.reduce((t, e) => t + e.amount, 0);
    const row = (a, b, cls = '') => `<div class="pv-row"><span>${a}</span><b class="${cls}">${b}</b></div>`;
    switch (id) {
      case 'support': return `<div class="pv"><div class="pv-head"><i class="pv-dot"></i><b>Поддержка Сбер Улыбки</b><small>Без очереди · отвечаем примерно за минуту</small></div>
        <p class="pv-msg me">Оплатил улыбкой, а кэшбэк не пришёл</p><p class="pv-msg">Вижу оплату в «Кофейне на Ленина». Кэшбэк придёт в течение часа.</p></div>`;
      case 'pension': return `<div class="pv">${row('Отправлять на накопления', '50% кэшбэка')}${row('Накопительный счёт •• 9081', `+${fmt(Math.round(cb / 2))} ₽`, 'pv-plus')}${bar(50)}<small>За последние 30 дней. Остальное — на счёт Сбер Улыбки.</small></div>`;
      case 'tax': return `<div class="pv"><div class="pv-big">${fmt(Math.round(gosSum * 0.02))} ₽</div><small>бонусов на следующую госпошлину — 2% от платежей ЖКХ и налогов, подтверждённых улыбкой</small>${gos.length ? gos.slice(-2).reverse().map(e => row(escapeHTML(e.partner), `${fmt(e.amount)} ₽`)).join('') : row('Оплатите ЖКХ улыбкой', 'бонус придёт сюда')}</div>`;
      case 'docs': return `<div class="pv">${row('Паспорт', `${ok}Данные актуальны`, 'pv-yes')}${row('Адрес регистрации', `${ok}Подтверждён улыбкой`, 'pv-yes')}${row('ИНН', `${ok}Привязан`, 'pv-yes')}<small>Изменились данные — обновите их улыбкой, без визита в офис.</small></div>`;
      case 'courses': return `<div class="pv"><div class="pv-head"><b>Доступно бонусов: ${fmt(cb)} ₽</b></div>${row('Книжный на Ленина', 'до 50% бонусами')}${row('Онлайн-курсы партнёров', 'до 30% бонусами')}${row('Курсы английского', 'до 30% бонусами')}</div>`;
      case 'installment': return `<div class="pv">${row('Смартфон у партнёра', '12 000 ₽')}<div class="pv-steps">${[1, 2, 3, 4, 5, 6].map(i => `<i class="${i === 1 ? 'on' : ''}"></i>`).join('')}</div>${row('6 платежей', 'по 2 000 ₽')}${row('Переплата', '0 ₽', 'pv-plus')}</div>`;
      case 'citizen': return `<div class="pv"><div class="pv-head"><i class="pv-dot"></i><b>Статус «Надёжный гражданин»</b></div>${row('Обслуживание', `${ok}В приоритете`, 'pv-yes')}${row('Лимит оплаты улыбкой', `${ok}Повышен`, 'pv-yes')}${row('Оплат без нарушений', String(paidEvents().filter(e => (e.counted || 'full') === 'full' && !e.refunded).length))}</div>`;
      case 'max': return `<div class="pv">${R.cashbackOptions(today()).slice(0, 3).map(([, title, rate]) => row(escapeHTML(title), `${rate}% → ${rate + 1}%`, 'pv-plus')).join('')}<small>Плюс 1% ко всему кэшбэку улыбкой, максимум 10%.</small></div>`;
    }
    return '';
  }
  function privilege(id, fromList = false) {
    const p = PRIVILEGES.find(x => x[0] === id);
    if (!p) return null;
    const need = R.LEVELS[p[6]], left = Math.max(0, need.at - xp()), open = opened(p), demo = privDemo(id);
    return {title: p[3], html: `<p class="p-lead">${p[5]}</p>${open ? `<p class="p-ok">${ic('check', 'pv-ok')}Работает на вашем уровне</p>${demo}`
      : `<div class="pv-lock"><span>${ic('lock')}Откроется с уровня «${need.name}»</span>${demo}</div>${bar(Math.round(xp() * 100 / need.at))}<p class="p-note">Ещё ${fmt(left)} XP до уровня «${need.name}»</p>`}${fromList ? btn('sheetdone', 'К привилегиям', 'p-btn') : btn('close', 'Понятно', 'p-btn')}`};
  }
  function levelSheet() {
    const points = xp(), i = levelIndex(), nx = R.LEVELS[i + 1];
    return `<p class="p-result-sum">${fmt(points)} XP</p>${nx ? bar(Math.round((points - R.LEVELS[i].at) * 100 / (nx.at - R.LEVELS[i].at))) + `<p class="p-note">Ещё ${fmt(nx.at - points)} XP до «${nx.name}»</p>` : '<p class="p-ok">Максимальный уровень</p>'}
      <div class="p-ladder">${R.LEVELS.map((l, k) => `<div class="${k < i ? 'done' : k === i ? 'now' : ''}"><b>${k < i ? ic('check') : k + 1}</b><span><strong>${l.name}</strong><small>${l.gives}</small></span><em>${fmt(l.at)} XP</em></div>`).join('')}</div>
      ${btn('privall', 'Все привилегии', 'p-btn')}`;
  }
  function cashbackSheet(draft) {
    return `<p class="p-note">Выберите 4 категории на ${new Intl.DateTimeFormat('ru-RU', {month: 'long', timeZone: 'UTC'}).format(new Date(today() * 864e5))}</p>
      <div class="p-choices">${R.cashbackOptions(today()).map(([id, title, rate, icon]) => btn('cbtoggle', `${ic(draft.includes(id) ? 'check' : icon)}<span>${escapeHTML(title)}</span><b>${rate}%</b>`, 'p-choice' + (draft.includes(id) ? ' on' : ''), `data-id="${id}" aria-pressed="${draft.includes(id)}"`)).join('')}</div>
      ${btn('cbsave', draft.length === 4 ? 'Сохранить' : `Выбрано ${draft.length} из 4`, 'p-btn', draft.length === 4 ? '' : 'disabled')}`;
  }

  /* ---------- Серия и заморозка ---------- */
  function pStreak() {
    const st = streak(), best = streak(true), t = today(), first = R.weekStart(t), marks = R.markedDays(state(), t), fz = freezesLeft(), boost = R.streakBonus(st);
    return page('Серия', `<div class="p-streak"><strong>${st} ${dayWord(st)} подряд</strong><span>${boost ? `Сейчас +${fmtRate(boost)}% к кэшбэку` : 'Прибавка к кэшбэку — с 3 дней'}</span>
        <div class="p-week">${['П', 'В', 'С', 'Ч', 'П', 'С', 'В'].map((n, k) => { const d = first + k, on = marks.has(d), miss = !on && d < t && d > t - 7 && best > 0; return `<span><small>${n}</small><b class="${on ? 'on' : d === t ? 'now' : miss ? 'miss' : ''}" aria-label="${on ? 'оплата была' : d === t ? 'сегодня' : miss ? 'пропущено' : 'впереди'}">${on ? ic('check') : new Date(d * 864e5).getUTCDate()}</b></span>`; }).join('')}</div></div>
      ${h3('Что даёт серия')}
      <div class="p-rewards">${R.STREAK.map(b => `<div class="${best >= b.days ? 'won' : ''}">${badgeArt(b.art)}<span><strong>${b.days} ${dayWord(b.days)} · «${b.badge}»</strong><small>+${fmtRate(b.bonus)}% к кэшбэку · +${b.xp} XP${b.freeze ? ' · заморозка' : ''}</small>${best >= b.days ? '' : bar(Math.round(st * 100 / b.days))}</span><em>${best >= b.days ? ic('check') : `ещё ${b.days - st}`}</em></div>`).join('')}</div>
      <a class="p-btn p-btn-light" href="#freeze">${ic('shield')}Заморозки: ${fz}</a>`, {back: true});
  }
  function pFreeze() {
    const fz = freezesLeft(), t = today(), s = state();
    const frozen = (s.frozenDays || []).includes(t + 1) || (s.frozenDays || []).includes(t);
    const reason = frozen ? 'Серия уже под защитой' : !fz ? 'Заморозки закончились. Новая — за серию 7 и 14 дней' : '';
    return page('Заморозка', `<div class="p-hero">${art('mascot-ice.svg', '', 'Кубик льда со щитом')}</div>
      <h2 class="p-center">Сохрани серию на завтра</h2><p class="p-lead p-center">Один пропущенный день не обнулит прогресс.</p>
      <p class="p-count">${fz} ${plural(fz, 'заморозка', 'заморозки', 'заморозок')}</p>
      ${reason ? `<p class="p-note p-center">${reason}</p>` : ''}${pbtn('freezeuse', 'Использовать заморозку', reason ? 'disabled' : '')}`, {back: true});
  }
  function pFrozen() {
    const fz = freezesLeft();
    return page('Серия под защитой', `<div class="p-hero wide">${art('mascot-frozen.webp', '', 'Улыбка в пледе с чаем: серия под защитой')}</div>
      <h2 class="p-center">Завтра можно пропустить</h2><p class="p-lead p-center">Серия сохранится. Осталось заморозок: ${fz}.</p><a class="p-btn" href="#home">На главную</a>`, {back: true});
  }

  /* ---------- Бейджи ---------- */
  function pBadges() {
    const items = R.badges(state(), today()), won = items.filter(b => b.won).length, L = ledger().slice(0, 5);
    return page('Бейджи', `${nextCard()}
      <div class="p-badges">${items.map(b => btn('badgeinfo', `${badgeArt(b.art)}<strong>${b.title}</strong>${b.won ? `<small class="ok">${b.gives}</small>` : bar(Math.round(b.value * 100 / b.target)) + `<small>${b.value} из ${b.target}</small>`}`, 'p-badge' + (b.won ? ' on' : ''), `data-id="${b.id}"`)).join('')}</div>
      ${h3('Последние награды')}
      ${L.length ? list(L.map(e => prow({tone: e.tone, icon: e.icon, title: escapeHTML(e.title), sub: escapeHTML(e.sub), val: `+${e.xp} XP`})).join('')) : '<p class="p-note">Первая награда появится после оплаты улыбкой.</p>'}`, {right: `<span class="p-count-top">${won} из ${items.length}</span>`});
  }
  function badgeSheet(id) {
    const b = R.badges(state(), today()).find(x => x.id === id); if (!b) return '';
    return `<section class="p-badgesheet">${badgeArt(b.art, b.won ? '' : 'off')}<h2 id="sheet-title">${b.title}</h2><p class="p-lead">${b.how}</p><p class="p-gives">${b.gives}</p>
      ${b.won ? '<p class="p-ok">Получен</p>' : bar(Math.round(b.value * 100 / b.target)) + `<p class="p-note">${b.value} из ${b.target}</p>`}${b.won ? btn('close', 'Понятно', 'p-btn') : btn('pay', 'Приступить к заданию', 'p-btn')}</section>`;
  }

  /* ---------- Рейтинг Якутска ---------- */
  const smileWord = n => plural(n, 'улыбка', 'улыбки', 'улыбок');
  const daysLeft = t => Math.max(0, Math.ceil((t - Date.now()) / 864e5));
  const rankTabs = () => `<div class="p-seg" role="tablist">${[['me', state().lb?.city || 'Якутск'], ['cities', 'Города']].map(([id, t]) => btn('ranktab', escapeHTML(t), filters.rank === id ? 'on' : '', `data-id="${id}" role="tab" aria-selected="${filters.rank === id}"`)).join('')}</div>`;
  const rankTable = top => `<div class="p-table">${top.map(r => `<div class="${r.me ? 'me' : ''}"><b>${r.rank}</b><span><strong>${escapeHTML(r.name)}${r.me ? ' · вы' : ''}</strong><small>серия ${r.streak} ${dayWord(r.streak)}</small></span><em>${r.smiles}</em></div>`).join('')}</div>`;
  const prizeLine = p => [p.rate ? `Кэшбэк ${p.rate}% на неделю` : '', `+${p.xp} XP`].filter(Boolean)[0];
  // Сколько осталось до приза — самое важное на экране.
  function rankGoal(lb) {
    const me = lb.me; if (!me) return '';
    const [title, sub, pct] = me.rank === 1 ? ['Главный приз ваш', 'Вы на первом месте. Удержите его до понедельника', 100]
      : me.rank <= 3 ? [`Ваш приз: ${prizeLine(lb.prizes[me.rank - 1])}`, `До первого места ${lb.toFirst} ${smileWord(lb.toFirst)}`, Math.round(me.smiles * 100 / (me.smiles + lb.toFirst))]
      : [`До приза ${lb.toTop3} ${smileWord(lb.toTop3)}`, `Вы на ${me.rank}-м месте из ${lb.total} · у третьего ${lb.thirdSmiles} ${smileWord(lb.thirdSmiles)}`, Math.round(me.smiles * 100 / (me.smiles + lb.toTop3))];
    return `<div class="rk-goal"><strong>${title}</strong>${bar(pct)}<small>${sub}</small>${btn('pay', 'Оплатить улыбкой', 'p-btn')}</div>`;
  }
  function pRanking() {
    const lb = state().lb, api = window.smileApi;
    if (!api?.session || !lb) return page('Рейтинг', `<p class="p-lead">${api?.online ? (api.session ? 'Загружаем рейтинг…' : 'Войдите по номеру — и вы появитесь в рейтинге.') : 'Рейтинг появится, когда вернётся связь с сервером.'}</p>${api?.online && !api.session ? btn('serverlogin', 'Войти по номеру', 'p-btn') : ''}`, {back: true});
    if (filters.city) return pCity();
    if (filters.rank === 'cities') return pCities();
    const left = daysLeft(lb.endsAt), [p1, p2, p3] = lb.prizes, citizen = opened(PRIVILEGES.find(p => p[0] === 'citizen'));
    const small = (n, p, art, cls) => `<div class="${cls}"><b>${n} место</b><strong>+${p.xp} XP</strong><small>${p.freeze ? 'и заморозка' : ''}</small>${badgeArt(art)}</div>`;
    return page('Рейтинг', `<div class="rk-hero"><span class="rk-chip">1 место · осталось ${left} ${dayWord(left)}</span><h2>${prizeLine(p1)}</h2><p>Во всех точках, плюс ${p1.xp} XP</p>${mascot()}</div>
      <div class="rk-two">${small(2, p2, 'bolt', 'v')}${small(3, p3, 'sparkle', 'o')}</div>
      ${rankGoal(lb)}
      ${rankTable(lb.top)}
      ${list(prow({tone: citizen ? 'green' : 'miss', icon: citizen ? 'shield' : 'lock', title: 'Надёжный гражданин', sub: citizen ? 'Статус получен' : 'Уровень «Айсберг» или серия 14 дней'}, {action: 'privilege', id: 'citizen', chevron: true}))}
      <p class="p-note">Считаются оплаты за 7 дней, прошедшие антифрод.</p>`, {back: true, under: rankTabs()});
  }
  // Вкладка «Города»: цветная полоса — улыбки города, нажатие открывает его рейтинг.
  const CITY_TONE = ['#CDBBF8', '#FFD84D', '#FFB98C', '#F8C9E0', '#BFE0FF'];
  function pCities() {
    const d = state().lbCities, me = state().lb?.me;
    if (!d) return page('Рейтинг', '<p class="p-lead">Загружаем города…</p>', {back: true, under: rankTabs()});
    const left = daysLeft(d.endsAt), mine = d.cities.find(c => c.city === d.mine), max = d.cities[0]?.smiles || 1;
    const share = !mine || !me ? '' : `<div class="rk-goal"><strong>Ваш вклад: ${me.smiles} ${smileWord(me.smiles)}</strong>${bar(Math.round(me.smiles * 100 / Math.max(1, mine.smiles)))}<small>из ${mine.smiles}, которые набрал ${escapeHTML(mine.city)} за неделю</small>${btn('pay', 'Добавить улыбку городу', 'p-btn')}</div>`;
    return page('Рейтинг', `<div class="rk-hero blue"><span class="rk-chip">Осталось ${left} ${dayWord(left)}</span><h2>Битва городов</h2><p>Победителям по +${d.prize} XP каждому</p>${badgeArt('podium')}</div>
      <div class="rk-cities">${d.cities.map((c, i) => btn('rankcity', `<i style="width:${Math.max(12, Math.round(c.smiles * 100 / max))}%;background:${c.city === d.mine ? '#9FE0AE' : CITY_TONE[i % CITY_TONE.length]}"></i><b>${c.rank}</b><span>${escapeHTML(c.city)}${c.city === d.mine ? ' · ваш' : ''}</span><em>${c.smiles}</em>`, c.city === d.mine ? 'me' : '', `data-id="${escapeHTML(c.city)}" aria-label="${c.rank} место, ${escapeHTML(c.city)}, ${c.smiles} ${smileWord(c.smiles)}. Открыть рейтинг города"`)).join('')}</div>
      ${share}
      <p class="p-note">Улыбки всех участников за 7 дней.</p>`, {back: true, under: rankTabs()});
  }
  function pCity() {
    const lb = state().lbCity;
    return page(escapeHTML(filters.city), lb ? `<p class="p-note">Улыбки за 7 дней</p>${rankTable(lb.top)}` : '<p class="p-lead">Загружаем рейтинг…</p>', {back: 'rankcity'});
  }

  /* ---------- История ---------- */
  const historySub = () => { const n = paidEvents().length; return `${n} ${plural(n, 'оплата', 'оплаты', 'оплат')}`; };
  const verdictOf = e => e.refunded ? ['none', 'Возврат'] : e.counted === 'full' ? ['full', 'Засчитано'] : e.counted === 'streak' ? ['streak', 'Только серия'] : ['none', 'Без награды'];
  const dayTitle = d => d === today() ? 'Сегодня' : d === today() - 1 ? 'Вчера' : new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'long', timeZone: 'UTC'}).format(new Date(d * 864e5));
  function pHistory() {
    const evs = paidEvents().slice().sort((a, b) => b.ts - a.ts), month = evs.filter(e => !e.refunded && e.day > today() - 30), groups = [];
    for (const e of evs) { const g = groups[groups.length - 1]; if (g && g.day === e.day) g.items.push(e); else groups.push({day: e.day, items: [e]}); }
    const time = ts => new Intl.DateTimeFormat('ru-RU', {hour: '2-digit', minute: '2-digit'}).format(new Date(ts));
    return page('История оплат', `<div class="p-duo"><div class="p-tile"><small>За 30 дней</small><strong>${fmt(month.reduce((t, e) => t + e.amount, 0))} ₽</strong></div><div class="p-tile"><small>Кэшбэк</small><strong>${fmt(R.cashbackTotal(state(), today()))} ₽</strong></div></div>
      ${groups.length ? groups.map(g => h3(dayTitle(g.day)) + list(g.items.map(e => { const [cls, t] = verdictOf(e); return prow({tone: cls === 'none' ? 'miss' : R.TASKS[e.category]?.tone || 'green', icon: R.TASKS[e.category]?.icon || 'card', title: escapeHTML(e.partner), sub: `${time(e.ts)} · <span class="p-verdict ${cls}">${t}</span>`, val: `${fmt(e.amount)} ₽`}, {action: 'txdetail', id: e.id}); }).join(''))).join('') : '<p class="p-note">Оплат пока нет.</p>'}`, {back: true, cls: 'p-history'});
  }
  function txSheet(e) {
    const [cls, t] = verdictOf(e);
    return `<p class="p-result-sum">${fmt(e.amount)} ₽</p><p class="p-lead"><span class="p-verdict ${cls}">${t}</span> · ${RULE_TEXT[e.refunded ? 'refund' : e.rule] || 'Все правила пройдены.'}</p>
      <div class="p-parts"><div><span>Кэшбэк</span><b>${e.refunded ? 0 : fmt(e.cashback || 0)} ₽</b></div><div><span>Проверка</span><b>${features.ruleNames[e.rule] || '—'}</b></div></div>${btn('close', 'Закрыть', 'p-btn')}`;
  }

  /* ---------- Профиль, настройки, уведомления ---------- */
  function pProfile() {
    const s = state();
    return page('Профиль', `<button class="p-user" data-action="editname"><span class="p-avatar">${escapeHTML((s.nickname || 'С').slice(0, 1))}</span><span><strong>${name()}</strong><small>${escapeHTML(s.phone || '')}</small></span>${ic('chev-right', 'p-chev')}</button>
      ${list(prow({tone: 'green', icon: 'doc', title: 'История оплат', sub: historySub()}, {href: 'txs', chevron: true}) +
        prow({tone: 'violet', icon: 'level', title: 'Уровень и привилегии', sub: `${levelName()} · ${fmt(xp())} XP`}, {action: 'level', chevron: true}) +
        prow({tone: 'blue', icon: 'chart', title: 'Бюджет', sub: 'Траты улыбкой за неделю'}, {action: 'budget', chevron: true}) +
        prow({tone: 'pink', icon: 'people', title: 'Семья', sub: (s.family || []).length ? `${s.family.length + 1} участн. · общая серия` : 'Общая серия с близкими'}, {action: 'family', chevron: true}))}
      ${list(prow({tone: 'orange', icon: 'bell', title: 'Уведомления', sub: pushLabel()}, {action: 'notifysettings', chevron: true}) +
        prow({tone: 'blue', icon: 'settings', title: 'Настройки'}, {action: 'settings', chevron: true}) +
        prow({tone: 'violet', icon: 'question', title: 'Как это работает'}, {action: 'help', chevron: true}) +
        prow({tone: 'green', icon: 'bank', title: 'В СберБанк Онлайн', sub: 'Прогресс и вход сохранятся'}, {action: 'gobank', chevron: true}) +
        prow({tone: 'miss', icon: 'logout', title: 'Выйти', sub: 'Вход снова — по улыбке'}, {action: 'logout'}))}`);
  }
  function settingsSheet() {
    const s = state(), ages = {'18-29': 'до 30', '30-44': '30–44', '45-59': '45–59', '60+': '60 и старше'};
    return list(prow({tone: 'orange', icon: 'sun', title: 'Простой режим', sub: s.simpleMode ? 'Включён' : 'Крупно и без лишнего'}, {action: 'togglesimple', chevron: true}) +
      prow({tone: 'blue', icon: 'people', title: 'Возраст', sub: s.ageGroup ? ages[s.ageGroup] : 'Для простого режима'}, {action: 'agegroup', chevron: true}) +
      prow({tone: 'green', icon: 'piggy', title: 'Куда направлять бонусы', sub: {savings: 'Накопительный счёт', charity: 'Благотворительный фонд'}[s.bonusTarget] || 'Счёт Сбер Улыбки'}, {action: 'bonustarget', chevron: true}) +
      prow({tone: 'violet', icon: 'face', title: 'Биометрия', sub: s.bioMethod === 'test' ? 'Пройти камерой' : 'Пройти заново'}, {action: 'registration', chevron: true}) +
      prow({tone: 'blue', icon: 'shield', title: 'Аккаунт и данные', sub: window.smileApi?.session ? 'Хранятся на сервере' : 'Войти по номеру'}, {action: 'account', chevron: true}) +
      prow({tone: 'green', icon: 'lock', title: 'Данные и камера', sub: 'Что хранится и где'}, {action: 'privacy', chevron: true}) +
      prow({tone: 'green', icon: 'bank', title: 'СберБанк Онлайн', sub: 'Вернуться в банк'}, {action: 'gobank', chevron: true}));
  }
  const PUSH = {on: 'Системные push включены', off: 'Системные push выключены', denied: 'Запрещены в настройках телефона или браузера', unsupported: 'Это устройство не поддерживает push', install: 'Добавьте приложение на экран «Домой»', local: 'Только напоминания на этом устройстве'};
  const pushLabel = () => PUSH[window.smileApi?.pushStatus?.() || 'off'];
  function notifySheet() {
    const s = state(), st = window.smileApi?.pushStatus?.() || 'off', p = s.notifyPrefs || {};
    const toggle = (id, title, sub, on) => `<button class="p-toggle" role="switch" aria-checked="${on}" data-action="notifytoggle" data-id="${id}"><span><strong>${title}</strong><small>${sub}</small></span><i></i></button>`;
    return `<div class="p-pushstate ${st}">${ic('bell')}<span><strong>${PUSH[st]}</strong><small>${{on: 'Приходят, даже когда приложение закрыто.', off: 'Без них узнаете о наградах только внутри приложения.', denied: 'Разрешите уведомления для Сбер Улыбки и вернитесь сюда.', unsupported: 'Сообщения будут приходить внутри приложения.', install: 'В Safari: «Поделиться» → «На экран Домой», затем включите здесь.', local: 'Для push с сервера нужна сборка с ключом Apple.'}[st]}</small></span></div>
      ${st === 'off' ? btn('pushon', 'Включить push', 'p-btn') : st === 'on' ? btn('pushoff', 'Выключить push', 'p-btn p-btn-light') : ''}
      <div class="p-list">${toggle('payments', 'Оплаты и награды', 'Кэшбэк, опыт, задания', p.payments !== false)}${toggle('streak', 'Серия', 'Напомним вечером, если она сгорит', p.streak !== false)}${toggle('rating', 'Рейтинг', 'Обгоны и призы недели', p.rating !== false)}${toggle('news', 'Новости', 'Акции партнёров', p.news !== false)}${toggle('geo', 'Рядом', 'Музеи и партнёры поблизости, нужна геопозиция', !!s.geoNotify)}</div>`;
  }
  const NOTE_ICON = {payment: ['card', 'green'], grant: ['gift', 'violet'], streak_risk: ['flash', 'orange'], rank_up: ['trophy', 'violet'], rank_down: ['trophy', 'orange'], prize: ['trophy', 'violet'], geo_museum: ['pin', 'blue'], geo_partner: ['pin', 'green'], system: ['bell', 'blue']};
  const noteIcon = kind => NOTE_ICON[kind] || NOTE_ICON.system;
  function inboxSheet(items) {
    const when = t => new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}).format(new Date(t));
    return items.length ? `<div class="p-inbox">${items.map(n => { const [i, tone] = noteIcon(n.kind); return `<a href="${escapeHTML(/^#[a-z]+$/.test(n.url || '') ? n.url : '#home')}" class="${n.readAt ? '' : 'new'}"><i class="p-ava ${tone}">${ic(i)}</i><span><strong>${escapeHTML(n.title)}</strong><small>${escapeHTML(n.body)}</small><em>${when(n.createdAt)}</em></span></a>`; }).join('')}</div>` : '<p class="p-lead">Пока пусто. Здесь появятся награды и напоминания.</p>';
  }

  /* ---------- Простой режим для старшего поколения ---------- */
  function pSimpleHome() {
    const s = state(), st = streak(), paid = R.markedDays(s, today()).has(today()), last = paidEvents().sort((a, b) => b.ts - a.ts)[0];
    return page(`${greeting()}${firstName() ? `, ${firstName()}` : ''}`, `<div class="s-status ${paid ? 'ok' : ''}"><strong>${paid ? 'Сегодня вы уже платили улыбкой' : 'Сегодня оплат улыбкой ещё не было'}</strong><span>${st ? `${st} ${dayWord(st)} подряд` : 'Заплатите улыбкой — начнётся серия'}</span></div>
      ${btn('pay', `${ic('face')}Оплатить улыбкой`, 's-pay')}
      <div class="s-cash"><small>Кэшбэк за 30 дней</small><b>${fmt(R.cashbackTotal(s, today()))} ₽</b><span>Начисляется сам</span></div>
      ${list(partners().sort((a, b) => partnerRate(b) - partnerRate(a)).slice(0, 3).map(p => partnerRow(p)).join(''))}
      <a class="p-btn p-btn-light" href="#smilepay">${ic('map')}Где платить</a>
      <a class="p-btn p-btn-light" href="#txs">${ic('doc')}История оплат</a>
      ${btn('speak', `${ic('headset')}Прочитать вслух`, 'p-btn p-btn-light')}
      <a class="p-btn p-btn-light" href="tel:900">${ic('call')}Позвонить в банк: 900</a>
      ${last ? `<p class="s-last">Последняя оплата: ${escapeHTML(last.partner)}, ${fmt(last.amount)} ₽</p>` : ''}
      ${btn('togglesimple', 'Обычный режим', 'p-link')}`, {back: 'gobank', cls: 'p-simple'});
  }

  /* ---------- Первые шаги ---------- */
  function starterSteps() {
    const s = state(), seen = s.seen || {}, push = window.smileApi?.pushStatus?.();
    return [['Посмотреть, где платить', !!seen.map || !!seen.smilepay, 'href:map'], ['Первая оплата улыбкой', paidEvents().length > 0, 'action:pay'],
      ...(push === 'unsupported' ? [] : [['Включить уведомления', push !== 'off', 'action:notifysettings']]), ['Найти себя в рейтинге', !!seen.ranking, 'href:ranking']];
  }
  function pStarter() {
    const s = state(); if (s.starterHidden || s.simpleMode) return '';
    const steps = starterSteps(), done = steps.filter(x => x[1]).length;
    if (done === steps.length) return '';
    const next = steps.find(x => !x[1]);
    return `<button class="p-start" data-action="starter"><span><small>Первые шаги · ${done} из ${steps.length}</small><strong>${next[0]}</strong>${bar(Math.round(done * 100 / steps.length))}</span>${ic('chev-right', 'p-chev')}</button>`;
  }
  function starterList() {
    return `<div class="p-steps">${starterSteps().map(([t, ok, target]) => {
      const inner = `<i class="${ok ? 'on' : ''}">${ok ? ic('check') : ''}</i><span>${t}</span>${ok ? '' : ic('chev-right', 'p-chev')}`, [k, v] = target.split(':');
      return ok ? `<div class="done">${inner}</div>` : k === 'href' ? `<a href="#${v}">${inner}</a>` : `<button data-action="${v}">${inner}</button>`;
    }).join('')}</div>${btn('starterhide', 'Скрыть с главной', 'p-link')}`;
  }

  /* ---------- Карта ---------- */
  const MAP_KIND = {coffee: ['coffee', '#FFD9A8'], groceries: ['bag', '#BFE8C8'], pharmacy: ['health', '#F8C9E0'], food: ['food', '#FFC9A3'], transport: ['bus', '#BFDDF8'], fuel: ['gas', '#C9D7F5'], education: ['book', '#E4D9FA'], gos: ['doc', '#CDEBD3'], office: ['bank', '#8FD6A0'], museum: ['star', '#DCCFF8']};
  const MAP_KIND_NAME = {gos: 'Госуслуги и ЖКХ', office: 'Сбер', museum: 'Музей'};
  const MAP_FILTERS = [['all', 'Все'], ['smile', 'Терминалы улыбки'], ['coffee', 'Кофе'], ['groceries', 'Продукты'], ['pharmacy', 'Аптеки'], ['food', 'Кафе'], ['fuel', 'АЗС'], ['gos', 'ЖКХ'], ['museum', 'Музеи']];
  const mapPoints = () => [...partners().map(p => ({...p, kind: p.category, pay: true, total: partnerRate(p)})), ...(catalog.places || []).map(p => ({...p, pay: false}))];
  const mapFiltered = f => mapPoints().filter(p => f === 'all' || (f === 'smile' ? p.smile : p.kind === f));
  function mapMarker(p, count) {
    const [icon, color] = MAP_KIND[p.kind] || ['pin', '#fff'], label = p.pay ? `${fmtRate(p.total)}%` : MAP_KIND_NAME[p.kind] === 'Музей' ? 'Музей' : p.kind === 'gos' ? 'ЖКХ' : 'Сбер';
    return `<span class="mk-b" style="--mk:${color}">${ic(icon)}</span><b class="mk-badge">${label}</b>${p.smile ? `<i class="mk-smile">${ic('face')}</i>` : ''}${count ? `<i class="mk-count" title="Сегодня платили улыбкой">${count}</i>` : ''}`;
  }
  function pMap() {
    const f = filters.map;
    return `<section class="p-mapx"><div id="big-map" class="mx-map" aria-label="Карта Якутска: где платить улыбкой"></div>
      <div class="mx-head"><header><h1>Где платить улыбкой</h1><span id="map-temp">${state().weatherC !== undefined ? `${state().weatherC} °C` : ''}</span></header><div class="mx-filters" role="group" aria-label="Что показать">${MAP_FILTERS.map(([id, t]) => btn('mapfilter', t, id === f ? 'on' : '', `data-id="${id}" aria-pressed="${id === f}"`)).join('')}</div></div>
      <div class="mx-btns">${btn('maplayer', ic('map') + '<span>Вид</span>', 'mx-btn', 'aria-label="Спутник или улицы"')}${btn('maplist', ic('doc') + '<span>Список</span>', 'mx-btn')}${btn('maplocate', ic('pin') + '<span>Я</span>', 'mx-btn', 'aria-label="Где я"')}</div>
      ${btn('pay', `${ic('face')}Оплатить улыбкой`, 'p-btn mx-pay')}</section>`;
  }
  const mapListSheet = f => list(mapFiltered(f).sort((a, b) => Number(b.pay) - Number(a.pay) || (b.total || 0) - (a.total || 0)).map(p => prow({tone: p.pay ? R.TASKS[p.kind]?.tone || 'violet' : 'blue', icon: (MAP_KIND[p.kind] || ['pin'])[0], title: escapeHTML(p.name), sub: p.pay ? `${catalog.categories[p.category]}${p.smile ? ' · терминал улыбки' : ''}` : MAP_KIND_NAME[p.kind], val: p.pay ? `${fmtRate(p.total)}%` : ''}, {action: 'mappoint', id: p.id})).join(''));
  function mapPointSheet(id, count) {
    const p = mapPoints().find(x => x.id === id); if (!p) return '';
    const [icon, color] = MAP_KIND[p.kind] || ['pin', '#fff'];
    const head = `<div class="mx-card-head"><span class="mk-b" style="--mk:${color}">${ic(icon)}</span><div><h2 id="sheet-title">${escapeHTML(p.name)}</h2><small>${p.pay ? catalog.categories[p.category] : MAP_KIND_NAME[p.kind]}</small></div></div>`;
    if (!p.pay) return head + `<p class="p-lead">${escapeHTML(p.note || 'Билет можно оплатить улыбкой.')}</p>` + (p.kind === 'gos' ? btn('gosall', 'Оплатить улыбкой', 'p-btn') : p.kind === 'office' ? btn('privall', 'Привилегии', 'p-btn') : btn('close', 'Понятно', 'p-btn'));
    return head + `<div class="mx-rates"><div class="on"><b>${fmtRate(p.total)}%</b><small>улыбкой</small></div><div><b>${R.CARD_RATE}%</b><small>картой</small></div></div>
      <div class="p-parts">${partnerParts(p).map(([t, v]) => `<div><span>${t}</span><b>+${fmtRate(v)}%</b></div>`).join('')}</div>
      ${count ? `<p class="p-note">Сегодня здесь улыбнулись ${count} ${plural(count, 'раз', 'раза', 'раз')}</p>` : ''}${btn('paystore', 'Оплатить здесь', 'p-btn', `data-id="${p.id}"`)}`;
  }
  function partnerSheet(p) {
    const t = R.TASKS[p.category];
    return `<p class="p-lead">${catalog.categories[p.category] || ''} · Якутск</p><div class="p-parts">${partnerParts(p).map(([x, v]) => `<div><span>${x}</span><b>+${fmtRate(v)}%</b></div>`).join('')}<div class="sum"><span>Улыбкой</span><b>${fmtRate(partnerRate(p))}%</b></div><div class="crd"><span>Картой</span><b>${R.CARD_RATE}%</b></div></div>${t && !R.taskDone(state(), today(), p.category) ? `<p class="p-note">Задание «${t.title}»: +${t.xp} XP</p>` : ''}${btn('paystore', 'Оплатить здесь', 'p-btn', `data-id="${p.id}"`)}`;
  }

  function tabbar(page) {
    const tabs = state().simpleMode ? [['home', 'Главная', 'home'], ['txs', 'История', 'doc'], ['profile', 'Ещё', 'more']]
      : [['home', 'Главная', 'home'], ['quests', 'Задания', 'tasks'], ['map', 'Карта', 'pin'], ['collection', 'Бейджи', 'badge'], ['profile', 'Ещё', 'more']];
    const current = {smilepay: 'map', ranking: 'home', streak: 'home', freeze: 'home', frozen: 'home', task: 'quests', txs: state().simpleMode ? 'txs' : 'profile'}[page] || page;
    return `<nav class="fx-tabbar" aria-label="Разделы Сбер Улыбки">${tabs.map(([id, label, icon]) => `<a href="#${id}"${current === id ? ' class="active" aria-current="page"' : ''}>${ic(icon)}<span>${label}</span></a>`).join('')}</nav>`;
  }
  function view(page, extra) {
    const pages = {welcome: pWelcome, phone: () => pPhone(extra || ''), home: state().simpleMode ? pSimpleHome : pHome, txs: pHistory, map: pMap, quests: pQuests, smilepay: pSmilePay, collection: pBadges,
      profile: pProfile, ranking: pRanking, streak: pStreak, freeze: pFreeze, frozen: pFrozen, task: () => pTask(extra)};
    return (pages[page] || pHome)();
  }
  return {view, tabbar, tour, setOnboarding: i => { onbStep = i; }, mapFiltered, mapMarker, mapListSheet, mapPointSheet, taskWhere, taskPlacesSheet, partnerSheet, partnerRate, MAP_FILTERS, starterList, gosList, privList, phoneText, success, payWait, privilege, cashbackSheet, cashbackChosen,
    settingsSheet, notifySheet, inboxSheet, noteIcon, levelSheet, benefitSheet, badgeSheet, txSheet, ic, row, filters, xp, name, streak, levelName, fmt, freezesLeft, ledger};
};

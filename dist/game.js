/* Сбер Улыбка · игра «Мира»: главная игры, комната, задания, бейджи, рейтинг, профиль, достижения,
 * уровень, настройка Миры и три мини-игры (Пары карточек, Слово дня, Льдинки).
 * Экраны повторяют кадры Figma «НАШ ПРОТОТИП» (холст 342×762), данные — из rewards.js и состояния приложения. */
window.makeGameScreens = function makeGameScreens({getState, today, persist, nav, render, notify, show, close, screens, rewards: R, escapeHTML, catalog, duoDone}) {
  const S = getState, fmt = screens.fmt, {plural, dayWord, fmtRate} = R;
  const esc = v => escapeHTML(String(v ?? ''));

  /* ---------- общие картинки: градиенты и Мира ---------- */
  if (!document.getElementById('gx-defs')) document.body.insertAdjacentHTML('afterbegin', `<svg id="gx-defs" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>
    <linearGradient id="gx-chrome" x1="0" y1="-1" x2="0" y2="1" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#E9EEEC"/><stop offset=".6" stop-color="#B9C3BF"/><stop offset="1" stop-color="#fff"/></linearGradient>
    <linearGradient id="gx-boltg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3FFB0"/><stop offset=".5" stop-color="#D2FF3F"/><stop offset="1" stop-color="#9ACB14"/></linearGradient>
    <linearGradient id="gx-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B8F03A"/><stop offset="1" stop-color="#21A038"/></linearGradient></defs></svg>${window.MIRA_SVG || ''}`);

  /* ---------- иконки ---------- */
  const sv = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const I = {
    bell: sv('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'),
    kebab: sv('<circle cx="12" cy="5.5" r="1" fill="#33433B"/><circle cx="12" cy="12" r="1" fill="#33433B"/><circle cx="12" cy="18.5" r="1" fill="#33433B"/>'),
    back: sv('<path d="M15 5l-7 7 7 7"/>'),
    help: sv('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6"/><circle cx="12" cy="17" r=".5" fill="#33433B"/>'),
    arrow: sv('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    clock: sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    pin: sv('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
    flame: sv('<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.6 2.8-5.6 3.9-9.3 2.4 1.5 3.4 3.6 3.2 5.6 1.1-.6 1.8-1.7 2-3 2.4 2 3.9 4.3 3.9 6.9 0 3.5-2.6 6-6.5 6z"/>'),
    snow: sv('<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>'),
    person: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="4.5"/><path d="M3.5 21c.6-4.6 4-7.5 8.5-7.5s7.9 2.9 8.5 7.5z"/></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="3.2" rx="1.6"/><rect x="3" y="10.4" width="18" height="3.2" rx="1.6"/><rect x="3" y="16.3" width="18" height="3.2" rx="1.6"/></svg>',
    share: sv('<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.7 10.8l6.6-4M8.7 13.2l6.6 4"/>'),
    gear: sv('<circle cx="12" cy="12" r="3"/><path d="M10.3 3h3.4l.5 2.4 1.8 1 2.3-.8 1.7 2.9-1.8 1.6v2l1.8 1.6-1.7 2.9-2.3-.8-1.8 1-.5 2.4h-3.4l-.5-2.4-1.8-1-2.3.8-1.7-2.9 1.8-1.6v-2L3.9 8.5l1.7-2.9 2.3.8 1.8-1z"/>'),
    medal: sv('<circle cx="12" cy="9" r="5.5"/><path d="M8.6 13.4 7.3 21l4.7-2.6 4.7 2.6-1.3-7.6"/>'),
    trophy: sv('<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20.5h6M10 17h4"/>'),
    pen: sv('<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M13.5 7l3 3"/>'),
    brush: sv('<path d="M14.5 4.5l5 5-7.8 7.8-5-5z"/><path d="M6.7 12.3c-2.2.4-3.2 2-3.2 4.2 0 1.5-.5 2.5-1.5 3 3.5 1 6.6.4 7.9-2.2"/>'),
    reset: sv('<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M17.5 3.5v4h-4"/>'),
    check: sv('<path d="M5.5 12.5l4 4 9-9"/>'),
    lock: sv('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    left: sv('<path d="M15 5l-7 7 7 7"/>'), right: sv('<path d="M9 5l7 7-7 7"/>'), down: sv('<path d="M6 9.5l6 6 6-6"/>'),
    drop: sv('<path d="M6 6.5l6 6 6-6M6 12.5l6 6 6-6"/>'), rot: sv('<path d="M18.5 12a6.5 6.5 0 1 1-2-4.7"/><path d="M17.5 3.5v4.2h-4.2"/>'),
    erase: sv('<path d="M9 5h11v14H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/>'), enter: sv('<path d="M19 6v6H6M10 8l-4 4 4 4"/>')
  };
  // Панель внутри игры: Игры, Задания, Рейтинг и справа «Пригласить» (QR-код). Иконки — как в макете.
  const IB = [
    ['minis', 'Игры', '<path d="M7.6 6h8.8c2.4 0 3.9 1.3 4.5 3.7l1 4.3c.7 3-.6 5-2.6 5-1.1 0-1.9-.6-2.6-1.6l-.9-1.4H8.2l-.9 1.4c-.7 1-1.5 1.6-2.6 1.6-2 0-3.3-2-2.6-5l1-4.3C3.7 7.3 5.2 6 7.6 6z"/><path d="M6.3 10.9h3.8M8.2 9v3.8"/><circle cx="15.6" cy="9.7" r=".95"/><circle cx="17.5" cy="11.9" r=".95"/>'],
    ['gtasks', 'Задания', '<circle cx="12" cy="12" r="8.8"/><path d="M8.3 12.3l2.6 2.6 4.9-5.1"/>'],
    ['grank', 'Рейтинг', '<path d="M3.5 20.5V15a1 1 0 0 1 1-1H9v-3.6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V16h4.5a1 1 0 0 1 1 1v3.5zM9 14v6.5M15 16v4.5"/><path d="M12 2.2l.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2z"/>'],
    ['invite', 'Пригласить', '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.6"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.6"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.6"/><rect class="f" x="5.85" y="5.85" width="1.8" height="1.8" rx=".4"/><rect class="f" x="16.35" y="5.85" width="1.8" height="1.8" rx=".4"/><rect class="f" x="5.85" y="16.35" width="1.8" height="1.8" rx=".4"/><path d="M14 14v3.2M17.3 14h3.2v3.2M17.3 17.3v3.2h3.2M14 20.5h.1"/>']
  ];
  const ib = on => `<nav class="g-ib" aria-label="Разделы игры">${IB.map(([id, t, p]) => {
    const inner = `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${t}${id === 'gtasks' && openTasks() ? `<span class="n">${openTasks()}</span>` : ''}`;
    return id === 'invite' ? `<button type="button" class="inv" data-g="invite" aria-label="Пригласить друга">${inner}</button>` : `<a href="#${id}"${on === id ? ' class="on" aria-current="page"' : ''}>${inner}</a>`;
  }).join('')}</nav>`;

  // Нижнее меню приложения — Figma «menu-2»: Главная, Игры, Карта, Профиль, Ещё.
  const TB = {
    home: ['0 0 24 24', '<path d="M4.5 10.3 12 3.9l7.5 6.4v8.4a1.8 1.8 0 0 1-1.8 1.8H6.3a1.8 1.8 0 0 1-1.8-1.8z"/><path d="M12 20.4v-3.7"/>'],
    games: ['0 0 24 24', '<path d="M12 6.8C17.6 6.8 20.5 7.2 20.5 13.4S17.6 20 12 20 3.5 19.6 3.5 13.4 6.4 6.8 12 6.8z"/><path d="M12 6.8V5.5c0-.9.4-1.5 1.1-2.1"/><path d="M6.9 12l2.8 2.8M9.7 12l-2.8 2.8"/><circle class="f" cx="14.3" cy="13.4" r=".95"/><circle class="f" cx="16.3" cy="11.5" r=".95"/><circle class="f" cx="16.3" cy="15.3" r=".95"/><circle class="f" cx="18.2" cy="13.4" r=".95"/>'],
    map: ['0 0 24 24', '<path d="M12 21.2s-7-6.1-7-11.4a7 7 0 0 1 14 0c0 5.3-7 11.4-7 11.4z"/><circle cx="12" cy="9.8" r="2.6"/>'],
    me: ['0 0 24 24', '<circle cx="12" cy="7.6" r="4"/><path d="M4.5 20.5c.4-3.9 3.6-6.4 7.5-6.4s7.1 2.5 7.5 6.4"/>'],
    profile: ['0 0 24 24', '<circle cx="12" cy="12" r="8.8"/><circle class="f" cx="8.2" cy="12" r="1.35"/><circle class="f" cx="12" cy="12" r="1.35"/><circle class="f" cx="15.8" cy="12" r="1.35"/>'],
    txs: ['0 0 24 24', '<path d="M7 3h7l5 5v11.5a1.5 1.5 0 0 1-1.5 1.5h-10.5A1.5 1.5 0 0 1 5.5 19.5v-15A1.5 1.5 0 0 1 7 3z"/><path d="M14 3v5h5M9 13h6M9 16.5h4"/>']
  };
  function tabbar(page) {
    const tabs = S().simpleMode ? [['home', 'Главная'], ['txs', 'История'], ['profile', 'Ещё']] : [['home', 'Главная'], ['games', 'Игры'], ['map', 'Карта'], ['me', 'Профиль'], ['profile', 'Ещё']];
    const cur = has(page) ? tabOf(page) : ({smilepay: 'map', ranking: 'home', streak: 'home', freeze: 'home', frozen: 'home', task: 'games', quests: 'games', collection: 'me', txs: S().simpleMode ? 'txs' : 'profile'}[page] || page);
    return `<nav class="fx-tabbar" aria-label="Разделы Сбер Улыбки">${tabs.map(([id, label]) => `<a href="#${id}"${cur === id ? ' class="active" aria-current="page"' : ''}><svg class="tb-ic" viewBox="${TB[id][0]}" aria-hidden="true">${TB[id][1]}</svg><span>${label}</span></a>`).join('')}</nav>`;
  }

  /* ---------- маленькие детали кадров ---------- */
  const SPARK = 'M0-1C.08-.18.18-.08 1 0 .18.08.08.18 0 1-.08.18-.18.08-1 0-.18-.08-.08-.18 0-1Z';
  const SMILE = '<svg viewBox="0 0 24 24"><path d="M7.5 9.5v1M16.5 9.5v1M7 14c2.6 3.4 7.4 3.4 10 0" fill="none" stroke="#476400" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const spark = (x, y, s) => `<svg class="g-spark" style="--s:${s}px;left:${x}px;top:${y}px" viewBox="-1 -1 2 2" aria-hidden="true"><path d="${SPARK}"/></svg>`;
  const coin = (kind, s, x, y, r = -12, extra = '') => `<span class="g-coin ${kind === 'sm' ? 'sm' : ''} g-abs" aria-hidden="true" style="--s:${s}px;--r:${r}deg;left:${x}px;top:${y}px;z-index:3;${extra}">${kind === 'sm' ? SMILE : 'XP'}</span>`;
  const bolt = (x, y, s, r = 14) => `<svg class="g-bolt" aria-hidden="true" style="--s:${s}px;left:${x}px;top:${y}px;transform:rotate(${r}deg)" viewBox="0 0 40 60"><path d="M24 2 4 34h14l-4 24 22-34H22z" fill="url(#gx-boltg)" stroke="#9ACB14" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
  const badge = (name, s, x, y, r = 0, extra = '') => `<img class="g-sticker" src="art/badge-${name}.webp" alt="" style="width:${s}px;left:${x}px;top:${y}px;transform:rotate(${r}deg);${extra}">`;
  const sticker = (src, s, x, y, r = 0) => `<img class="g-sticker" src="${src}" alt="" style="width:${s}px;left:${x}px;top:${y}px;transform:rotate(${r}deg)">`;
  const xpChip = v => `<span class="g-xp"><span class="g-coin">XP</span>${v}</span>`;
  const card3 = (x, y, r, stroke, p, w = 50, h = 66) => `<span class="g-card3" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${r}deg)"><svg viewBox="0 0 24 24" style="stroke:${stroke}">${p}</svg></span>`;
  const CARD_P = {cards: '<rect x="3" y="6" width="10" height="14" rx="2" transform="rotate(-10 8 13)"/><rect x="11" y="4" width="10" height="14" rx="2" transform="rotate(8 16 11)"/>', snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>', heart: '<path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 8a4 4 0 0 1 7 2.4C19 15.6 12 20 12 20z"/>'};
  const cards3 = (pos, size) => card3(pos[0][0], pos[0][1], -12, '#6A57E8', CARD_P.cards, ...size) + card3(pos[1][0], pos[1][1], 4, '#21A038', CARD_P.snow, ...size) + card3(pos[2][0], pos[2][1], 15, '#E8558F', CARD_P.heart, ...size);

  /* ---------- Мира: внешность и настройки ---------- */
  const HAIRS = {green: ['#60EA68', '#0DB44C', '#A6FF36', '#0A8F3C', 'Зелёный'], pink: ['#FF8DC7', '#E5559F', '#FFC9E4', '#B8326F', 'Розовый'], violet: ['#A58BFF', '#7553E8', '#DCD2FF', '#5435B8', 'Сиреневый'],
    blue: ['#63C9FF', '#2A93E0', '#C4EEFF', '#1B6AAE', 'Голубой'], ginger: ['#FF9A4D', '#E36A1E', '#FFD3A6', '#B4480D', 'Рыжий'], blond: ['#FFE07A', '#E5B53A', '#FFF5C8', '#A9801C', 'Блонд'],
    dark: ['#4A4E69', '#2E3147', '#8186A8', '#1D1F2E', 'Тёмный'], frost: ['#EAF2FF', '#BFCDE6', '#FFFFFF', '#7E8CA8', 'Иней'], mint: ['#5FE3C0', '#25B48F', '#BDF8E9', '#13806A', 'Мятный']};
  const EYES = {violet: ['#8E69FF', '#B9A2F4', 'Фиолетовые'], blue: ['#3D7BFF', '#9CC2FF', 'Синие'], green: ['#18A957', '#8FE3A9', 'Зелёные'], brown: ['#8A4E26', '#D3A074', 'Карие'], pink: ['#E2569B', '#F7A8CF', 'Розовые'], grey: ['#55606E', '#B3BECA', 'Серые']};
  const HOODIES = {green: ['#0DB44C', '#0A8F3C', '#A6FF36', 'Зелёное'], violet: ['#8E69FF', '#6A47E0', '#D2C4FF', 'Фиолетовое'], pink: ['#FF7EB6', '#E0529A', '#FFC6E0', 'Розовое'],
    blue: ['#45ABFF', '#2580D6', '#BDE4FF', 'Голубое'], yellow: ['#FFD43B', '#E3AC12', '#FFF2A8', 'Жёлтое'], orange: ['#FF8A3D', '#E0661A', '#FFCBA3', 'Оранжевое'],
    black: ['#2D3B34', '#1C2621', '#5E7067', 'Чёрное'], white: ['#F2F6F4', '#CFDAD4', '#FFFFFF', 'Белое'], lime: ['#C8F53A', '#9DCB12', '#F0FFB8', 'Лаймовое']};
  const PANTS = {emerald: ['#1F5A47', '#17463A', 'Изумрудные'], navy: ['#2B3A67', '#1F2B4F', 'Тёмно-синие'], black: ['#26292C', '#16181A', 'Чёрные'], denim: ['#3F6FB5', '#30578F', 'Джинсы'],
    sand: ['#C9B48A', '#A8946B', 'Бежевые'], lilac: ['#7A62C9', '#5E49A8', 'Сиреневые'], grey: ['#6B7680', '#525B63', 'Серые'], berry: ['#8C2F4B', '#6E2239', 'Бордовые'], white: ['#E9EEF0', '#C9D2D6', 'Белые']};
  const SHOES = {violet: ['#8E69FF', '#7451E6', '#B9A2F4', 'Фиолетовые'], lime: ['#C8F53A', '#9DCB12', '#F0FFB8', 'Лаймовые'], white: ['#F2F6F4', '#CFDAD4', '#FFFFFF', 'Белые'],
    black: ['#2D3B34', '#1C2621', '#5E7067', 'Чёрные'], pink: ['#FF7EB6', '#E0529A', '#FFC6E0', 'Розовые'], blue: ['#45ABFF', '#2580D6', '#BDE4FF', 'Голубые'],
    orange: ['#FF8A3D', '#E0661A', '#FFCBA3', 'Оранжевые'], green: ['#0DB44C', '#0A8F3C', '#A6FF36', 'Зелёные'], yellow: ['#FFD43B', '#E3AC12', '#FFF2A8', 'Жёлтые']};
  const CHEEKS = [['none', 'Нет'], ['blush', 'Румянец'], ['hearts', 'Сердечки'], ['freckles', 'Веснушки'], ['stars', 'Звёздочки']];
  const ACC = [['none', 'Нет'], ['scarf', 'Шарф'], ['hat', 'Шапка'], ['mittens', 'Варежки'], ['clip', 'Заколка'], ['pin', 'Значок']];
  // Причёски: первая — у всех; остальные открываются с уровнем.
  const STYLES = [['bob', 'Каре', 0], ['buns', 'Пучки', 2], ['long', 'Длинные', 2], ['braids', 'Косички', 3], ['pony', 'Хвостик', 3], ['curly', 'Кудри', 4], ['spiky', 'Ёжик', 4], ['bowl', 'Шапочка', 4], ['ears', 'Ушки', 4]];
  const MDEF = {hair: 'green', style: 'bob', eyes: 'violet', cheeks: 'none', acc: [], hoodie: 'green', pants: 'emerald', shoes: 'violet', name: 'Мира'};
  const look = () => ({...MDEF, ...(S().mira || {}), acc: [...(S().mira?.acc || [])]});
  function mvars(m) {
    const h = HAIRS[m.hair] || HAIRS.green, e = EYES[m.eyes] || EYES.violet, g = HOODIES[m.hoodie] || HOODIES.green, p = PANTS[m.pants] || PANTS.emerald, s = SHOES[m.shoes] || SHOES.violet;
    const acc = new Set(m.acc || []);
    return `--mh1:${h[0]};--mh2:${h[1]};--mh3:${h[2]};--mh4:${h[3]};--me1:${e[0]};--me2:${e[1]};--mg1:${g[0]};--mg2:${g[1]};--mg3:${g[2]};--mlogo:${['lime', 'yellow', 'white'].includes(m.hoodie) ? '#0A8F3C' : '#D2FF3F'};` +
      `--mp1:${p[0]};--mp2:${p[1]};--ms1:${s[0]};--ms2:${s[1]};--ms3:${s[2]};${m.cheeks && m.cheeks !== 'none' ? `--ck-${m.cheeks}:inline;` : ''}` +
      `${acc.has('scarf') ? '--m-scarf:inline;' : ''}${acc.has('hat') ? '--m-hat:inline;' : ''}${acc.has('clip') ? '--m-clip:inline;' : ''}${acc.has('pin') ? '--m-pin:inline;' : ''}${acc.has('mittens') ? '--m-mitt:inline;--m-hand:none;' : ''}`;
  }
  const VB = {stand: '0 0 400 706', wave: '0 0 400 706', face: '0 0 288 316'};
  const mira = (kind, m, style = '') => `<svg class="g-mira" viewBox="${VB[kind]}" style="${mvars(m)}${style}" aria-hidden="true"><use href="#mira-${kind}"/></svg>`;
  const head = (x, y, w, extra = '') => mira('face', look(), `position:absolute;left:${x}px;top:${y}px;width:${w}px;z-index:2;${extra}`);
  const miraName = () => esc(look().name || 'Мира');

  /* ---------- прогресс ---------- */
  const xp = () => screens.xp();
  function lv() {
    const x = xp(), i = R.levelIndex(x), cur = R.LEVELS[i], nx = R.LEVELS[i + 1];
    return {x, i, n: i + 1, cur, nx, pct: nx ? Math.min(100, Math.round(x * 100 / nx.at)) : 100, left: nx ? nx.at - x : 0};
  }
  const cash = () => Math.round(R.cashbackTotal(S(), today()));
  const streak = () => screens.streak();
  const TASK_KEYS = ['coffee', 'groceries', 'weekly', 'transport'];
  const taskDone = k => R.taskDone(S(), today(), k);
  const openTasks = () => TASK_KEYS.filter(k => !taskDone(k)).length;
  const badges = () => R.badges(S(), today());
  const rankMe = () => S().lb?.me?.rank;
  const firstName = () => esc((S().nickname || '').trim().split(/\s+/)[0] || 'Гость');
  const TR = {а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya'};
  const handle = () => esc(S().handle || [...((S().nickname || '').trim().split(/\s+/)[0] || '').toLowerCase()].map(c => TR[c] ?? (/[a-z0-9_]/.test(c) ? c : '')).join('') || 'username');
  const MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const dShort = d => { const t = new Date(d * 864e5); return `${t.getUTCDate()} ${MON[t.getUTCMonth()]} ${t.getUTCFullYear()}`; };
  const dDot = d => { const t = new Date(d * 864e5); return `${t.getUTCDate()}.${t.getUTCMonth() + 1}`; };

  // Победы в мини-играх: +50 XP за первую победу дня в каждой игре (правило — в rewards.js).
  function miniWin(g) {
    const s = S(), d = today();
    s.miniWins = s.miniWins || [];
    if (s.miniWins.some(w => w.g === g && w.day === d)) return false;
    s.miniWins.push({g, day: d}); persist(); return true;
  }
  const wonToday = g => (S().miniWins || []).some(w => w.g === g && w.day === today());
  const rec = () => (S().records = S().records || {});
  // Приглашение друга — одно окно в игре и в профиле: QR-код, ссылка и одни условия.
  // В ссылке код задания «Вместе теплее» (его проверяет app.js): друг открывает ссылку — и задание у вас общее.
  const INVITE_TERMS = 'Покажите QR-код другу или отправьте ссылку. Когда вы оба заплатите улыбкой, каждый получит +100 XP.';
  const hex12 = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), n => n.toString(16).padStart(2, '0')).join('');
  const appUrl = () => (window.SMILE_CONFIG?.apiBase || location.origin + location.pathname.replace(/[^/]*$/, '')).replace(/\/?$/, '/');
  // Код игрока в приглашении — 12 hex-символов (как проверяет app.js); у демо-аккаунтов id устройства другой — тогда свой ключ.
  const myKey = () => /^[a-f0-9]{12}$/.test(S().device || '') ? S().device : (S().duoKey || (S().duoKey = hex12()));
  const duoPaid = () => !!S().duo && (S().events || []).some(e => e.day >= S().duo.start);
  function inviteUrl() {
    const s = S();
    if (s.duo && s.duo.owner === s.device && s.device !== myKey()) s.duo.owner = myKey();  // старое приглашение демо-аккаунта
    if (!s.duo) s.duo = {id: hex12(), owner: myKey(), start: today(), friend: false};
    persist();
    const d = s.duo, mine = d.owner === myKey();
    if (!mine && !duoPaid()) return '';  // друг ещё не заплатил — ответный код появится после оплаты
    return `${appUrl()}?duo=${mine ? `PX1-${d.owner}-${d.id}` : `PX2-${d.owner}-${d.id}-${myKey()}`}`;
  }
  function invite() {
    const url = inviteUrl(), d = S().duo, mine = d.owner === myKey(), paid = duoPaid();
    const st = !mine ? (paid ? '<p class="g-invs-st ok">Вы получили +100 XP. Покажите этот QR-код другу — и он получит +100 XP</p>' : '<p class="g-invs-st">Приглашение принято. Заплатите улыбкой — здесь появится QR-код для друга</p>')
      : duoDone() ? '<p class="g-invs-st ok">Выполнено · +100 XP вам и другу</p>'
      : `<p class="g-invs-st">Ваша оплата: ${paid ? 'есть' : 'ждём'} · Друг: ${d.friend ? 'заплатил' : 'ждём'}</p>`;
    show('Пригласить друга', `<section class="g-invs">
      <div class="g-invs-top">${mira('face', look(), 'width:60px;flex:none')}<p>${INVITE_TERMS}</p></div>
      ${st}
      ${url ? `<div class="g-invs-qr">${window.qrSVG ? window.qrSVG(url, {label: 'QR-код приглашения'}) : ''}</div>
      <div class="g-invs-link"><span>${esc(url.replace(/^https?:\/\//, ''))}</span><button type="button" data-g="invcopy">Скопировать</button></div>
      <button type="button" class="primary" data-g="invshare">Поделиться ссылкой</button>` : '<a class="primary" href="#map">Где платить улыбкой</a>'}</section>`);
  }

  /* ---------- холст и низ экрана ---------- */
  const canvas = (inner, {h = 762, dock = '', cls = '', label = ''} = {}) => `<div class="gx ${cls}" style="height:${h}px"${label ? ` role="region" aria-label="${label}"` : ''}>${inner}</div>${dock ? `<div class="gx-dock">${dock}</div>` : ''}`;
  const panel = on => `<div class="g-ibw">${ib(on)}</div>`;
  const fade = (h = 190) => `<div class="g-fade" style="height:${h}px"></div>`;

  /* ---------- 01 · главная игры ---------- */
  function pGames() {
    if (!S().gameIntro) return pIntro();
    const L = lv(), st = streak(), b = R.streakBonus(st), n = openTasks();
    return canvas(`
      <div class="g-aurora g-hero"><div class="fade"></div></div>
      <button class="g-rb" data-action="updates" style="left:18px;top:54px" aria-label="Уведомления">${I.bell}</button>
      <button class="g-rb" data-g="gmenu" style="right:18px;top:54px" aria-label="Ещё">${I.kebab}</button>
      <div class="g-who"><b>@${handle()}</b><a class="g-chip" href="#glevel">${L.n} уровень</a></div>
      <a href="#mira" aria-label="Настроить Миру">${head(94, 125, 144)}</a>
      ${spark(40, 140, 34)}${spark(282, 238, 26)}${spark(64, 252, 20)}${spark(268, 120, 18)}
      <div class="g-cnt"><div><small>кэшбек</small><b>${fmt(cash())} ₽ <span class="g-coin sm" style="--r:-8deg">${SMILE}</span></b></div><i></i><div><small>опыт</small><b><span class="g-coin" style="--r:-8deg">XP</span> ${fmt(L.x)}</b></div></div>
      <a class="g-pill" href="#map">${I.pin}Где платить улыбкой</a>
      <a class="g-lvl" href="#glevel"><span class="g-bar"><i style="width:${L.pct}%"></i></span><span class="lb"><span>Уровень ${L.n} · ${fmt(L.x)} XP</span><span>${L.nx ? `${L.nx.name} · ${fmt(L.nx.at)} XP` : 'Высший уровень'}</span></span></a>
      <div class="g-cards2">
        <a class="c" href="#gtasks">${badge('coffee', 50, 8, -20, -14)}${badge('sparkle', 40, 52, -14, 10)}${n ? `<span class="n">${n}</span>` : ''}<b>Задания</b></a>
        <a class="c" href="#minis">${coin('xp', 40, 14, -16, -16)}${coin('sm', 32, 58, -6, 12)}${bolt(96, -18, 26, 18)}<b>Игры</b></a>
      </div>
      <a class="g-banner" href="#streak"><b>${st} ${dayWord(st)}</b><small>серия оплат улыбкой</small>
        <span class="g-chip g-abs" style="right:12px;top:12px">${b ? `+${fmtRate(b)}% к кэшбеку` : `+${fmtRate(R.STREAK[0].bonus)}% с ${R.STREAK[0].days} дней`}</span>${badge('bolt', 64, 228, 26, 12)}</a>`, {h: 850, dock: fade() + panel(''), label: 'Игра'});
  }

  /* ---------- 02 · игры ---------- */
  function pGameList() {
    return canvas(`
      <div class="g-title">Игры</div>
      <a class="g-aurora g-gcard" href="#games">
        ${head(83, 27, 144)}
        ${coin('xp', 62, 6, 14, -18)}${coin('sm', 50, 14, 214, 14)}${bolt(256, 188, 42, 18)}${coin('sm', 36, 262, 26, -24)}
        ${spark(232, 120, 22)}${spark(30, 150, 16)}
        <h2>${miraName()}</h2>
        <p>Расти Улыбку оплатами, играй в мини-игры, выполняй задания и <b>получай кэшбек</b></p>
        <span class="go">${I.arrow}</span></a>
      <a class="g-gcard2" href="#minis">${cards3([[178, 16], [222, 8], [264, 20]], [44, 58])}
        <b class="g-abs" style="left:18px;top:26px;font-size:20px;line-height:26px">Северные пары</b>
        <small class="g-abs" style="left:18px;top:53px;font-size:11.66px;opacity:.9">мини-игра · +50 XP</small></a>`, {label: 'Игры'});
  }

  /* ---------- фон знакомства с игрой 03–05 ---------- */
  function roomScene(pct) {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({length: 60}, () => `${Math.round(rnd() * 342)}px ${Math.round(rnd() * 330 + 40)}px 0 ${rnd() > .8 ? 1 : 0}px rgba(255,255,255,${(.35 + rnd() * .6).toFixed(2)})`).join(',');
    return `<div class="g-aurora night g-room">
      <i class="g-stars" style="box-shadow:${stars}"></i>
      <div class="g-hill" style="left:-160px;width:480px;top:488px;height:420px;background:linear-gradient(180deg,#F5F2FF,#D3CBFA)"></div>
      <div class="g-hill" style="left:120px;width:420px;top:520px;height:380px;background:linear-gradient(180deg,#E9F8EF,#C3E6D3)"></div>
      <svg class="g-ring" viewBox="0 0 270 270" aria-hidden="true"><circle cx="135" cy="135" r="122" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="10"/><circle cx="135" cy="135" r="122" fill="none" stroke="#D2FF3F" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(766.5 * pct / 100).toFixed(1)} 1000" transform="rotate(-90 135 135)"/></svg>
      ${head(99, 239, 144, 'filter:drop-shadow(0 14px 22px rgba(0,0,0,.35))')}
      ${spark(36, 196, 26)}${spark(290, 250, 20)}${spark(270, 160, 14)}
    </div>`;
  }
  let obStep = 0;
  const OB = [
    {h: 'Привет!', p: () => `Здесь можно весело провести время и получать больше кэшбэка. С тобой в команде — ${miraName()}. Узнай, как подняться в рейтинге Якутска и получить максимум выгоды!`, b: 'Как играть',
      art: () => `${head(81, 21, 144)}${spark(34, 40, 28)}${spark(266, 196, 22)}${spark(250, 30, 16)}`},
    {h: 'Как играть', p: () => 'Плати улыбкой, выполняй задания и играй в мини-игры. За задания — опыт и бейджи, а бейджи прибавляют процент к кэшбеку.', b: 'Далее', dots: 0,
      art: () => `${head(81, 21, 144)}${coin('xp', 66, 28, 150, -16)}${bolt(96, 168, 34, 20)}${coin('sm', 58, 214, 156, 12)}${spark(250, 40, 20)}`},
    {h: 'Бонусы за игру', p: () => 'Каждую неделю тройка лидеров Якутска получает до 300 XP, кэшбэк 10% на неделю и заморозку серии. Копи XP в заданиях и мини-играх, чтобы попасть в топ.', b: 'Хорошо', dots: 1,
      art: () => `${coin('xp', 128, 44, 34, -14)}${coin('sm', 96, 172, 128, 10)}${spark(40, 190, 22)}${spark(262, 50, 26)}`}
  ];
  // Знакомство с игрой (03–05): при первом входе поверх главной игры.
  function pIntro() {
    const s = OB[Math.min(obStep, OB.length - 1)];
    return canvas(`<div class="g-blur" aria-hidden="true">${roomScene(lv().pct)}<div class="g-abs" style="left:16px;right:16px;top:606px">${ib('')}</div></div>
        <div class="g-ob" role="dialog" aria-labelledby="g-ob-h"><div class="g-aurora art">${s.art()}</div><h2 id="g-ob-h">${s.h}</h2><p>${s.p()}</p>
          ${s.dots === undefined ? '' : `<div class="dots"><i class="${s.dots === 0 ? 'on' : ''}"></i><i class="${s.dots === 1 ? 'on' : ''}"></i></div>`}
          <button class="btn" data-g="obnext">${s.b}</button></div>`, {cls: 'g-dark', label: 'Знакомство с игрой'});
  }

  /* ---------- 07–09 · задания и бейджи ---------- */
  const TK = {
    coffee: {st: 'art/badge-coffee.webp', ds: 'Оплатите улыбкой в любой кофейне', dl: 'до конца дня', long: 'Оплатите улыбкой в любой кофейне Якутска. Задание засчитается сразу после оплаты — опыт придёт в уведомлении.', cat: 'coffee', w: ['кофейня', 'кофейни', 'кофеен']},
    groceries: {st: 'art/st/groceries.svg', ds: 'В магазине с терминалом улыбки', dl: 'до конца дня', long: 'Оплатите улыбкой продукты в магазине с терминалом улыбки. Опыт придёт сразу после оплаты.', cat: 'groceries', w: ['магазин', 'магазина', 'магазинов']},
    weekly: {st: 'art/st/calendar.svg', ds: 'В любых терминалах улыбки', dl: 'до воскресенья', long: 'Три оплаты улыбкой за неделю — в любых терминалах. Неделя начинается в понедельник.', cat: '', w: ['терминал', 'терминала', 'терминалов']},
    transport: {st: 'art/st/ticket.svg', ds: 'Автобус или такси по Якутску', dl: 'до конца дня', long: 'Оплатите улыбкой поездку на автобусе или такси по Якутску. Поездка дешевле 100 ₽ тоже засчитается.', cat: 'transport', w: ['перевозчик', 'перевозчика', 'перевозчиков']}
  };
  const taskInfo = k => k === 'weekly' ? R.WEEKLY : R.TASKS[k];
  const nearPartners = k => { const c = TK[k].cat, list = catalog.partners.filter(p => p.id.startsWith('ykt-') && (!c || p.category === c)); return {n: list.length, max: Math.max(0, ...list.map(p => screens.partnerRate(p)))}; };
  function tasksHead(tab) {
    const B = badges();
    return `<div class="g-aurora g-th">${coin('xp', 62, 214, 74, -16)}${badge('coffee', 58, 272, 118, 12)}${spark(196, 150, 18)}${spark(302, 82, 14)}<h1>Задания</h1></div>
      <button class="g-rb" data-g="back" data-id="games" style="left:14px;top:54px" aria-label="Назад">${I.back}</button><button class="g-rb" data-g="help" style="right:14px;top:54px" aria-label="Как играть">${I.help}</button>
      <span class="g-abs" style="left:50%;top:60px;transform:translateX(-50%);z-index:5">${xpChip(fmt(xp()))}</span>
      <div class="g-seg" role="tablist" style="top:208px"><button role="tab" aria-selected="${tab === 'tasks'}" class="${tab === 'tasks' ? 'on' : ''}" data-g="tab" data-id="gtasks">Задания<em>${openTasks()}</em></button><button role="tab" aria-selected="${tab === 'badges'}" class="${tab === 'badges' ? 'on' : ''}" data-g="tab" data-id="gbadges">Бейджи<em>${B.filter(b => b.won).length} из ${B.length}</em></button></div>`;
  }
  function nextCard() {
    const st = streak(), best = R.bestStreak(S(), today()), b = R.STREAK.find(x => x.days > best);
    if (b) return `<a class="g-next" href="#streak"><img src="art/badge-${b.art}.webp" alt=""><div><b>${b.badge} — ближайший бейдж</b><small>Серия ${st} из ${b.days} ${dayWord(b.days)} · +${fmtRate(b.bonus)}% к кэшбеку</small><span class="g-bar"><i style="width:${Math.round(st * 100 / b.days)}%"></i></span></div></a>`;
    const L = lv();
    return `<a class="g-next" href="#glevel"><img src="art/badge-pioneer.webp" alt=""><div><b>${L.nx ? `Уровень «${L.nx.name}»` : 'Все бейджи серии собраны'}</b><small>${L.nx ? `Ещё ${fmt(L.left)} XP · ${L.nx.gives}` : 'Держите серию — кэшбэк остаётся выше'}</small><span class="g-bar"><i style="width:${L.pct}%"></i></span></div></a>`;
  }
  const taskRows = () => `<div class="g-rows">${TASK_KEYS.map(k => {
    const t = taskInfo(k), d = taskDone(k);
    return `<button class="g-row ${d ? 'done' : ''}" data-g="task" data-id="${k}"><img class="st" src="${TK[k].st}" alt=""><span><b>${t.title}</b><span class="ds">${TK[k].ds}</span></span><span class="rw">${xpChip('+' + t.xp)}</span><span class="dl">${d ? 'выполнено' : TK[k].dl}${I.clock}</span></button>`;
  }).join('')}</div>`;
  const pTasks = () => canvas(`${tasksHead('tasks')}${nextCard()}${taskRows()}`, {h: 880, dock: fade() + panel('gtasks'), label: 'Задания'});
  let taskKey = 'coffee';
  function pTaskSheet() {
    const k = TK[taskKey] ? taskKey : 'coffee', t = taskInfo(k), d = taskDone(k), near = nearPartners(k);
    const art = k === 'coffee' ? badge('coffee', 128, 40, 36, -10) : sticker(TK[k].st, 128, 40, 34, -8);
    return canvas(`${tasksHead('tasks')}${taskRows()}<button class="g-dim" data-g="back" data-id="gtasks" aria-label="Закрыть"></button>
      <div class="g-bs" role="dialog" aria-labelledby="g-bs-h"><div class="g-aurora art"><i class="g-grab"></i>${art}${head(186, 41, 111)}${spark(150, 30, 24)}${spark(30, 150, 18)}${coin('xp', 44, 286, 18, 16)}</div>
        <h2 id="g-bs-h" style="font-size:${Math.max(19, Math.min(28, Math.floor(28 * 12 / t.title.length)))}px;white-space:nowrap">${t.title}</h2><span class="rw">${xpChip('+' + t.xp)}</span>
        <p>${TK[k].long}</p>
        <span class="dl">${I.clock}${d ? 'выполнено сегодня' : TK[k].dl}</span>
        <div class="g-near">${I.pin}<span>${near.n} ${plural(near.n, ...TK[k].w)} рядом с вами</span><b>до ${fmtRate(near.max)}% кэшбэка</b></div>
        <button class="g-gbtn" data-action="paytask" data-id="${k}" style="bottom:24px">${d ? 'Выполнено · ещё раз' : 'Приступить к заданию'}</button></div>`, {label: t.title});
  }
  function pBadges() {
    const B = badges(), won = B.filter(b => b.won).length;
    return canvas(`${tasksHead('badges')}
      <div class="g-bhead"><b>Получено ${won} из ${B.length}</b><small>дают +% к кэшбеку</small></div>
      <div class="g-bgrid">${B.map(b => `<button class="${b.won ? '' : 'off'}" data-g="badge" data-id="${b.id}"><img src="art/badge-${b.art}.webp" alt=""><b>${b.title}</b>${b.won ? '<small class="ok">Получен</small>' : `${b.value ? `<span class="g-bar"><i style="width:${Math.round(b.value * 100 / b.target)}%"></i></span>` : '<span class="g-bar"><i style="width:0"></i></span>'}<small>${b.value} из ${b.target}${b.id.startsWith('streak') ? ' ' + dayWord(b.target) : b.id === 'city' ? ' мест' : ''}</small>`}</button>`).join('')}</div>`,
    {dock: fade() + panel('gtasks'), label: 'Бейджи'});
  }

  /* ---------- 10 · мини-игры ---------- */
  let minisTab = 'games';
  const letterTile = (x, y, r, ch, color) => `<span class="g-card3 g-ltile" style="left:${x}px;top:${y}px;transform:rotate(${r}deg);color:${color}">${ch}</span>`;
  const towerArt = () => [[80, 112, '#63C9FF'], [58, 94, '#A58BFF'], [36, 78, '#D2FF3F']].map(([y, w, c]) => [262 - w / 2, y, w, c]).map(([x, y, w, c]) => `<i class="g-tblock" style="left:${x}px;top:${y}px;width:${w}px;background:${c}"></i>`).join('') + head(240, -6, 44, 'transform:rotate(-6deg)');
  const MINI = {
    cross: {t: 'Кроссворд', bg: 'linear-gradient(135deg,#FFB4DA 0%,#B48CFF 100%)', sub: () => wonToday('cross') ? 'Разгадан сегодня · есть ещё' : 'Северные слова',
      art: () => `${letterTile(160, 18, -12, 'У', '#6A57E8')}${letterTile(208, 8, 4, 'Л', '#21A038')}${letterTile(256, 22, 14, 'Ы', '#E8558F')}`},
    pairs: {t: 'Пары карточек', bg: 'linear-gradient(135deg,#9A86FF 0%,#6AA8FF 100%)', sub: () => `Уровень ${pairsLevel()} · запомни и найди`,
      art: () => `${card3(150, 18, -12, '#6A57E8', CARD_P.cards)}${card3(202, 8, 4, '#21A038', CARD_P.snow)}${card3(252, 22, 15, '#E8558F', CARD_P.heart)}`},
    tower: {t: 'Построй башню', bg: 'linear-gradient(135deg,#7FE6A2 0%,#2FBF74 100%)', sub: () => rec().tower?.best ? `Рекорд: ${rec().tower.best} ${plural(rec().tower.best, 'этаж', 'этажа', 'этажей')}` : 'Ставь льдинки ровно',
      art: () => `${towerArt()}${coin('sm', 30, 168, 44, -10)}${coin('xp', 28, 132, 10, 14)}`}
  };
  function pMinis() {
    const top = `<div class="g-mh"><b>Игры</b>${xpChip(fmt(xp()))}</div>
      <div class="g-seg" role="tablist" style="top:100px"><button role="tab" aria-selected="${minisTab === 'games'}" class="${minisTab === 'games' ? 'on' : ''}" data-g="mtab" data-id="games">Игры</button><button role="tab" aria-selected="${minisTab === 'records'}" class="${minisTab === 'records' ? 'on' : ''}" data-g="mtab" data-id="records">Рекорды</button></div>`;
    if (minisTab === 'records') {
      const r = rec(), pb = r.pairs || {}, cb = r.cross || {}, tb = r.tower || {};
      const best = Object.values(pb).length ? Math.min(...Object.values(pb)) : 0;
      return canvas(`${top}<div class="g-rec">
        <div><img src="art/st/receipt.svg" alt=""><span><b>Кроссворд</b><small>${cb.solved ? `разгадано · лучшее время ${mmss(cb.best || 0)}` : 'ещё не разгадан'}</small></span><em>${cb.solved || '—'}</em></div>
        <div><img src="art/st/sparkles.svg" alt=""><span><b>Пары карточек</b><small>${best ? `меньше всего ходов · уровень ${pairsLevel()}` : 'ещё не сыграно'}</small></span><em>${best || '—'}</em></div>
        <div><img src="art/st/star.svg" alt=""><span><b>Построй башню</b><small>${tb.best ? `этажей в самой высокой башне` : 'ещё не построена'}</small></span><em>${tb.best || '—'}</em></div></div>
        <p class="g-rec-note">За первую победу дня в каждой игре — +50 XP. Опыт поднимает уровень и место в рейтинге Якутска.</p>`, {h: 790, dock: fade() + panel('minis'), label: 'Рекорды'});
    }
    return canvas(`${top}${['cross', 'pairs', 'tower'].map((g, i) => {
      const m = MINI[g], won = wonToday(g);
      return `<a class="g-mg" href="#${g}" style="top:${160 + i * 160}px;background:${m.bg}">${m.art()}<b>${m.t}</b><small>${m.sub()}</small><span class="play${won ? ' done' : ''}">${won ? 'Сыграть ещё' : 'Играть · +50 XP'}</span></a>`;
    }).join('')}`, {h: 790, dock: fade() + panel('minis'), label: 'Мини-игры'});
  }

  /* ---------- 11 · рейтинг ---------- */
  function pRank() {
    const lb = S().lb, me = lb?.me, L = lv();
    const DEMO = [[1, 'Алексей', 4100], [2, 'Дмитрий', 3474], [3, 'Алиса', 3404], [4, 'Макс', 3311]];
    const top = lb?.top?.length ? lb.top.slice(0, 4).map(r => [r.rank, esc(r.name) + (r.me ? ' · вы' : ''), r.smiles]) : DEMO;
    const mine = me ? [me.rank, me.smiles] : [rankMe() || 143, L.x];
    const left = lb?.endsAt ? Math.max(0, Math.ceil((lb.endsAt - Date.now()) / 864e5)) : 7 - ((today() + 3) % 7);
    const ws = R.weekStart(today());
    return canvas(`<div class="g-aurora g-hero" style="height:300px;--glow:100%;--glow-y:38%;--band-y:8%"><div class="fade"></div></div><div class="g-rk">
      <img class="g-abs" src="art/podium-v2.svg" alt="" style="left:61px;top:44px;width:220px;z-index:2">
      <h1>Топ-100 Якутска</h1><p>Рейтинг обнуляется в понедельник. XP за оплаты улыбкой и задания поднимает вас выше.</p>
      <span class="upd">рейтинг обновится через <b>${left} ${dayWord(left)}</b></span>
      <div class="g-rlist">${top.map(([n, t, v]) => `<div><i>${n}</i><span>${t}</span>${fmt(v)}</div>`).join('')}<div class="me"><i>${mine[0]}</i><span>Вы</span>${fmt(mine[1])}</div></div>
      <div class="g-week"><b>Топ недели ${dDot(ws)} – ${dDot(ws + 6)}</b><p>1 место — +300 XP и кэшбэк 10% на неделю, 2 место — +200 XP и заморозка серии, 3 место — +100 XP и заморозка. Город-победитель — +50 XP каждому.</p></div>
      </div>`, {h: 1080, dock: fade() + panel('grank'), label: 'Рейтинг'});
  }

  /* ---------- профиль ---------- */
  function pMe() {
    const L = lv(), m = look(), B = badges(), won = B.filter(b => b.won), st = streak(), C = 2 * Math.PI * 64.5;
    const order = ['coffee', 'sparkle', 'bolt', 'pioneer', 'podium', 'party'];
    const shelf = [...B].sort((a, b) => (b.won - a.won) || order.indexOf(a.art) - order.indexOf(b.art));
    return canvas(`
      <div class="g-aurora g-hero" style="height:380px;--glow:100%;--glow-y:30%;--band-y:6%"><div class="fade"></div></div>
      <button class="g-rb" data-g="share" style="left:18px;top:54px" aria-label="Поделиться">${I.share}</button><button class="g-rb" data-action="settings" style="right:18px;top:54px" aria-label="Настройки">${I.gear}</button>
      <a class="g-ring2" href="#mira" style="top:56px" aria-label="Настроить Миру">
        <svg class="arc" viewBox="0 0 136 136" aria-hidden="true"><circle cx="68" cy="68" r="64.5" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="7"/><circle cx="68" cy="68" r="64.5" fill="none" stroke="url(#gx-ring)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * L.pct / 100).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 68 68)"/></svg>
        <span class="in">${mira('face', m, 'position:absolute;width:111px;left:5px;top:4px')}</span><span class="lv">${L.n}</span><span class="ed" title="Настроить Миру">${I.brush}</span></a>
      ${spark(66, 112, 28)}${spark(262, 86, 18)}${spark(254, 178, 22)}
      <div class="g-nm3" style="top:202px"><b>${firstName()}</b><small>@${handle()}</small></div>
      <div class="g-chipw" style="top:256px"><a class="g-chip" href="#glevel">${L.cur.name} · ${L.n} уровень</a></div>
      <a class="g-plvl" href="#glevel" style="top:294px"><span class="g-bar"><i style="width:${L.pct}%"></i></span><span class="lb"><span>${fmt(L.x)} XP</span><span>${L.nx ? `до «${L.nx.name}» ещё ${fmt(L.left)} XP` : 'высший уровень'}</span></span></a>
      <div class="g-st3" style="top:346px"><a href="#streak"><span class="ic l">${I.flame}</span><b>${st} ${dayWord(st)}</b><small>серия</small></a><a href="#gach"><span class="ic v">${I.medal}</span><b>${won.length} из ${B.length}</b><small>бейджей</small></a><a href="#grank"><span class="ic">${I.trophy}</span><b>${rankMe() || '—'}</b><small>в рейтинге</small></a></div>
      <a class="g-pcard" href="#gach" style="top:444px;height:106px"><span class="hd"><b>Мои бейджи</b><small>Все ${B.length} ›</small></span><span class="g-bdg">${shelf.map(b => `<img src="art/badge-${b.art}.webp" alt="${b.title}${b.won ? '' : ' — не получен'}" class="${b.won ? '' : 'lock'}">`).join('')}</span></a>
      <button class="g-inv" data-action="duo" style="top:562px;height:96px;text-align:left"><b>Пригласи друга</b><small>+100 XP тебе и другу</small>${coin('xp', 54, 216, 18, -14)}${coin('sm', 38, 262, 44, 12)}${spark(200, 58, 18)}</button>`, {label: 'Профиль'});
  }

  /* ---------- достижения ---------- */
  function achievements() {
    const s = S(), L = screens.ledger().slice().sort((a, b) => a.day - b.day), pays = R.full(s).slice().sort((a, b) => a.day - b.day);
    let acc = 0; const lvDay = {};
    for (const e of L) { acc += e.xp; R.LEVELS.forEach((l, i) => { if (acc >= l.at && lvDay[i] === undefined) lvDay[i] = e.day; }); }
    let cb = 0, cbDay;
    for (const e of s.events.filter(e => e.cashback && !e.refunded).sort((a, b) => a.day - b.day)) { cb += e.cashback; if (cb >= 500) { cbDay = e.day; break; } }
    const day = key => L.find(e => e.key === key)?.day;
    return [
      ['smile', 'Первая улыбка', 'Заплатите улыбкой первый раз', pays[0]?.day],
      ['snow', 'Снежинка', 'Наберите 300 XP — уровень «Снежинка»', lvDay[1]],
      ['streak', 'Серия 7 дней', 'Платите улыбкой 7 дней подряд', day('streak-7')],
      ['mitten', 'Без варежек', '10 оплат улыбкой: платите, не снимая варежек', pays[9]?.day],
      ['aurora', 'Северное сияние', 'Платите улыбкой 14 дней подряд', day('streak-14')],
      ['cashback', 'Кэшбэк', 'Получите 500 ₽ кэшбэка за оплаты улыбкой', cbDay],
      ['friend', 'Вместе теплее', 'Пригласите друга и заплатите вместе', duoDone() ? s.duo?.start : undefined],
      ['frost', 'Иней', 'Наберите 800 XP — уровень «Иней»', lvDay[2]]
    ].map(([id, t, how, d]) => ({id, t, how, d, got: d !== undefined}));
  }
  function pAch() {
    const A = achievements(), got = A.filter(a => a.got).length, rows = Math.ceil(A.length / 2);
    return canvas(`<button class="g-rb" data-g="back" data-id="me" style="left:16px;top:52px" aria-label="Назад">${I.back}</button>
      <div class="g-h1x" style="top:104px">Достижения</div>
      <div class="g-sub" style="top:150px"><span><b>${got} из ${A.length}</b> собрано</span><span class="g-bar"><i style="width:${got * 100 / A.length}%"></i></span></div>
      <div class="g-ach" style="top:184px">${A.map(a => `<button class="${a.got ? '' : 'off'}" data-g="ach" data-id="${a.id}"><img src="art/b2/badge-${a.id}${a.got ? '' : '-off'}.svg" alt=""><small>${a.got ? dShort(a.d) : 'Не получен'}</small><b>${a.t}</b></button>`).join('')}</div>`,
    {h: 184 + rows * 212 + 40, dock: fade(120), label: 'Достижения'});
  }

  /* ---------- уровень ---------- */
  const LV_BADGE = ['smile', 'snow', 'frost', 'aurora', 'cashback'];
  function pLevel() {
    const L = lv(), s = S(), played = !!s.gamesWon || (s.miniWins || []).some(w => w.g === 'pairs');
    const T = [['weekly', taskDone('weekly'), '3 оплаты улыбкой', `+${R.WEEKLY.xp} XP`], ['pairs', played, 'Сыграть в «Пары»', '+50 XP'], ['duo', duoDone(), 'Пригласить друга', '+100 XP']];
    const nx = L.nx;
    return canvas(`<div class="g-lvhero"></div>
      <button class="g-rb w" data-g="back" data-id="me" style="left:16px;top:52px" aria-label="Назад">${I.back}</button>
      <div class="g-lvchip2" style="top:62px"><span>${L.n} уровень</span></div>
      <div class="g-lvt" style="top:96px">${L.cur.name}</div>
      ${spark(40, 170, 30)}${spark(282, 150, 22)}${spark(268, 252, 16)}
      ${mira('wave', look(), 'position:absolute;left:20px;top:119px;width:283px;z-index:1')}
      <div class="g-lvsheet">
        <h3 style="top:18px">Прогресс уровня ›</h3>
        <div class="g-pbar" style="top:52px"><i style="width:${L.pct}%">${L.pct}%</i><em${L.pct > 62 ? ' class="on"' : ''}>${fmt(L.x)} / ${fmt(nx ? nx.at : L.cur.at)} XP</em></div>
        <div class="g-cap2" style="top:88px">${nx ? `Ещё ${fmt(L.left)} XP до уровня «${nx.name}»` : 'Это высший уровень — все привилегии открыты'}</div>
        <h3 style="top:124px">Задания уровня</h3>
        <div class="g-tasks" style="top:158px">${T.map(([id, d, t, x]) => `<div class="${d ? 'done' : ''}" ${d ? '' : `data-g="lvtask" data-id="${id}" role="button" tabindex="0"`}><span class="g-cb ${d ? 'on' : ''}">${d ? I.check : ''}</span><span class="t">${t}</span><span class="g-xpp">${x}</span></div>`).join('')}</div>
        <div class="g-rew" style="top:320px"><img src="art/b2/badge-${LV_BADGE[Math.min(L.i + 1, LV_BADGE.length - 1)]}.svg" alt=""><div><b>${nx ? `Награда за «${nx.name}»` : `Награда «${L.cur.name}»`}</b>${nx ? `${L.i + 1 <= 2 ? `бейдж «${nx.name}» и ` : ''}${esc(nx.gives)}` : esc(L.cur.gives)}</div></div>
      </div>`, {label: 'Уровень'});
  }

  /* ---------- настройка Миры ---------- */
  let ed = null;
  const TABS = {o: ['Цвет волос', 'Причёска', 'Глаза', 'Румянец'], c: ['Аксессуары', 'Худи', 'Штаны', 'Кроссовки']};
  const CK = `<span class="g-ckm">${I.check}</span>`;
  const sw = (id, key, bg, name, sel, extra = '') => `<button class="o sw ${sel ? 'sel' : ''}" data-g="eset" data-k="${key}" data-id="${id}" aria-label="${name}" aria-pressed="${sel}" style="background:${bg};${extra}">${sel ? CK : ''}</button>`;
  function edOpts() {
    const m = ed.m, t = TABS[ed.mode][ed.tab], lvl = lv().n;
    if (t === 'Цвет волос') return Object.entries(HAIRS).map(([id, h]) => sw(id, 'hair', `linear-gradient(135deg, ${h[2]} 0 18%, ${h[0]} 18%)`, h[4], m.hair === id, id === 'frost' ? 'box-shadow:inset 0 0 0 1.5px #DCE4EF' : '')).join('');
    if (t === 'Причёска') return STYLES.map(([id, n, need]) => {
      const open = need === 0, sel = m.style === id;
      return `<button class="o gt ${sel ? 'sel' : ''} ${open ? '' : 'lock'}" data-g="${open ? 'eset' : 'elocked'}" data-k="style" data-id="${id}" data-need="${need}" aria-label="Причёска «${n}»${open ? '' : ', закрыта'}"><img src="art/mira/hair-${id}.svg" alt="">${sel ? CK : ''}${open ? '' : `<span class="lk">${I.lock}${lvl >= need + 1 ? 'скоро' : need + 1 + ' ур.'}</span>`}</button>`;
    }).join('');
    if (t === 'Глаза') return Object.entries(EYES).map(([id, e]) => sw(id, 'eyes', `radial-gradient(circle at 50% 55%, ${e[1]} 0 22%, ${e[0]} 23% 46%, #fff 47%)`, e[2] + ' глаза', m.eyes === id)).join('');
    if (t === 'Румянец') return CHEEKS.map(([id, n]) => `<button class="o gt big ${m.cheeks === id ? 'sel' : ''}" data-g="eset" data-k="cheeks" data-id="${id}" aria-pressed="${m.cheeks === id}"><img src="art/mira/cheeks-${id}.svg" alt=""><small>${n}</small>${m.cheeks === id ? CK : ''}</button>`).join('');
    if (t === 'Аксессуары') return ACC.map(([id, n]) => { const sel = id === 'none' ? !m.acc.length : m.acc.includes(id); return `<button class="o gt big ${sel ? 'sel' : ''}" data-g="eacc" data-id="${id}" aria-pressed="${sel}"><img src="art/mira/acc-${id}.svg" alt=""><small>${n}</small>${sel ? CK : ''}</button>`; }).join('');
    const P = {Худи: [HOODIES, 'hoodie', 3], Штаны: [PANTS, 'pants', 2], Кроссовки: [SHOES, 'shoes', 3]}[t];
    return Object.entries(P[0]).map(([id, c]) => sw(id, P[1], c[0], c[P[2]], m[P[1]] === id, ['white'].includes(id) ? 'box-shadow:inset 0 0 0 1.5px #DCE4E0' : '')).join('');
  }
  function pMira() {
    if (!ed) ed = {mode: 'o', tab: 0, m: look()};
    const tabs = TABS[ed.mode];
    return canvas(`<div class="g-stage"></div>
      ${spark(44, 150, 24)}${spark(280, 120, 18)}${spark(290, 280, 14)}${spark(36, 300, 14)}
      <button class="g-rb" data-g="eback" style="left:16px;top:52px" aria-label="Назад">${I.back}</button>
      <div class="g-seg2" role="tablist" style="top:54px"><button role="tab" aria-selected="${ed.mode === 'o'}" class="${ed.mode === 'o' ? 'on' : ''}" data-g="emode" data-id="o">Образ</button><button role="tab" aria-selected="${ed.mode === 'c'}" class="${ed.mode === 'c' ? 'on' : ''}" data-g="emode" data-id="c">Одежда</button></div>
      <button class="g-rb" data-g="ereset" style="right:16px;top:52px" aria-label="Сбросить">${I.reset}</button>
      ${mira('stand', ed.m, 'position:absolute;left:80px;top:62px;width:182px;z-index:2')}
      <button class="g-namec" data-g="ename" style="left:16px;top:340px;z-index:3">${esc(ed.m.name || 'Мира')}${I.pen}</button>
      <div class="g-csheet" style="z-index:4"></div>
      <div class="g-ctabs" role="tablist" style="z-index:5">${tabs.map((t, i) => `<button role="tab" aria-selected="${i === ed.tab}" class="${i === ed.tab ? 'on' : ''}" data-g="etab" data-id="${i}">${t}</button>`).join('')}</div>
      <div class="g-opts" style="z-index:5">${edOpts()}</div>`, {dock: '<button class="g-save" data-g="esave">Сохранить</button>', label: 'Настройка Миры'});
  }

  /* ---------- мини-игра 1 · Пары карточек ---------- */
  const PAIR_ART = ['snowflake', 'coffee', 'smile', 'heart', 'star', 'moon', 'sparkles', 'lightning', 'flame', 'pine'];
  const PAIR_LV = [null, {cols: 4, pairs: 6, show: 5}, {cols: 4, pairs: 8, show: 7}, {cols: 5, pairs: 10, show: 9}];  // show — секунд на запоминание
  const pairsLevel = () => Math.min(3, S().pairsLevel || 1);
  let pg = null;  // текущая партия в «Парах»
  function pairsNew() {
    const L = PAIR_LV[pairsLevel()], pick = [...PAIR_ART].sort(() => Math.random() - .5).slice(0, L.pairs), deck = [...pick, ...pick];
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    pg = {lvl: pairsLevel(), deck, open: [], ok: [], moves: 0, t0: 0, t1: 0, lock: false, res: null, phase: 'show', until: 0};
  }
  const secs = () => pg?.t0 ? Math.floor(((pg.t1 || Date.now()) - pg.t0) / 1000) : 0;
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const gameHead = (title, extra = '') => `<div class="g-ghead"><button class="g-rb" data-g="back" data-id="minis" aria-label="Назад">${I.back}</button><b>${title}</b>${extra || xpChip(fmt(xp()))}</div>`;
  const BACK_P = '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>';
  function pPairs() {
    if (!pg || pg.lvl !== pairsLevel() && !pg.res) pairsNew();
    const L = PAIR_LV[pg.lvl];
    return canvas(`${gameHead('Пары карточек')}
      <div class="g-stats"><div><small>Уровень</small><b>${pg.lvl}</b></div><div><small>Ходы</small><b id="gp-moves">${pg.moves}</b></div><div><small>Пары</small><b id="gp-ok">${pg.ok.length / 2} из ${L.pairs}</b></div><div><small>Время</small><b id="gp-time">${mmss(secs())}</b></div></div>
      <div class="g-pairs" style="grid-template-columns:repeat(${L.cols},1fr)">${pg.deck.map((a, i) => `<button class="g-pc ${pg.ok.includes(i) ? 'ok' : pg.open.includes(i) || pg.phase === 'show' ? 'up' : ''}" data-g="flip" data-id="${i}" aria-label="Карточка ${i + 1}"><i class="bk"><svg viewBox="0 0 24 24">${BACK_P}</svg></i><i class="fr"><img src="art/st/${a}.svg" alt=""></i></button>`).join('')}</div>
      ${pg.phase === 'show' ? memoBox(L.show) : tipBox()}
      ${pg.res ? result(pg.res) : ''}`, {label: 'Пары карточек'});
  }
  const tipBox = () => `<div class="g-tip" id="gp-box">${head(12, 8, 62)}<b>Найди все пары</b><span>Открывай по две карточки. За первую победу дня — +50 XP, а с каждой победой поле становится больше.</span></div>`;
  const memoBox = n => `<div class="g-tip g-memo" id="gp-box">${head(12, 8, 62)}<b>Запомни карточки и где они лежат</b><span class="g-bar"><i id="gp-memo-bar" style="width:100%"></i></span><em id="gp-memo-s">${n}</em><button data-g="pairsgo">Готов</button></div>`;
  // Время на запоминание вышло (или нажали «Готов»): карточки закрываются, начинается поиск пар.
  function pairsPlay() {
    if (!pg || pg.phase !== 'show') return;
    pg.phase = 'play'; pg.t0 = Date.now();
    document.querySelectorAll('.g-pc').forEach((c, i) => { if (!pg.ok.includes(i)) c.classList.remove('up'); });
    const box = document.getElementById('gp-box'); if (box) box.outerHTML = tipBox();
  }
  function flip(i, btnEl) {
    if (!pg || pg.phase !== 'play' || pg.lock || pg.res || pg.open.includes(i) || pg.ok.includes(i)) return;
    if (!pg.t0) pg.t0 = Date.now();
    pg.open.push(i); btnEl?.classList.add('up');
    if (pg.open.length < 2) return;
    pg.moves++; const [a, b] = pg.open, root = document.querySelector('.g-pairs');
    document.getElementById('gp-moves') && (document.getElementById('gp-moves').textContent = pg.moves);
    if (pg.deck[a] === pg.deck[b]) {
      pg.ok.push(a, b); pg.open = [];
      root?.children[a]?.classList.add('ok'); root?.children[b]?.classList.add('ok');
      const L = PAIR_LV[pg.lvl];
      document.getElementById('gp-ok') && (document.getElementById('gp-ok').textContent = `${pg.ok.length / 2} из ${L.pairs}`);
      if (pg.ok.length === pg.deck.length) {
        pg.t1 = Date.now();
        const r = rec(); r.pairs = r.pairs || {}; const prev = r.pairs[pg.lvl], better = !prev || pg.moves < prev;
        if (better) r.pairs[pg.lvl] = pg.moves;
        const gotXp = miniWin('pairs'), up = pg.lvl < 3;
        if (up) S().pairsLevel = pg.lvl + 1;
        persist();
        pg.res = {ok: true, h: 'Все пары собраны!', p: `${pg.moves} ${plural(pg.moves, 'ход', 'хода', 'ходов')} за ${mmss(secs())}${better && prev ? ' — новый рекорд' : ''}. ${gotXp ? '+50 XP начислено.' : 'Опыт за сегодня уже получен — завтра снова +50 XP.'}${up ? ` Открыт уровень ${pg.lvl + 1}.` : ''}`, again: 'pairsagain', art: 'sparkles'};
        setTimeout(() => rerender(), 650);
      }
    } else {
      pg.lock = true;
      setTimeout(() => { if (!pg) return; const r2 = document.querySelector('.g-pairs'); r2?.children[a]?.classList.remove('up'); r2?.children[b]?.classList.remove('up'); pg.open = []; pg.lock = false; }, 850);
    }
  }
  function result(r) {
    return `<div class="g-res" role="dialog" aria-labelledby="g-res-h"><div><div class="g-aurora art">${r.ok ? `${sticker('art/st/' + (r.art || 'sparkles') + '.svg', 96, 40, 28, -8)}${head(150, 18, 104)}${coin('xp', 40, 240, 92, 14)}` : `${head(110, 18, 110, 'filter:grayscale(.2)')}${spark(70, 40, 20)}${spark(250, 90, 16)}`}</div>
      <h2 id="g-res-h">${r.h}</h2><p>${r.p}</p>
      <div class="row2"><button class="lt" data-g="back" data-id="minis">К играм</button><button data-g="${r.again}">${r.againLabel || 'Ещё раз'}</button></div></div></div>`;
  }

  /* ---------- мини-игра 2 · Слово дня ---------- */
  const WORDS = ['МОРОЗ', 'ТАЙГА', 'ОЛЕНЬ', 'ВЬЮГА', 'САНКИ', 'ЛЫЖНЯ', 'ПУРГА', 'КАРТА', 'БОНУС', 'ЛАЙКА', 'СЕВЕР', 'ПОЛЮС', 'ПЕЧКА', 'ШАПКА', 'ХОЛОД', 'ВЕТЕР', 'ОЗЕРО', 'ТЕПЛО', 'КАССА', 'ИСКРА'];
  const wordOfDay = () => WORDS[((today() % WORDS.length) + WORDS.length) % WORDS.length];
  const KB = ['ЙЦУКЕНГШЩЗХЪ', 'ФЫВАПРОЛДЖЭ', 'ЯЧСМИТЬБЮ'];
  const wstate = () => { const s = S(); if (s.wordle?.day !== today()) s.wordle = {day: today(), rows: [], done: false, won: false}; return s.wordle; };
  let wcur = '', wmsg = '';
  function score(guess, word) {
    const res = Array(5).fill('n'), left = {};
    for (let i = 0; i < 5; i++) { if (guess[i] === word[i]) res[i] = 'g'; else left[word[i]] = (left[word[i]] || 0) + 1; }
    for (let i = 0; i < 5; i++) if (res[i] !== 'g' && left[guess[i]]) { res[i] = 'y'; left[guess[i]]--; }
    return res;
  }
  function pWordle() {
    const w = wstate(), word = wordOfDay(), rows = w.rows.map(g => [g, score(g, word)]);
    const keys = {};
    const RANK = {n: 1, y: 2, g: 3};
    for (const [g, sc] of rows) [...g].forEach((ch, i) => { if ((RANK[sc[i]] || 0) > (RANK[keys[ch]] || 0)) keys[ch] = sc[i]; });
    const grid = Array.from({length: 6}, (_, r) => {
      const done = rows[r], g = done ? done[0] : r === rows.length && !w.done ? wcur : '';
      return `<div class="g-wrow" ${r === rows.length ? 'id="gw-cur"' : ''}>${Array.from({length: 5}, (_, i) => `<span class="g-wc ${done ? done[1][i] : g[i] ? 'f' : ''}">${g[i] || ''}</span>`).join('')}</div>`;
    }).join('');
    const hint = w.done ? (w.won ? `Угадано: <b>${word}</b>. Новое слово — завтра.` : `Было слово <b>${word}</b>. Новое — завтра.`) : (wmsg || 'Северное слово из 5 букв. Зелёный — буква на месте, лаймовый — есть в слове.');
    return canvas(`${gameHead('Слово дня')}
      <div class="g-wgrid" style="top:118px" aria-label="Попытки">${grid}</div>
      <p class="g-hint" style="top:472px">${hint}</p>
      <div class="g-kb" style="top:516px">${KB.map((row, r) => `<div>${r === 2 ? `<button class="w" data-g="wkey" data-id="del" aria-label="Стереть">${I.erase}</button>` : ''}${[...row].map(ch => `<button class="${keys[ch] || ''}" data-g="wkey" data-id="${ch}">${ch}</button>`).join('')}${r === 2 ? `<button class="w" data-g="wkey" data-id="ok" aria-label="Проверить">${I.enter}</button>` : ''}</div>`).join('')}</div>
      ${w.done && w.justNow ? result({ok: w.won, h: w.won ? 'Слово угадано!' : 'Не получилось', p: w.won ? `С ${w.rows.length}-й попытки. ${w.xp ? '+50 XP начислено.' : 'Опыт за сегодня уже получен.'}` : `Это было слово «${word}». Новое слово — завтра, приходите!`, again: 'wclose', againLabel: 'Понятно', art: 'snowflake'}) : ''}`, {label: 'Слово дня'});
  }
  function wordKey(k) {
    const w = wstate(); if (w.done) return;
    if (k === 'del') wcur = wcur.slice(0, -1);
    else if (k === 'ok') {
      if (wcur.length < 5) { wmsg = 'Нужно 5 букв'; rerender(); shake(); return; }
      w.rows.push(wcur); wcur = ''; wmsg = '';
      const word = wordOfDay();
      if (w.rows[w.rows.length - 1] === word || w.rows.length >= 6) {
        w.done = true; w.won = w.rows[w.rows.length - 1] === word; w.justNow = true;
        const r = rec(); r.wordle = r.wordle || {wins: 0, streak: 0};
        if (w.won) { r.wordle.wins++; r.wordle.streak = r.wordle.last === today() - 1 ? (r.wordle.streak || 0) + 1 : 1; r.wordle.last = today(); w.xp = miniWin('wordle'); }
        else r.wordle.streak = 0;
      }
      persist();
    } else if (wcur.length < 5) wcur += k;
    rerender();
  }
  const shake = () => { const el = document.getElementById('gw-cur'); el?.classList.remove('shake'); void el?.offsetWidth; el?.classList.add('shake'); };

  /* ---------- мини-игра 3 · Льдинки (падающие блоки) ---------- */
  const COLS = 10, ROWS = 18, CELL = 22, GOAL = 5;
  const SHAPES = {I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]]};
  const ICE = {I: '#63C9FF', O: '#D2FF3F', T: '#A58BFF', S: '#60EA68', Z: '#FF8DC7', J: '#5FE3C0', L: '#FF9A4D'};
  let bk = null, bkTimer = 0;
  const bag = () => Object.keys(SHAPES).sort(() => Math.random() - .5);
  function bkNew() { bk = {grid: Array.from({length: ROWS}, () => Array(COLS).fill('')), queue: [...bag(), ...bag()], cur: null, score: 0, lines: 0, over: false, paused: false, res: null, xp: false}; spawn(); }
  function spawn() {
    if (bk.queue.length < 7) bk.queue.push(...bag());
    const t = bk.queue.shift(); bk.cur = {t, cells: SHAPES[t].map(c => [...c]), x: 3, y: t === 'I' ? -1 : 0};
    if (!fits(bk.cur.cells, bk.cur.x, bk.cur.y)) gameOver();
  }
  const fits = (cells, x, y) => cells.every(([cx, cy]) => { const X = cx + x, Y = cy + y; return X >= 0 && X < COLS && Y < ROWS && (Y < 0 || !bk.grid[Y][X]); });
  function rotate() {
    const c = bk.cur; if (c.t === 'O') return;
    const n = c.t === 'I' ? 4 : 3, cells = c.cells.map(([x, y]) => [n - 1 - y, x]);
    for (const k of [0, -1, 1, -2, 2]) if (fits(cells, c.x + k, c.y)) { c.cells = cells; c.x += k; return; }
  }
  function move(dx, dy) { const c = bk.cur; if (fits(c.cells, c.x + dx, c.y + dy)) { c.x += dx; c.y += dy; return true; } return false; }
  function lock() {
    const c = bk.cur;
    for (const [x, y] of c.cells) { if (y + c.y < 0) return gameOver(); bk.grid[y + c.y][x + c.x] = c.t; }
    const full = bk.grid.filter(r => r.every(Boolean)).length;
    if (full) {
      bk.grid = [...Array.from({length: full}, () => Array(COLS).fill('')), ...bk.grid.filter(r => !r.every(Boolean))];
      bk.lines += full; bk.score += [0, 100, 300, 500, 800][full] * (1 + Math.floor(bk.lines / 10));
      if (bk.lines >= GOAL && !bk.xp) { bk.xp = true; bk.xpGot = miniWin('blocks'); notify(bk.xpGot ? `Цель ${GOAL} рядов выполнена: +50 XP` : `Цель ${GOAL} рядов выполнена`); }
    }
    spawn();
  }
  function gameOver() {
    bk.over = true; clearInterval(bkTimer); bkTimer = 0;
    const r = rec(); r.blocks = r.blocks || {}; const better = bk.score > (r.blocks.best || 0);
    if (better) { r.blocks.best = bk.score; r.blocks.lines = bk.lines; }
    persist();
    bk.res = {ok: bk.lines >= GOAL, h: bk.lines >= GOAL ? 'Отличная игра!' : 'Льдинки дошли до верха', p: `Счёт ${fmt(bk.score)}, рядов ${bk.lines}${better ? ' — новый рекорд' : ''}. ${bk.lines >= GOAL ? (bk.xpGot ? '+50 XP начислено.' : 'Опыт за сегодня уже получен.') : `Соберите ${GOAL} рядов — и получите +50 XP.`}`, again: 'bkagain', art: 'snowflake'};
    rerender();
  }
  function tick() { if (!bk || bk.over || bk.paused) return; if (!move(0, 1)) lock(); draw(); }
  const speed = () => Math.max(140, 650 - Math.floor(bk.lines / 4) * 60);
  function runTimer() { clearInterval(bkTimer); bkTimer = setInterval(tick, speed()); bk.speed = speed(); }
  function bkAct(a) {
    if (!bk || bk.over) return;
    if (a === 'l') move(-1, 0); else if (a === 'r') move(1, 0); else if (a === 'rot') rotate();
    else if (a === 'd') { if (move(0, 1)) bk.score += 1; else lock(); }
    else if (a === 'drop') { let n = 0; while (move(0, 1)) n++; bk.score += n * 2; lock(); }
    if (bk.speed !== speed()) runTimer();
    draw();
  }
  function cellDraw(ctx, x, y, c, s = CELL) {
    const px = x * s, py = y * s, r = 4;
    ctx.fillStyle = ICE[c]; ctx.beginPath(); ctx.roundRect(px + 1, py + 1, s - 2, s - 2, r); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.roundRect(px + 4, py + 4, s * .38, 3, 1.5); ctx.fill();
    ctx.fillStyle = 'rgba(16,41,29,.14)'; ctx.fillRect(px + 2, py + s - 5, s - 4, 3);
  }
  function draw() {
    const cv = document.getElementById('gb-cv'); if (!cv || !bk) return;
    const ctx = cv.getContext('2d'), dpr = cv.width / (COLS * CELL);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, COLS * CELL, ROWS * CELL);
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    bk.grid.forEach((row, y) => row.forEach((c, x) => c && cellDraw(ctx, x, y, c)));
    if (bk.cur && !bk.over) {
      let gy = bk.cur.y; while (fits(bk.cur.cells, bk.cur.x, gy + 1)) gy++;
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
      for (const [x, y] of bk.cur.cells) if (y + gy >= 0) { ctx.beginPath(); ctx.roundRect((x + bk.cur.x) * CELL + 2, (y + gy) * CELL + 2, CELL - 4, CELL - 4, 4); ctx.stroke(); }
      for (const [x, y] of bk.cur.cells) if (y + bk.cur.y >= 0) cellDraw(ctx, x + bk.cur.x, y + bk.cur.y, bk.cur.t);
    }
    const nx = document.getElementById('gb-next');
    if (nx) { const c2 = nx.getContext('2d'), d2 = nx.width / 56, t = bk.queue[0]; c2.setTransform(d2, 0, 0, d2, 0, 0); c2.clearRect(0, 0, 56, 40); c2.translate(t === 'I' ? 4 : t === 'O' ? 6 : 10, t === 'I' ? 4 : 8); SHAPES[t].forEach(([x, y]) => cellDraw(c2, x, y, t, 12)); }
    const sc = document.getElementById('gb-score'); if (sc) sc.textContent = fmt(bk.score);
    const ln = document.getElementById('gb-lines'); if (ln) ln.textContent = `${bk.lines}`;
  }
  function pBlocks() {
    if (!bk) bkNew();
    const dpr = Math.min(3, (window.devicePixelRatio || 1) * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gz')) || 1.15));
    return canvas(`${gameHead('Льдинки')}
      <div class="g-well" style="left:16px;top:112px;transform:none;width:${COLS * CELL}px;height:${ROWS * CELL}px"><canvas id="gb-cv" width="${Math.round(COLS * CELL * dpr)}" height="${Math.round(ROWS * CELL * dpr)}" style="width:${COLS * CELL}px;height:${ROWS * CELL}px" aria-label="Поле игры"></canvas></div>
      <div class="g-side" style="top:112px;width:74px"><div><small>Счёт</small><b id="gb-score">${fmt(bk.score)}</b></div><div><small>Ряды</small><b id="gb-lines">${bk.lines}</b></div><div><small>Дальше</small><canvas id="gb-next" width="${56 * 3}" height="${40 * 3}" style="width:56px;height:40px"></canvas></div><div><small>Цель</small><b style="font-size:13px">${GOAL} рядов</b><small style="color:#17812B;font-weight:700">+50 XP</small></div><div><small>Рекорд</small><b>${fmt(rec().blocks?.best || 0)}</b></div></div>
      <div class="g-pad" style="top:528px">${[['l', I.left, 'Влево'], ['rot', I.rot, 'Повернуть'], ['r', I.right, 'Вправо']].map(([a, ic, t]) => `<button data-g="bk" data-id="${a}" aria-label="${t}">${ic}</button>`).join('')}</div>
      <div class="g-pad" style="top:592px">${[['d', I.down, 'Вниз'], ['drop', I.drop, 'Уронить']].map(([a, ic, t]) => `<button ${a === 'drop' ? 'class="k"' : ''} data-g="bk" data-id="${a}" aria-label="${t}">${ic}</button>`).join('')}</div>
      ${bk.res ? result(bk.res) : ''}`, {h: 680, label: 'Льдинки'});
  }

  /* ---------- мини-игра · Кроссворд (новый каждый день, три сетки по кругу) ---------- */
  const PUZ = [{"rows": 10, "cols": 8, "words": [{"w": "УЛЫБКА", "r": 0, "c": 2, "d": "a", "q": "Ею платят в Сбер Улыбке"}, {"w": "КЭШБЭК", "r": 0, "c": 6, "d": "d", "q": "Часть денег, которая возвращается за покупку"}, {"w": "ЯКУТСК", "r": 5, "c": 1, "d": "a", "q": "Город, за который вы играете в рейтинге"}, {"w": "СЕРИЯ", "r": 5, "c": 5, "d": "d", "q": "Дни подряд с оплатой улыбкой"}, {"w": "МОРОЗ", "r": 7, "c": 3, "d": "a", "q": "Минус сорок за окном"}, {"w": "ЛЕНА", "r": 0, "c": 3, "d": "d", "q": "Главная река Якутии"}, {"w": "МИРА", "r": 3, "c": 0, "d": "a", "q": "Как зовут нашего маскота"}]}, {"rows": 9, "cols": 8, "words": [{"w": "ТЕРМИНАЛ", "r": 2, "c": 0, "d": "a", "q": "Видит вашу улыбку на кассе"}, {"w": "СНЕЖИНКА", "r": 1, "c": 5, "d": "d", "q": "Второй уровень игры"}, {"w": "ОЛЕНЬ", "r": 0, "c": 1, "d": "d", "q": "Северное животное с рогами"}, {"w": "ТАЙГА", "r": 8, "c": 1, "d": "a", "q": "Северный лес"}, {"w": "ИНЕЙ", "r": 6, "c": 4, "d": "a", "q": "Третий уровень игры"}, {"w": "КОФЕ", "r": 0, "c": 0, "d": "a", "q": "Задание дня: оплатить … улыбкой"}, {"w": "БЕЙДЖ", "r": 4, "c": 7, "d": "d", "q": "Награда за выполненное задание"}]}, {"rows": 10, "cols": 7, "words": [{"w": "ВАРЕЖКИ", "r": 6, "c": 0, "d": "a", "q": "С ними тепло рукам, а платить улыбкой они не мешают"}, {"w": "ЗАДАНИЕ", "r": 3, "c": 1, "d": "d", "q": "За него дают опыт"}, {"w": "СИЯНИЕ", "r": 8, "c": 0, "d": "a", "q": "Северное … в зимнем небе"}, {"w": "АЛМАЗ", "r": 4, "c": 1, "d": "a", "q": "Высший уровень игры и камень Якутии"}, {"w": "ПУРГА", "r": 0, "c": 4, "d": "d", "q": "Снежная буря"}, {"w": "КАРТА", "r": 2, "c": 2, "d": "a", "q": "Вкладка, где искать места для оплаты улыбкой"}, {"w": "ОПЫТ", "r": 0, "c": 3, "d": "a", "q": "Его копят в игре, он же XP"}]}];
  // слова по номерам: 1, 2, 3… (стрелки в подсказке идут по порядку)
  PUZ.forEach(P => P.words.sort((a, b) => a.r - b.r || a.c - b.c || (a.d === 'a' ? -1 : 1)));
  const cellsOf = w => Array.from({length: w.w.length}, (_, i) => w.d === 'a' ? [w.r, w.c + i] : [w.r + i, w.c]);
  const ck = (r, c) => r + '-' + c;
  const puzOfDay = () => ((today() % PUZ.length) + PUZ.length) % PUZ.length;
  function cwState() { const s = S(); if (s.cross?.day !== today()) s.cross = {day: today(), id: puzOfDay(), fill: {}, done: false, t0: 0}; return s.cross; }
  let cw = {sel: 0, pos: 0};
  function cwMap(P) {
    const cells = new Map(), nums = {};
    P.words.forEach((w, wi) => cellsOf(w).forEach(([r, c], i) => { const k = ck(r, c), o = cells.get(k) || {r, c, ch: w.w[i], words: []}; o.words.push(wi); cells.set(k, o); }));
    [...new Set(P.words.map(w => ck(w.r, w.c)))].sort((a, b) => { const [r1, c1] = a.split('-').map(Number), [r2, c2] = b.split('-').map(Number); return r1 - r2 || c1 - c2; }).forEach((k, i) => { nums[k] = i + 1; });
    return {cells, nums};
  }
  const cwSolved = (P, st) => P.words.map(w => cellsOf(w).every(([r, c], i) => st.fill[ck(r, c)] === w.w[i]));
  const firstEmpty = (w, st) => Math.max(0, cellsOf(w).findIndex(([r, c]) => !st.fill[ck(r, c)]));
  function pCross() {
    const st = cwState(), P = PUZ[st.id], {cells, nums} = cwMap(P), solved = cwSolved(P, st);
    if (cw.sel >= P.words.length) cw = {sel: 0, pos: 0};
    const size = Math.min(31, Math.floor(310 / P.cols), Math.floor(300 / P.rows)), W = P.cols * size, H = P.rows * size;
    const cur = P.words[cw.sel], cc = cellsOf(cur), inCur = new Set(cc.map(([r, c]) => ck(r, c))), act = ck(...cc[Math.min(cw.pos, cc.length - 1)]);
    const grid = [...cells.entries()].map(([k, o]) => `<button class="g-cc${inCur.has(k) ? ' w' : ''}${k === act && !st.done ? ' a' : ''}${o.words.some(wi => solved[wi]) ? ' ok' : ''}" style="left:${o.c * size}px;top:${o.r * size}px;width:${size}px;height:${size}px;font-size:${Math.round(size * .56)}px" data-g="cwcell" data-id="${k}" aria-label="Клетка ${o.r + 1}-${o.c + 1}">${nums[k] ? `<i>${nums[k]}</i>` : ''}${st.fill[k] || ''}</button>`).join('');
    const done = solved.filter(Boolean).length, top = 112 + H + 14;
    return canvas(`${gameHead('Кроссворд', `<button class="g-hintb" data-g="cwhint"${st.done ? ' disabled' : ''}>Подсказка</button>`)}
      <div class="g-cw" style="left:${(342 - W) / 2}px;top:112px;width:${W}px;height:${H}px">${grid}</div>
      <div class="g-clue" style="top:${top}px"><button data-g="cwnav" data-id="-1" aria-label="Предыдущее слово">${I.left}</button><span><b>${nums[ck(cur.r, cur.c)]} ${cur.d === 'a' ? '→' : '↓'}</b>${esc(cur.q)}<small>${cur.w.length} ${plural(cur.w.length, 'буква', 'буквы', 'букв')} · разгадано ${done} из ${P.words.length}</small></span><button data-g="cwnav" data-id="1" aria-label="Следующее слово">${I.right}</button></div>
      <div class="g-kb" style="top:${Math.max(top + 86, 548)}px">${KB.map((row, r) => `<div>${[...row].map(ch => `<button data-g="cwkey" data-id="${ch}">${ch}</button>`).join('')}${r === 2 ? `<button class="w" data-g="cwkey" data-id="del" aria-label="Стереть">${I.erase}</button>` : ''}</div>`).join('')}</div>
      ${st.done && st.justNow ? result({ok: true, h: 'Кроссворд разгадан!', p: `${P.words.length} ${plural(P.words.length, 'слово', 'слова', 'слов')} за ${mmss(st.secs || 0)}${st.hints ? `, подсказок: ${st.hints}` : ''}. ${st.xp ? '+50 XP начислено.' : 'Опыт за сегодня уже получен.'}`, again: 'cwnext', againLabel: 'Ещё кроссворд', art: 'receipt'}) : ''}`, {label: 'Кроссворд'});
  }
  function cwType(k) {
    const st = cwState(); if (st.done) return;
    const P = PUZ[st.id], cur = P.words[cw.sel], cc = cellsOf(cur), locked = key => cwSolved(P, st).some((v, wi) => v && cellsOf(P.words[wi]).some(([r, c]) => ck(r, c) === key));
    if (!st.t0) st.t0 = Date.now();
    if (k === 'del') {
      let key = ck(...cc[cw.pos]);
      if (!st.fill[key] || locked(key)) { if (cw.pos > 0) cw.pos--; key = ck(...cc[cw.pos]); }
      if (!locked(key)) delete st.fill[key];
    } else {
      const key = ck(...cc[cw.pos]);
      if (!locked(key)) st.fill[key] = k;
      if (cw.pos < cc.length - 1) cw.pos++;
      const solved = cwSolved(P, st);
      if (solved.every(Boolean)) {
        st.done = true; st.justNow = true; st.secs = Math.round((Date.now() - st.t0) / 1000); st.xp = miniWin('cross');
        const r = rec(); r.cross = r.cross || {solved: 0}; r.cross.solved++; if (!r.cross.best || st.secs < r.cross.best) r.cross.best = st.secs;
      } else if (solved[cw.sel]) {
        // слово разгадано — переходим к следующему неразгаданному
        const nx = [...P.words.keys()].map(i => (cw.sel + 1 + i) % P.words.length).find(i => !solved[i]);
        cw = {sel: nx, pos: firstEmpty(P.words[nx], st)};
      }
    }
    persist(); render();
  }
  function cwNav(d) { const st = cwState(), P = PUZ[st.id], i = (cw.sel + d + P.words.length) % P.words.length; cw = {sel: i, pos: firstEmpty(P.words[i], st)}; render(); }
  function cwCell(key) {
    const st = cwState(), P = PUZ[st.id], {cells} = cwMap(P), o = cells.get(key); if (!o) return;
    const cc = cellsOf(P.words[cw.sel]), here = cc.findIndex(([r, c]) => ck(r, c) === key);
    if (here >= 0 && here === cw.pos && o.words.length > 1) { const wi = o.words.find(w => w !== cw.sel); cw = {sel: wi, pos: cellsOf(P.words[wi]).findIndex(([r, c]) => ck(r, c) === key)}; }
    else if (here >= 0) cw.pos = here;
    else { const wi = o.words.find(w => P.words[w].d === P.words[cw.sel].d) ?? o.words[0]; cw = {sel: wi, pos: cellsOf(P.words[wi]).findIndex(([r, c]) => ck(r, c) === key)}; }
    render();
  }

  /* ---------- мини-игра · Построй башню ---------- */
  const TW = 310, TH = 440, BH = 26, LIFT = 58, BASE = 170, GOALF = 10, TCOL = ['#63C9FF', '#A58BFF', '#D2FF3F', '#FF8DC7', '#5FE3C0', '#FFE07A', '#FF9A4D', '#60EA68'];
  let tw = null, twRaf = 0;
  const twStars = Array.from({length: 46}, (_, i) => [(i * 73) % TW, (i * 151) % 900, i % 5 ? 1 : 1.8]);
  function twNew() { tw = {stack: [{x: (TW - BASE) / 2, w: BASE, c: 0}], cur: null, dir: 1, v: 2, cam: 0, over: false, res: null, perfect: 0, debris: [], xp: false, msg: '', msgT: 0}; twSpawn(); }
  const twFloors = () => tw ? tw.stack.length - 1 : 0;
  function twSpawn() { const top = tw.stack[tw.stack.length - 1], n = tw.stack.length; tw.dir = n % 2 ? 1 : -1; tw.cur = {x: tw.dir > 0 ? 0 : TW - top.w, w: top.w, c: n % TCOL.length}; tw.v = Math.min(6.2, 2 + n * .17); }
  const twY = i => TH - 34 - (i + 1) * BH;  // верх блока i (0 — основание) в координатах мира
  function twDrop() {
    if (!tw || tw.over || !tw.cur) return;
    const top = tw.stack[tw.stack.length - 1], c = tw.cur, y = twY(tw.stack.length);
    let L = Math.max(c.x, top.x), ov = Math.min(c.x + c.w, top.x + top.w) - L;
    if (ov <= 0) { tw.debris.push({x: c.x, w: c.w, y: y - LIFT, c: c.c, vy: 0, a: 1}); tw.cur = null; return twOver(); }
    if (Math.abs(c.x - top.x) <= 4) { L = top.x; ov = top.w; tw.perfect++; tw.msg = tw.perfect > 1 ? `Идеально ×${tw.perfect}` : 'Идеально!'; tw.msgT = 60; if (tw.perfect >= 3) ov = Math.min(BASE, ov + 6); }
    else { tw.perfect = 0; tw.debris.push(c.x < top.x ? {x: c.x, w: top.x - c.x, y, c: c.c, vy: 0, a: 1} : {x: top.x + top.w, w: c.x + c.w - top.x - top.w, y, c: c.c, vy: 0, a: 1}); }
    tw.stack.push({x: L, w: ov, c: c.c}); tw.drop = 1;
    if (twFloors() >= GOALF && !tw.xp) { tw.xp = true; tw.xpGot = miniWin('tower'); persist(); notify(tw.xpGot ? `${GOALF} этажей: +50 XP` : `${GOALF} этажей — отличная башня!`); if (tw.xpGot) setTimeout(rerender, 0); }
    const fl = document.getElementById('gt-floors'); if (fl) fl.textContent = twFloors();
    twSpawn();
  }
  function twOver() {
    tw.over = true;
    const r = rec(); r.tower = r.tower || {}; const n = twFloors(), better = n > (r.tower.best || 0);
    if (better) r.tower.best = n;
    persist();
    setTimeout(() => {
      if (!tw?.over) return;
      tw.res = {ok: n >= GOALF, h: n >= GOALF ? 'Отличная башня!' : 'Башня готова', p: `${n} ${plural(n, 'этаж', 'этажа', 'этажей')}${better && n ? ' — новый рекорд' : ''}. ${n >= GOALF ? (tw.xpGot ? '+50 XP начислено.' : 'Опыт за сегодня уже получен.') : `Построй ${GOALF} этажей — и получи +50 XP.`}`, again: 'twagain', art: 'star'};
      rerender();
    }, 700);
  }
  function twStep() {
    const c = tw.cur;
    if (c && !tw.over) { c.x += tw.v * tw.dir; if (c.x <= 0) { c.x = 0; tw.dir = 1; } if (c.x + c.w >= TW) { c.x = TW - c.w; tw.dir = -1; } }
    const want = Math.max(0, (tw.stack.length + 1) * BH + LIFT - TH * .55);
    if (tw.drop) tw.drop = Math.max(0, tw.drop - .2);
    tw.cam += (want - tw.cam) * .1;
    for (const d of tw.debris) { d.vy += .45; d.y += d.vy; d.a -= .015; }
    tw.debris = tw.debris.filter(d => d.a > 0 && d.y < TH + tw.cam + 40);
    if (tw.msgT) tw.msgT--;
  }
  function twBlock(ctx, x, y, w, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, BH - 2, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.roundRect(x + 6, y + 4, Math.max(0, Math.min(40, w - 12)), 4, 2); ctx.fill();
    ctx.fillStyle = 'rgba(16,41,29,.16)'; ctx.fillRect(x + 4, y + BH - 7, Math.max(0, w - 8), 3);
  }
  function twDraw() {
    const cv = document.getElementById('gt-cv'); if (!cv || !tw) return;
    const ctx = cv.getContext('2d'), dpr = cv.width / TW, cam = tw.cam;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, TW, TH);
    ctx.fillStyle = '#fff';
    for (const [x, y, r] of twStars) { const yy = ((y + cam * .4) % 900) - 300; if (yy > -4 && yy < TH) { ctx.globalAlpha = r > 1 ? .9 : .5; ctx.beginPath(); ctx.arc(x, yy, r, 0, 7); ctx.fill(); } }
    ctx.globalAlpha = 1; ctx.save(); ctx.translate(0, cam);
    ctx.fillStyle = '#EAF6EF'; ctx.beginPath(); ctx.ellipse(TW / 2, TH - 6, TW * .75, 34, 0, 0, 7); ctx.fill();
    const last = tw.stack.length - 1;
    tw.stack.forEach((b, i) => twBlock(ctx, b.x, twY(i) - (i === last && i ? LIFT * (tw.drop || 0) : 0), b.w, i ? TCOL[b.c] : '#C9D6E8'));
    if (tw.cur && !tw.over && !tw.drop) twBlock(ctx, tw.cur.x, twY(tw.stack.length) - LIFT, tw.cur.w, TCOL[tw.cur.c]);
    for (const d of tw.debris) { ctx.globalAlpha = Math.max(0, d.a); twBlock(ctx, d.x, d.y, d.w, TCOL[d.c]); }
    ctx.restore(); ctx.globalAlpha = 1;
    if (tw.msgT) { ctx.font = '700 20px Onest, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = `rgba(210,255,63,${Math.min(1, tw.msgT / 20)})`; ctx.fillText(tw.msg, TW / 2, 46); }
    // Мира стоит на верхнем этаже
    const on = tw.drop && last ? last - 1 : last, m = document.getElementById('gt-mira'), top = tw.stack[on];
    if (m) m.style.transform = `translate(${(top.x + top.w / 2 - 23).toFixed(1)}px, ${(twY(on) + cam - 50).toFixed(1)}px)`;
  }
  function twLoop() { if (!tw || current !== 'tower') return; twStep(); twDraw(); twRaf = requestAnimationFrame(twLoop); }
  function pTower() {
    if (!tw) twNew();
    const dpr = Math.min(3, (window.devicePixelRatio || 1) * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gz')) || 1.15));
    return canvas(`${gameHead('Построй башню')}
      <div class="g-stats"><div><small>Этажи</small><b id="gt-floors">${twFloors()}</b></div><div><small>Рекорд</small><b>${rec().tower?.best || 0}</b></div><div><small>Цель</small><b>${GOALF} эт.</b></div><div><small>Награда</small><b style="color:#17812B">+50 XP</b></div></div>
      <div class="g-tower" style="top:170px;height:${TH}px" data-g="twdrop"><canvas id="gt-cv" width="${Math.round(TW * dpr)}" height="${Math.round(TH * dpr)}" style="width:${TW}px;height:${TH}px" aria-label="Башня из льдинок"></canvas><span id="gt-mira">${mira('face', look(), 'width:46px;display:block')}</span></div>
      <p class="g-hint" style="top:622px">Нажми, когда льдинка над башней. Ровно — башня выше, мимо — край отколется.</p>
      <div class="g-pad" style="top:662px"><button class="k" data-g="twdrop" style="font-weight:700;font-size:16px">Поставить</button></div>
      ${tw.res ? result(tw.res) : ''}`, {label: 'Построй башню'});
  }

  /* ---------- маршруты ---------- */
  const VIEWS = {games: pGames, gamelist: pGameList, gtasks: pTasks, gtask: pTaskSheet, gbadges: pBadges, minis: pMinis, grank: pRank, me: pMe, mira: pMira, glevel: pLevel, gach: pAch, pairs: pPairs, wordle: pWordle, blocks: pBlocks, cross: pCross, tower: pTower};
  const NOTAB = new Set(['gtask', 'mira', 'glevel', 'gach', 'pairs', 'wordle', 'blocks', 'cross', 'tower']);
  const has = page => page in VIEWS;
  const tabOf = page => ['me', 'mira', 'glevel', 'gach'].includes(page) ? 'me' : 'games';
  const view = page => VIEWS[page]();
  let current = null, onKey = null, ticker = 0;
  const rerender = () => { if (current) render(); };
  function fit(app) {
    const z = app.clientWidth / 342;
    document.documentElement.style.setProperty('--gz', z.toFixed(4));
  }
  function mount(page, app) {
    if (current === 'blocks' && page !== 'blocks' && bk && !bk.over) { bk.paused = true; clearInterval(bkTimer); bkTimer = 0; }
    if (page !== 'mira' && current === 'mira') ed = null;
    if (page !== 'pairs' && current === 'pairs' && pg?.phase === 'show') pg.until = 0;  // вернулся — запоминание заново
    current = has(page) ? page : null;
    clearInterval(ticker); ticker = 0;
    cancelAnimationFrame(twRaf); twRaf = 0;
    if (onKey) { document.removeEventListener('keydown', onKey); onKey = null; }
    if (!app) return;
    fit(app);
    if (!current) return;
    const dock = app.querySelector('.fx-scroll > .gx-dock'); if (dock) app.appendChild(dock);  // низ экрана не прокручивается
    app.querySelector('.fx-scroll')?.classList.add('gx-scroll');
    if (page === 'pairs') {
      // фаза запоминания: отсчёт, потом карточки закрываются
      if (pg?.phase === 'show' && !pg.until) pg.until = Date.now() + PAIR_LV[pg.lvl].show * 1000;
      ticker = setInterval(() => {
        if (pg?.phase === 'show') {
          const left = pg.until - Date.now(), all = PAIR_LV[pg.lvl].show * 1000;
          const bar = document.getElementById('gp-memo-bar'), sec = document.getElementById('gp-memo-s');
          if (bar) bar.style.width = Math.max(0, left * 100 / all) + '%';
          if (sec) sec.textContent = Math.max(0, Math.ceil(left / 1000));
          if (left <= 0) pairsPlay();
          return;
        }
        const el = document.getElementById('gp-time'); if (el && pg?.t0 && !pg.res) el.textContent = mmss(secs());
      }, 100);
    }
    if (page === 'tower') {
      twRaf = requestAnimationFrame(twLoop);
      onKey = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); twDrop(); } };
      document.addEventListener('keydown', onKey);
    }
    if (page === 'cross') {
      onKey = e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key === 'Backspace' ? 'del' : /^[а-яё]$/i.test(e.key) ? e.key.toUpperCase().replace('Ё', 'Е') : '';
        if (k) { e.preventDefault(); cwType(k); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); cwNav(1); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); cwNav(-1); }
      };
      document.addEventListener('keydown', onKey);
    }
    if (page === 'blocks') {
      if (bk.paused && !bk.over) bk.paused = false;
      if (!bk.over && !bkTimer) runTimer();
      draw();
      onKey = e => { const k = {ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'rot', ArrowDown: 'd', ' ': 'drop'}[e.key]; if (k) { e.preventDefault(); bkAct(k); } };
      document.addEventListener('keydown', onKey);
    }
    if (page === 'wordle') {
      onKey = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key === 'Enter' ? 'ok' : e.key === 'Backspace' ? 'del' : /^[а-яё]$/i.test(e.key) ? e.key.toUpperCase().replace('Ё', 'Е') : ''; if (k) { e.preventDefault(); wordKey(k); } };
      document.addEventListener('keydown', onKey);
    }
  }
  window.addEventListener('resize', () => { const a = document.querySelector('.fx-app'); if (a && current) fit(a); });

  // «Назад» — туда, откуда пришли; если экран открыли по ссылке напрямую — в его раздел.
  const trail = [location.hash.slice(1)];
  let replacing = false;
  window.addEventListener('hashchange', () => {
    const p = location.hash.slice(1);
    if (replacing) { trail[trail.length - 1] = p; replacing = false; }
    else if (trail[trail.length - 2] === p) trail.pop();
    else trail.push(p);
  });
  const go = page => { replacing = true; location.replace('#' + page); };
  function goBack(fallback) {
    if (trail.length > 1) history.back(); else go(fallback || 'games');
  }

  /* ---------- нажатия ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-g]');
    if (!el || el.disabled) return;
    const id = el.dataset.id;
    switch (el.dataset.g) {
      case 'back': goBack(id); break;
      case 'tab': go(id); break;
      case 'help': S().gameIntro = false; obStep = 1; persist(); nav('games'); break;
      case 'obnext':
        if (obStep >= OB.length - 1) { S().gameIntro = true; obStep = 0; persist(); } else obStep++;
        render(); break;
      case 'gmenu':
        show('Игра', `<div class="g-menu">${[['mira', 'Настроить Миру'], ['gach', 'Достижения'], ['grank', 'Рейтинг Якутска'], ['minis', 'Мини-игры']].map(([h, t]) => `<a class="p-row" href="#${h}"><span class="p-row-main"><strong>${t}</strong></span></a>`).join('')}<button class="p-row" data-g="help"><span class="p-row-main"><strong>Как играть</strong></span></button></div>`); break;
      case 'task': taskKey = id; nav('gtask'); break;
      case 'badge': show(null, screens.badgeSheet(id)); break;
      case 'ach': {
        const a = achievements().find(x => x.id === id); if (!a) break;
        show(null, `<section class="p-badgesheet"><img class="p-art p-sticker" src="art/b2/badge-${a.id}${a.got ? '' : '-off'}.svg" alt="" style="width:140px;height:140px"><h2 id="sheet-title">${a.t}</h2><p class="p-lead">${a.how}</p>${a.got ? `<p class="p-ok">Получено ${dShort(a.d)}</p>` : '<p class="p-note">Ещё не получено</p>'}<button class="p-btn" data-action="close">Понятно</button></section>`); break;
      }
      case 'mtab': minisTab = id; render(); break;
      case 'invite': invite(); break;
      case 'invcopy': navigator.clipboard?.writeText(inviteUrl()).then(() => notify('Ссылка скопирована'), () => notify('Не удалось скопировать')); break;
      case 'invshare': {
        const url = inviteUrl(), text = 'Присоединяйся ко мне в Сбер Улыбке: когда мы оба заплатим улыбкой, каждый получит +100 XP.';
        if (navigator.share) navigator.share({title: 'Сбер Улыбка', text, url}).catch(() => {});
        else navigator.clipboard?.writeText(`${text} ${url}`).then(() => notify('Ссылка скопирована'));
        break;
      }
      case 'share': {
        const text = `Я в Сбер Улыбке: уровень «${lv().cur.name}», ${fmt(xp())} XP. Плати улыбкой и играй со мной!`;
        if (navigator.share) navigator.share({text}).catch(() => {}); else navigator.clipboard?.writeText(text).then(() => notify('Текст скопирован'));
        break;
      }
      case 'lvtask': if (id === 'weekly') nav('map'); else if (id === 'pairs') nav('pairs'); else document.querySelector('[data-action="duo"]')?.click() || nav('me'); break;
      /* настройка Миры */
      case 'emode': ed.mode = id; ed.tab = 0; render(); break;
      case 'etab': ed.tab = +id; render(); break;
      case 'eset': ed.m[el.dataset.k] = id; render(); break;
      case 'eacc': ed.m.acc = id === 'none' ? [] : ed.m.acc.includes(id) ? ed.m.acc.filter(x => x !== id) : [...ed.m.acc, id]; render(); break;
      case 'elocked': { const need = +el.dataset.need; notify(lv().n >= need + 1 ? 'Эта причёска появится в следующем обновлении' : `Откроется на уровне «${R.LEVELS[need].name}»`); break; }
      case 'ereset': ed.m = {...MDEF, name: ed.m.name}; render(); break;
      case 'ename': show('Имя', `<label class="p-field"><span>Как зовут вашего маскота</span><input id="g-mname" maxlength="12" value="${esc(ed.m.name || 'Мира')}" autocomplete="off"></label><button class="p-btn" data-g="enamesave">Готово</button>`); setTimeout(() => document.getElementById('g-mname')?.select(), 50); break;
      case 'enamesave': { const v = (document.getElementById('g-mname')?.value || '').trim().slice(0, 12); ed.m.name = v || 'Мира'; close(); render(); break; }
      case 'esave': { const m = {...ed.m}; S().mira = m; persist(); ed = null; notify(`${m.name || 'Мира'}: образ сохранён`); goBack('me'); break; }
      case 'eback': ed = null; goBack('me'); break;
      /* мини-игры */
      case 'flip': flip(+id, el); break;
      case 'pairsagain': pairsNew(); render(); break;
      case 'pairsgo': pairsPlay(); break;
      case 'cwcell': cwCell(id); break;
      case 'cwkey': cwType(id); break;
      case 'cwnav': cwNav(+id); break;
      case 'cwhint': {
        const st = cwState(), w = PUZ[st.id].words[cw.sel];
        if (st.done) break;
        const cc = cellsOf(w);
        if (st.fill[ck(...cc[cw.pos])] === w.w[cw.pos]) cw.pos = firstEmpty(w, st);  // подсказка — в первую пустую клетку
        st.hints = (st.hints || 0) + 1; cwType(w.w[cw.pos]); break;
      }
      case 'cwnext': { const st = cwState(); S().cross = {day: today(), id: (st.id + 1) % PUZ.length, fill: {}, done: false, t0: 0}; cw = {sel: 0, pos: 0}; persist(); render(); break; }
      case 'twdrop': twDrop(); break;
      case 'twagain': twNew(); render(); break;
      case 'wkey': wordKey(id); break;
      case 'wclose': delete wstate().justNow; persist(); render(); break;
      case 'bk': bkAct(id); break;
      case 'bkagain': bkNew(); runTimer(); render(); break;
    }
  });

  return {has, view, mount, tabbar, noTab: page => NOTAB.has(page), tabOf, invite};
};

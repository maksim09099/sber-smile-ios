/* Оболочка СберБанк Онлайн (светлая тема) и встраивание Сбер Улыбки.
 * Smile Pay — мини-приложение внутри банка: открывается кнопкой под QR и «щитом»
 * и выглядит строго по макетам Figma команды (Сбер Улыбка). */
window.makeBankScreens = function makeBankScreens({ getState, today, icon, btn, escapeHTML, fmt }) {
  const state = getState;
  const verdictLabel = { full: 'Зачтено', streak: 'Только серия', none: 'Без награды' };
  const firstName = () => state().nickname || 'Клиент';

  /* ---------- Банк ---------- */

  // Главная банка по раскладке СберБанк Онлайн; Smile Pay — кнопка под QR и «щитом».
  // Главная банка — как в приложении СберБанк Онлайн (тёмная тема): кошелёк, колонка быстрых кнопок
  // слева (наша кнопка Сбер Улыбки — первая), карточки счетов и баннер «Оплата по улыбке».
  const svg = (d, cls = 'icon') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const SMILE_SCAN = '<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M9 10h.01M14 10h2M8 14q4 4 8 0"/>';
  const I = {
    cart: '<path d="M3 4h2l2.4 10.5a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2M9 20.5h.01M17.5 20.5h.01"/>',
    bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    eye: '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/><path d="M4 20 20 4"/>',
    dots: '<path d="M6 12h.01M12 12h.01M18 12h.01"/>',
    qr: '<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M8 8h3v3H8zm5 0h3v3h-3zm-5 5h3v3H8zm5 0h3v3h-3z"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6zM9 12l2 2 4-4"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>'
  };
  function sber() {
    const s = state();
    const people = (s.family || []).map(m => m.name).concat(['Валера', 'Алексей П.', 'Папа']).slice(0, 4);
    const smileCount = s.events.filter(e => e.ts && !e.refunded && e.day > today() - 30).length;
    return `<section class="sbd">
      <div class="sbd-top">
        <div class="sbd-row"><a href="#profile" class="sbd-ava" aria-label="Профиль">${escapeHTML(firstName().slice(0, 1))}</a><span class="sbd-search">${svg(I.search)}Поиск</span>${btn('qrinfo', svg(I.cart), 'sbd-ic', 'aria-label="Покупки"')}${btn('updates', svg(I.bell), 'sbd-ic', 'aria-label="Уведомления"')}</div>
        <span class="sbd-label">В кошельке</span>
        <div class="sbd-balance"><a href="#history">48 320<em>,00 ₽</em><b>›</b></a><span>${svg(I.eye)}${svg(I.dots)}</span></div>
        <div class="sbd-grid">
          <div class="sbd-side">
            ${btn('gosmile', svg(SMILE_SCAN, 'sbd-smile-ic'), 'sbd-sq sbd-smile', 'aria-label="Сбер Улыбка — оплата по улыбке"')}
            ${btn('qrinfo', svg(I.qr), 'sbd-sq', 'aria-label="Оплата по QR"')}
            ${btn('privacy', svg(I.shield), 'sbd-sq', 'aria-label="Безопасность"')}
          </div>
          <div class="sbd-cards">
            <a class="sbd-card" href="#history"><span class="sbd-mini-card"><i></i></span><small>4512</small><strong>48 320 ₽</strong><small>Счёт •• 2776</small></a>
            <a class="sbd-card" href="#savings"><span class="sbd-spasibo">С</span><strong>216</strong><small>СберСпасибо</small></a>
            <a class="sbd-card" href="#savings">${svg(I.plus, 'icon sbd-plus')}<strong>Оформить</strong><small>карту</small></a>
          </div>
        </div>
      </div>
      ${s.smileBannerHidden ? '' : `<div class="sbd-banner">${btn('gosmile', `<span><strong>Оплата по улыбке</strong><small>Быстро, безопасно и без карты</small></span><span class="sbd-banner-art">${svg(SMILE_SCAN, 'sbd-banner-ic')}<i>Узнать</i></span>`, 'sbd-banner-main')}${btn('hidebanner', '×', 'sbd-banner-x', 'aria-label="Скрыть"')}</div>`}
      <div class="sbd-block"><div class="sbd-head"><h2>Переводы на Сбер</h2><span>Все (99+)</span></div><div class="sbd-people"><span class="sbd-person new"><i>${svg(I.arrow)}</i><small>Новый перевод</small></span>${people.map(p => `<span class="sbd-person"><i>${escapeHTML(p.split(' ').map(w => w[0]).join('').slice(0, 2))}</i><small>${escapeHTML(p)}</small></span>`).join('')}</div></div>
      <div class="sbd-block"><div class="sbd-head"><h2>Расходы в декабре</h2><a href="#history">Все</a></div>
        <a class="sbd-spend" href="#history"><span class="sbd-dots"><i class="pink"></i><i class="yellow"></i><i class="green"></i></span><strong>Расходы по категориям</strong><small>${smileCount} оплат улыбкой за месяц</small></a>
      </div>
    </section>`;
  }

  function savings() {
    const s = state();
    const target = { savings: 'На накопительный счёт', charity: 'В благотворительный фонд' }[s.bonusTarget] || 'Счёт Сбер Улыбки';
    return `<section class="sb-page"><h1 class="sb-title">Накопления</h1>
      <div class="sb-panel"><small>Накопительный счёт •• 9081</small><strong class="sb-big">12 400 ₽</strong><small>7% годовых</small></div>
      <div class="sb-list">${btn('bonustarget', `<span class="sb-row-icon green">${icon('smile')}</span><span class="sb-row-main"><strong>Бонусы за улыбки</strong><small>${target}</small></span><b>›</b>`, 'sb-row')}</div>
      <p class="sb-note">Можно направлять бонусы Сбер Улыбки на накопления или в фонд. Суммы в демо условные.</p></section>`;
  }

  const gosList = [
    ['gos-power', 'Электроэнергия', 'Лицевой счёт •• 0193', 2140, 'blue'],
    ['gos-water', 'Вода и отопление', 'Лицевой счёт •• 0193', 3860, 'blue'],
    ['gos-tax', 'Налог на имущество', 'Госуслуги', 1520, 'violet'],
    ['gos-fine', 'Штраф ГИБДД', 'Госуслуги · скидка 50%', 250, 'orange'],
    ['gos-kids', 'Детский сад', 'Квитанция за декабрь', 4300, 'green']
  ];

  function paymentsPage() {
    return `<section class="sb-page"><h1 class="sb-title">Платежи</h1>
      <div class="sb-chips"><span>Все</span><span>ЖКХ</span><span>Налоги</span><span>Штрафы</span></div>
      <h2 class="sb-sub">Начисления</h2>
      <div class="sb-list">${gosList.map(([id, title, sub, sum, tone]) => btn('gospay', `<span class="sb-row-icon ${tone}">${icon(id === 'gos-tax' || id === 'gos-fine' ? 'flag' : 'home')}</span><span class="sb-row-main"><strong>${title}</strong><small>${sub}</small></span><span class="sb-row-sum">${fmt(sum)} ₽</span>`, 'sb-row', `data-id="${id}"`)).join('')}</div>
      <p class="sb-note">Подтверждение улыбкой вместо СМС-кода. Начисления — демо, в продукте их передадут Госуслуги.</p></section>`;
  }

  function historyPage() {
    const list = state().events.filter(e => e.ts).sort((a, b) => b.ts - a.ts);
    const day = ts => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(new Date(ts));
    const time = ts => new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
    if (!list.length) return `<section class="sb-page"><h1 class="sb-title">История</h1><p class="sb-note">Здесь появятся оплаты улыбкой и решение антифрода по каждой.</p>${btn('gosmile', 'Открыть Сбер Улыбку', 'sb-button')}</section>`;
    let lastDay = '';
    const rows = list.map(e => {
      const who = e.member && e.member !== 'me' ? (state().family || []).find(m => m.id === e.member)?.name : '';
      const status = e.refunded ? 'Возврат' : verdictLabel[e.counted || 'full'];
      const cls = e.refunded ? 'none' : e.counted || 'full';
      const d = day(e.ts), head = d !== lastDay ? `<h2 class="sb-sub">${d}</h2>` : '';
      lastDay = d;
      return head + btn('txdetail', `<span class="sb-row-icon green">${icon('smile')}</span><span class="sb-row-main"><strong>${escapeHTML(e.partner)}</strong><small>${time(e.ts)} · Оплата улыбкой${who ? ' · ' + escapeHTML(who) : ''}</small></span><span class="sb-row-side"><span class="sb-row-sum">−${fmt(e.amount)} ₽</span><i class="verdict ${cls}">${status}</i></span>`, 'sb-row', `data-id="${e.id}"`);
    }).join('');
    return `<section class="sb-page"><h1 class="sb-title">История</h1><div class="sb-list flat">${rows}</div></section>`;
  }

  return { sber, savings, payments: paymentsPage, history: historyPage, gosList, verdictLabel };
};

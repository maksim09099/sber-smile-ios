/* Оболочка СберБанк Онлайн (тёмная тема, как в приложении банка) и встраивание Smile Pay.
 * Smile Pay — мини-приложение внутри банка: открывается кнопкой под QR и «щитом»
 * и выглядит строго по макетам Figma команды (Сбер Улыбка). */
window.makeBankScreens = function makeBankScreens({ getState, today, icon, btn, sticker, escapeHTML, fmt, features, catalog, streak, levelName, calm = () => false }) {
  const state = getState;
  const members = () => [{ id: 'me', name: 'Ты' }, ...(state().family || [])];
  const verdictLabel = { full: 'Зачтено', streak: 'Только стрик', none: 'Не засчитано' };
  const firstName = () => state().nickname || 'Алина';
  const partOfDay = () => { const h = new Date().getHours(); return h < 5 ? 'доброй ночи' : h < 12 ? 'доброе утро' : h < 18 ? 'добрый день' : 'добрый вечер'; };
  const dayWord = n => n % 10 === 1 && n % 100 !== 11 ? 'день' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'дня' : 'дней';

  /* Реплика Ули в шторках: как строка приветствия в макете — стикер слева, текст справа. */
  function uliBubble(text, extra = '') {
    if (state().uliHidden) return `<p class="uli-line plain">${escapeHTML(text)}${extra}</p>`;
    return `<div class="uli-line">${sticker('green')}<p>${escapeHTML(text)}${extra}</p></div>`;
  }

  function offerCard(offer, source) {
    if (!offer) return '';
    const kind = offer.kind === 'social' ? 'Вместе' : offer.kind === 'partner' ? 'Партнёр' : 'Сервис';
    return `<div class="offer-card"><span class="black-chip">${kind}</span><strong>${escapeHTML(offer.title)}</strong><small>${escapeHTML(offer.terms)}</small>${source === 'llm' ? '<em class="ai-tag">подобрал Ули</em>' : ''}</div>`;
  }

  /* ---------- Банк ---------- */

  // Вход как в приложении банка: код из 5 цифр или биометрия (кнопка слева от нуля).
  function login(pinLength = 0) {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    return `<section class="sb-login">
      <div class="sb-login-head"><span class="sb-avatar big">${escapeHTML(firstName().slice(0, 1))}</span><strong>${escapeHTML(firstName())}, ${partOfDay()}</strong><small>Введите код для входа</small></div>
      <div class="pin-dots" aria-label="Введено цифр: ${pinLength} из 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < pinLength ? 'on' : ''}"></i>`).join('')}</div>
      <div class="pin-pad">${keys.map(k => btn('pindigit', k, 'pin-key', `data-id="${k}"`)).join('')}
        ${btn('loginsmile', icon('scan'), 'pin-key pin-face', 'aria-label="Войти по биометрии"')}${btn('pindigit', '0', 'pin-key', 'data-id="0"')}${btn('pinback', '⌫', 'pin-key pin-back', 'aria-label="Стереть"')}</div>
      ${btn('loginsmile', `${icon('smile')}Войти по улыбке`, 'sb-face-login')}
      <p class="sb-note">Камера проверяет, что перед ней живой человек и он улыбается. В демо подойдёт и любой код.</p></section>`;
  }

  // Главная банка по раскладке СберБанк Онлайн; Smile Pay — кнопка под QR и «щитом».
  function sber() {
    const s = state();
    const st = streak();
    const smileCount = s.events.filter(e => e.ts && !e.refunded && e.day > today() - 30).length;
    const people = (s.family || []).map(m => m.name).concat(['Валера', 'Алексей П.', 'Папа']).slice(0, 4);
    const pause = s.pauseOffer?.day === today() && features.daysSinceSmile(s.events, today()) >= 3;
    return `<section class="sb-home">
      <div class="sb-top">
        <div class="sb-top-row"><a href="#profile" class="sb-avatar" aria-label="Профиль">${escapeHTML(firstName().slice(0, 1))}</a><span class="sb-search">${icon('search')}Поиск</span>${btn('updates', icon('bell'), 'sb-icon', 'aria-label="Уведомления"')}</div>
        <span class="sb-wallet-label">В кошельке</span>
        <span class="sb-wallet">48 320<span>,00 ₽</span> <b>›</b></span>
        <div class="sb-wallet-row">
          <div class="sb-side">
            ${btn('qrinfo', icon('qr'), 'sb-square', 'aria-label="Оплата по QR"')}
            ${btn('privacy', icon('shield'), 'sb-square', 'aria-label="Безопасность"')}
            ${btn('gosmile', `<span class="sb-smile-face">${s.uliHidden ? icon('smile') : sticker('lime')}</span>`, 'sb-square sb-smile', 'aria-label="Сбер Улыбка — оплата улыбкой"')}
          </div>
          <div class="sb-cards">
            <div class="sb-card"><span class="sb-card-icon card">${icon('card')}</span><small>4512</small><strong>48 320 ₽</strong><small>Счёт •• 2776</small></div>
            <div class="sb-card"><span class="sb-card-icon spasibo">С</span><strong>216</strong><small>СберСпасибо</small></div>
            <a class="sb-card" href="#smile"><span class="sb-card-icon smile">${icon('smile')}</span><strong>${st ? `${st} ${dayWord(st)}` : 'Улыбка'}</strong><small>${st ? 'стрик улыбок' : 'оплата без карты'}</small></a>
          </div>
        </div>
      </div>
      ${btn('gosmile', `<span class="sb-banner-text"><strong>${pause ? 'Давно не платили улыбкой' : st ? 'Не прерывайте стрик улыбок' : 'Платите улыбкой'}</strong><small>${pause ? 'Ули подобрал повод вернуться' : st ? `Уровень «${levelName()}» · семья ${features.familyStreak(s.events, today())} дн. подряд` : 'Без карты и телефона — подключение за 30 секунд'}</small></span>${s.uliHidden ? '' : sticker('lime')}`, 'sb-banner')}
      ${s.simpleMode ? '' : `<div class="sb-block"><div class="sb-head"><h2>Переводы на Сбер</h2><span>Все</span></div><div class="sb-people"><span class="sb-person new"><i>${icon('arrow')}</i><small>Новый перевод</small></span>${people.map(p => `<span class="sb-person"><i>${escapeHTML(p.slice(0, 1))}</i><small>${escapeHTML(p)}</small></span>`).join('')}</div></div>`}
      <div class="sb-block"><div class="sb-head"><h2>Расходы в ноябре</h2><a href="#history">Все</a></div><div class="sb-tiles">
        <a href="#history" class="sb-tile"><span class="sb-tile-icon green">${icon('smile')}</span><strong>${smileCount}</strong><small>оплат улыбкой</small></a>
        <a href="#payments" class="sb-tile"><span class="sb-tile-icon blue">${icon('home')}</span><strong>ЖКХ</strong><small>подтверждение улыбкой</small></a>
        <a href="#savings" class="sb-tile"><span class="sb-tile-icon violet">${icon('chart')}</span><strong>12 400 ₽</strong><small>накопления</small></a>
      </div></div>
    </section>`;
  }

  function savings() {
    const s = state();
    const target = { savings: 'На накопительный счёт', charity: 'В благотворительный фонд' }[s.bonusTarget] || 'Игровой счёт Сбер Улыбки';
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
    if (!list.length) return `<section class="sb-page"><h1 class="sb-title">История</h1><p class="sb-note">Здесь появятся оплаты улыбкой и решение антифрода по каждой.</p>${btn('pay', 'Оплатить улыбкой', 'sb-button')}</section>`;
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

  /* ---------- Сбер Улыбка (мини-приложение, макеты Figma) ---------- */

  // Строка возврата в банк над экранами мини-приложения.
  function miniBar() {
    return `<div class="mini-top"><a href="#sber" class="round-action" aria-label="Вернуться в СберБанк Онлайн">‹</a><span>Сбер Улыбка</span></div>`;
  }

  // Дополнительные карточки главной в тех же компонентах, что «Стрик» в макете.
  function homeExtras() {
    const s = state(), b = features.budget(s.events, today());
    const fam = features.familyStreak(s.events, today());
    const pause = s.pauseOffer?.day === today() && features.daysSinceSmile(s.events, today()) >= 3 ? s.pauseOffer : null;
    const said = s.uliMsg?.day === today() ? s.uliMsg : null;
    const line = pause ? pause.message : said?.text || (s.events.some(e => e.ts) ? 'Загляну в итоги недели и подскажу, где ещё можно платить улыбкой.' : 'Заплати улыбкой один раз — и я посчитаю, сколько времени это экономит.');
    const paidToday = id => s.events.some(e => e.ts && !e.refunded && e.day === today() && (e.member || 'me') === id && e.counted !== 'none');
    const fm = members();
    const cols = Math.min(fm.length + ((s.family || []).length ? 0 : 1), 5);
    const offer = pause ? catalog.offers.find(o => o.id === pause.offerId) : null;
    return `<section class="daily extras">
      <div class="rhythm-panel uli-card">
        <div class="rhythm-head"><strong>${s.uliHidden ? '' : sticker('green')}${calm() ? 'Помощник Ули' : 'Ули'}</strong>${pause ? '<span>Давно не виделись</span>' : (said?.source === 'llm' || pause?.source === 'llm') ? '<span class="lime">ИИ</span>' : ''}</div>
        <p class="uli-text">${escapeHTML(line)}</p>${offer ? `<p class="uli-offer"><b>${escapeHTML(offer.title)}.</b> ${escapeHTML(offer.terms)}</p>` : ''}
        <div class="uli-actions">${btn('weekly', 'Итог недели', 'chip-btn')}${btn('askuli', 'Спросить Ули', 'chip-btn')}</div>
      </div>
      ${btn('family', `<span class="rhythm-head"><strong>${icon('people')} ${calm() ? 'Семья' : 'Семейный стрик'}</strong><span>${fam} ${dayWord(fam)} ${calm() ? 'подряд' : 'вместе'}</span></span><span class="rhythm-week family" style="grid-template-columns:repeat(${cols},1fr)">${fm.map(m => `<span class="${paidToday(m.id) ? 'marked' : ''} ${m.id === 'me' ? 'now-me' : ''}">${escapeHTML(m.name)}<b>${paidToday(m.id) ? '✓' : '·'}</b></span>`).join('')}${(s.family || []).length ? '' : '<span class="add">Семья<b>+</b></span>'}</span>`, 'rhythm-panel family-card')}
      ${calm() ? '' : btn('budget', `<span class="rhythm-head"><strong>${icon('clock')} Умный бюджет</strong><span class="lime">7 дней</span></span><span class="budget-stats"><span><b>${b.count}</b>оплат улыбкой</span><span><b>${Math.max(0, Math.round(b.secondsSaved / 60))} мин</b>у касс сэкономлено</span><span><b>${fmt(b.total)} ₽</b>без карты и телефона</span></span>`, 'rhythm-panel budget-card')}
    </section>`;
  }

  function terminalSheet(draft) {
    const list = catalog.partners.filter(p => state().expert || !p.id.startsWith('msk'));
    const who = members();
    return `<form id="terminal" class="terminal">
      <p class="sheet-lead">В жизни оплата проходит на терминале. Здесь — эмулятор для демо.</p>
      <span class="form-label">Где платишь</span>
      <div class="partner-list">${list.map(p => `<label class="partner"><input type="radio" name="partner" value="${p.id}" ${draft.partner === p.id ? 'checked' : ''}><span><strong>${escapeHTML(p.name)}</strong><small>${catalog.categories[p.category]}</small></span></label>`).join('')}</div>
      <label class="form-label" for="amount">Сумма, ₽</label>
      <div class="amount-row"><input id="amount" name="amount" type="number" min="1" max="100000" step="1" required value="${draft.amount}" inputmode="numeric">${[50, 320, 1250].map(v => `<button type="button" class="chip-btn" data-action="amountpreset" data-id="${v}">${v}</button>`).join('')}</div>
      ${who.length > 1 ? `<span class="form-label">Кто платит</span><div class="tabs-strip">${who.map(m => `<label class="chip-radio"><input type="radio" name="member" value="${m.id}" ${draft.member === m.id ? 'checked' : ''}><span>${escapeHTML(m.name)}</span></label>`).join('')}</div>` : '<input type="hidden" name="member" value="me">'}
      <button class="primary block">${icon('scan')} Оплатить улыбкой</button></form>`;
  }

  return { login, sber, savings, payments: paymentsPage, history: historyPage, miniBar, homeExtras, terminalSheet, offerCard, uliBubble, gosList, verdictLabel };
};

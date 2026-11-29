(function app() {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const iconPaths = {
    scan:'<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3m4-6h.01m8 0h.01m-7 4q3 4 6 0"/>',
    bell:'<path d="M5 15c1-1 1-3 1-5a6 6 0 0 1 12 0c0 2 0 4 1 5l1 2H4zm5 5q2 2 4 0"/>',
    person:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    camera: '<path d="M3 8a2 2 0 0 1 2-2h3l2-3h4l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14q4 5 8 0m-7-5h.1m5.8 0h.1"/>',
    qr: '<path d="M3 3h6v6H3zm12 0h6v6h-6zM3 15h6v6H3zm10-3h3v4h5m-7 3v2m5-3v3"/>',
    home: '<path d="m3 10 9-7 9 7v10H15v-6H9v6H3z"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
    collection: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 2h9m-4 7 1 2 2 .5-1.5 1.5.2 2.3-2-1-2 .9.3-2.2L9 11.5l2.2-.4z"/>',
    pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2.5"/>',
    coffee: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zm12 1h2a3 3 0 0 1 0 6h-2M3 21h16M7 5V3m4 2V2"/>',
    shop: '<path d="M4 9h16l-1 11H5zm4 0V7a4 4 0 1 1 8 0v2"/>',
    food: '<path d="M5 3v5a3 3 0 0 0 6 0V3M8 3v18m10 0V3q-5 4-4 10h4"/>',
    flag: '<path d="M5 21V4q4-2 8 0t7 0v9q-4 2-8 0t-7 0"/>',
    star: '<path d="m12 2 2.7 6.5 7 .7-5.3 4.8 1.5 7-5.9-3.7-5.9 3.7 1.5-7L2.3 9.2l7-.7z"/>',
    flame: '<path d="M13 2c2 7 7 8 7 13a8 8 0 1 1-16 0c0-3 2-6 5-8 0 4 2 5 2 5s3-5 2-10z"/>',
    mountain: '<path d="m2 20 8-15 5 9 2-4 5 10zm5-9 3 2 2-2"/>',
    heart: '<path d="M12 20S3 14 3 8a5 5 0 0 1 9-2 5 5 0 0 1 9 2c0 6-9 12-9 12z"/>',
    people: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m0-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5"/>',
    game: '<path d="M7 6h10q3 0 4 9t-5 1H8q-6 8-5-1t4-9zM8 9v5m-2.5-2.5h5m5-1h.1m2 3h.1"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    snow: '<path d="M12 2v20M3.4 7l17.2 10M3.4 17 20.6 7m-12-3 3.4 3 3.4-3m-6.8 16 3.4-3 3.4 3"/>',
    spark: '<path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    card: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M3 10h18M7 15h4"/>',
    arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    chart: '<path d="M4 20V11m6 9V5m6 15v-8m5 8H3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name] || iconPaths.spark}</svg>`;
  const contexts = {
    coffee: {
      name: 'Утренний кофе',
      label: 'Кофейни',
      desc: 'В любимой кофейне'
    },
    shop: {
      name: 'За продуктами',
      label: 'Магазины',
      desc: 'В продуктовом магазине'
    },
    food: {
      name: 'Обед по пути',
      label: 'Кафе',
      desc: 'Во время обеда'
    }
  };
  // Нижнее меню повторяет СберБанк Онлайн: Smile Pay — третья вкладка, а не отдельное приложение.
  const tabs = [['sber','Главный','home'],['savings','Накопления','chart'],['smile','Улыбка','smile'],['payments','Платежи','arrow'],['history','История','clock']];
  // Нижнее меню мини-приложения — как в макетах Figma.
  const miniTabs = [['home','Главная','home'],['quests','Квесты','target'],['collection','Награды','star'],['ranking','Друзья','people'],['profile','Профиль','person']];
  const smilePages = new Set(['home','quests','collection','ranking','profile']);
  const routes = new Set([...tabs.map(t=>t[0]), ...smilePages, 'welcome','setup','bank','map','login','profile']);
  const key = 'polarx.smile.route.2';
  const DAY = 86400000;
  const features = window.smileFeatures, catalog = window.smileCatalog;
  function calendarDay() {
    const date = new Date();
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;
  }
  let state = load(),
    selected = '',
    draft = null,
    payDraft = null,
    game = null,
    lastFocus = null,
    pauseInFlight = false;
  // dayOffset двигает «сегодня» в режиме эксперта, чтобы на защите показать стрик и паузу.
  const today = () => calendarDay() + (state.dayOffset || 0);
  const nowTs = () => Date.now() + (state.dayOffset || 0) * DAY;
  const reducedMotion = () => state.simpleMode || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const daySet = () => new Set(state.events.map(e => e.day));
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      notify('Прогресс сохранится, пока открыта эта вкладка.');
    }
  }
  function dateText(d, opts = {
    day: 'numeric',
    month: 'long'
  }) {
    return new Intl.DateTimeFormat('ru-RU', {
      ...opts,
      timeZone: 'UTC'
    }).format(new Date(d * DAY));
  }
  function goalDone() {
    return !!state.goal && goalDays() >= state.goal.target;
  }
  function goalExpired() {
    return !!state.goal && today() >= state.goal.start + 7 && !goalDone();
  }
  const duoDone = () => duoMine() && !!state.duo?.friend;
  function btn(action, label, style = 'primary', extra = '') {
    return `<button class="${style}" data-action="${action}" ${extra}>${label}</button>`;
  }
  function fresh() {
    return {
      v: 2,
      device: randomID(),
      events: [],
      goal: null,
      places: [],
      duo: null,
      gamesWon: 0,
      earnedGoal: false,
      loggedIn: false,
      family: [],
      dayOffset: 0
    };
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (s?.v === 2 && Array.isArray(s.events) && Array.isArray(s.places)) return {
        ...fresh(),
        ...s
      };
    } catch {}
    return fresh();
  }
  function goalDays(g = state.goal) {
    if (!g) return 0;
    return new Set(state.events.slice(g.from).filter(e => e.day >= g.start && e.day < g.start + 7 && e.kind === g.kind).map(e => e.day)).size;
  }
  function duoMine() {
    return !!state.duo && state.events.some(e => e.day >= state.duo.start);
  }
  const screens=window.makeSmileScreens({getState:()=>state,today,goalDays,goalDone,goalExpired,duoDone,icon,btn,navHTML,mapPage,bankPage,escapeHTML});
  const bank=window.makeBankScreens({getState:()=>state,today,icon,btn,sticker:screens.sticker,escapeHTML,fmt:screens.fmt,features,catalog,streak:()=>screens.streak(),levelName:screens.levelName,calm:screens.calm});
  const bankViews={login:()=>bank.login(pinCode.length),sber:bank.sber,savings:bank.savings,payments:bank.payments,history:bank.history};
  let renderedPage = null, pinCode = '';
  // Сбер Улыбка — мини-приложение внутри банка: свои экраны и своё нижнее меню по макетам Figma.
  const isMini = page => smilePages.has(page) || page === 'welcome' || page === 'setup' || page === 'map';
  function currentPage(){
    let page=location.hash.slice(1);
    if(!state.loggedIn)return 'login';
    if(page==='smile')page='home';
    if(!routes.has(page)||page==='login')return 'sber';
    if(smilePages.has(page)&&!state.entered)return 'welcome';
    return page;
  }
  function render(){
    if(liveMap){liveMap.remove();liveMap=null}
    const page=currentPage();
    document.documentElement.classList.toggle('simple-mode',!!state.simpleMode);
    document.documentElement.classList.toggle('uli-off',!!state.uliHidden);
    document.documentElement.classList.toggle('calm',screens.calm());
    const mini=isMini(page);
    const intro=page==='welcome'||page==='setup'||page==='login';
    const navigation=intro?'':`<nav class="smile-nav" aria-label="${mini?'Разделы Сбер Улыбки':'Разделы СберБанк Онлайн'}">${navHTML(page)}</nav>`;
    const brand=mini?`<a class="brand-home" href="#home">${screens.sticker('ink')}<span>Сбер Улыбка</span></a>`:`<a class="brand-home" href="#sber"><span class="sber-mark">${icon('check')}</span><span>СберБанк Онлайн</span></a>`;
    const top=mini&&page!=='setup'?bank.miniBar():'';
    const body=bankViews[page]?bankViews[page]():screens.view(page)+(page==='home'?bank.homeExtras():'');
    const fab=state.expert&&page!=='login'?btn('expert','Эксперт','expert-fab'):'';
    main.innerHTML=`<article class="phone screen-${page} ${mini?'mini-app':'bank-theme'}" data-page="${page}">
      <header class="app-header"><div class="app-bar">${brand}${navigation}${mini?'<a class="guide-link" href="#sber">‹ СберБанк Онлайн</a>':''}</div></header>
      <div class="phone-scroll ${page===renderedPage?'':'view-enter'}">${top}${body}</div>${fab}</article>`;
    renderedPage=page;
    if(page==='map')mountMap();
    if(page==='sber'||page==='home')maybePauseOffer();
  }
  function bankPage(){
    return `<section><h1 class="screen-title">Способы оплаты</h1><div class="bank-wallet"><small>СберБанк Онлайн · концепт</small><h2>Кошелёк</h2><div><a href="#smile">${icon('scan')}Оплата улыбкой</a><a href="${qrInfo}" target="_blank" rel="noopener">${icon('qr')}По QR</a></div></div><div class="menu-group">${btn('opensetup',icon('camera')+' Регистрация биометрии','menu-row')}${btn('map',icon('map')+' Места на карте','menu-row')}</div></section>`;
  }
  function help() {
    show('Как платить улыбкой', `<div class="steps"><p><b>1. Подключи сервис в Сбере.</b><br>Проверь подключение и выбранную карту в официальном приложении банка.</p><p><b>2. У кассы выбери оплату улыбкой.</b><br>Посмотри в камеру подходящего терминала. Телефон доставать не требуется.</p><p><b>3. Получи прогресс.</b><br>Событие оплаты проходит антифрод и двигает стрик, уровень и задания. В демо терминал эмулируется кнопкой «Оплата».</p></div><a class="primary block" href="${official}" target="_blank" rel="noopener">Инструкция Сбера</a>`);
  }
  function mapPage() {
    const saved = state.places;
    return section('Мои места', `<span class="location">${icon('pin')}Якутск</span>`) + `<p class="section-note">Сохраняй места, где ты сам видел терминал с оплатой улыбкой.</p><div class="map-layout"><section class="pane"><div id="live-map" aria-label="Карта личных мест, Якутск"></div><div class="map-foot"><span>© OpenStreetMap</span>${btn('addplace', 'Добавить точку', 'textbtn')}</div></section><section class="card"><h2 class="card-top">${saved.length ? 'Сохранённые места' : 'Первое место'}</h2>${saved.length ? `<div class="place-list">${saved.map(p => btn('pick', `<span class="tile">${icon('pin')}</span><span><strong>${escapeHTML(p.name)}</strong><small>${escapeHTML(p.address || 'Точка на карте')}</small></span>`, 'place ' + (selected === p.id ? 'active' : ''), `data-id="${p.id}"`)).join('')}</div>` : `<p class="section-note">После покупки поставь точку на карте и дай ей название. Она останется в твоём списке на этом устройстве.</p>`}${btn('addplace', 'Сохранить место', 'secondary bank-link')}</section></div>`;
  }
  function mountMap() {
    if (!window.L) return;
    const p = state.places.find(x => x.id === selected);
    liveMap = L.map('live-map', {
      scrollWheelZoom: false
    }).setView(p ? [p.lat, p.lon] : [62.0325, 129.7302], p ? 15 : 13);
    const offlinePane = liveMap.createPane('city-streets');
    offlinePane.style.zIndex = '175';
    L.geoJSON(window.yakutskStreets, {
      pane: 'city-streets',
      interactive: false,
      style: f => ({
        color: f.properties.major ? '#beaa86' : '#ffffff',
        weight: f.properties.major ? 2.8 : 1.6,
        opacity: 1
      })
    }).addTo(liveMap);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(liveMap);
    for (const place of state.places) {
      const marker = L.circleMarker([place.lat, place.lon], {
        radius: 9,
        weight: 3,
        color: 'white',
        fillColor: '#6841b6',
        fillOpacity: 1
      }).addTo(liveMap);
      marker.bindTooltip(escapeHTML(place.name));
      marker.on('click', () => placeDetail(place.id));
    }
    liveMap.on('click', ev => newPlace(ev.latlng.lat, ev.latlng.lng));
  }
  function newPlace(lat, lon) {
    const at = liveMap?.getCenter() || {
      lat: 62.0325,
      lng: 129.7302
    };
    const a = lat ?? at.lat,
      b = lon ?? at.lng;
    show('Сохранить место', `<form id="new-place"><p class="muted">Отметь место, где ты видел оплату улыбкой. Нажатие на карту задаёт точное положение.</p><label class="form-label" for="pname">Название места</label><input id="pname" name="name" maxlength="65" required autocomplete="off" placeholder="Например, кофейня у работы"><label class="form-label" for="addr">Адрес или ориентир</label><input name="address" id="addr" maxlength="100" placeholder="Необязательно"><div class="coordinate-row"><label>Широта<input id="plat" name="lat" type="number" min="-85" max="85" step="any" required value="${a.toFixed(5)}"></label><label>Долгота<input id="plon" name="lon" type="number" min="-180" max="180" step="any" required value="${b.toFixed(5)}"></label></div><button type="button" class="textbtn" data-action="locate">Моё местоположение</button><p id="geo-status" class="small-note" role="status"></p><button class="primary block" type="submit">Сохранить точку</button></form>`);
  }
  function placeDetail(id) {
    const p = state.places.find(x => x.id === id);
    if (!p) return;
    selected = id;
    render();
    show(escapeHTML(p.name), `<p class="muted">${escapeHTML(p.address || 'Личная отметка на карте')}</p><div class="actions"><a class="primary" href="https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=17/${p.lat}/${p.lon}" target="_blank" rel="noopener">Открыть на карте</a>${btn('close', 'Готово', 'secondary')}</div>`);
  }
  /* ---------- Оплата: эмулятор терминала → антифрод → геймификация ---------- */
  const kindFor = category => ({coffee:'coffee', groceries:'shop', food:'food'})[category] || category;
  const bonusLabel = () => ({savings:'на накопительный счёт', charity:'в благотворительный фонд'})[state.bonusTarget] || 'в игре';
  const scanAnim = text => `<div class="scan-anim" role="status">${state.uliHidden?'':screens.sticker('lime')}<span class="ring" aria-hidden="true"></span><p>${text}</p></div>`;
  function afterScan(text, done) {
    show('Оплата улыбкой', scanAnim(text));
    setTimeout(done, reducedMotion() ? 150 : 1100);
  }
  function paySheet() {
    payDraft ||= {partner: catalog.partners[0].id, amount: 320, member: 'me'};
    show('Оплата улыбкой', bank.terminalSheet(payDraft));
  }
  function buildEvent(partner, amount, member, ts) {
    const who = (state.family || []).find(m => m.id === member);
    const event = {
      id: randomID(), ts, day: today(), amount,
      partner: partner.name, terminalId: partner.id, category: partner.category, kind: kindFor(partner.category),
      lat: partner.lat ?? null, lon: partner.lon ?? null,
      placeKey: partner.category === 'utilities' ? null : partner.name.toLocaleLowerCase('ru-RU'),  // ЖКХ — не «место» для челленджа
      member, card: member === 'me' || who?.sameCard ? 'card-4512' : 'card-' + member, source: 'terminal'
    };
    return Object.assign(event, features.evaluate(event, state.events));
  }
  // ?demo — неделя примерных оплат и семья; вход в Сбер Улыбку всё равно через биометрию.
  function seedDemo() {
    const ready = new URLSearchParams(location.search).get('demo') === 'ready';  // ?demo=ready — без онбординга, для скриншотов
    state = {...fresh(), loggedIn: true, entered: ready, nickname: 'Алина', facePractice: ready, preferredCard: 'Карта Сбера', ageGroup: '30-44',
      family: [{id: 'mom', name: 'Мама', relation: 'Родитель', sameCard: false}, {id: 'kid', name: 'Тимур', relation: 'Ребёнок', sameCard: true}]};
    const plan = [[-6,'ykt-coffee-07',280,'me',9],[-5,'ykt-shop-03',1240,'me',18],[-4,'ykt-coffee-12',310,'me',8],[-4,'ykt-food-05',450,'mom',13],
      [-3,'ykt-pharm-02',620,'me',19],[-2,'ykt-shop-09',980,'mom',17],[-1,'ykt-coffee-07',340,'me',9],[-1,'ykt-coffee-07',330,'me',9.05],[-1,'ykt-food-05',390,'me',13],[0,'ykt-metro-01',50,'me',8.5],[0,'ykt-coffee-07',320,'me',9]];
    for (const [d, pid, amount, member, hour] of plan) {
      state.dayOffset = d;
      const ts = (calendarDay() + d) * DAY + (hour - 9) * 3600000;  // часы в UTC+9, Якутск
      state.events.push(buildEvent(catalog.partners.find(p => p.id === pid), amount, member, ts));
    }
    state.dayOffset = 0;
    persist();
    history.replaceState(null, '', location.pathname + location.hash);
  }
  // Единая точка записи оплаты: эмулятор, платежи ЖКХ и сценарии эксперта идут через неё.
  function recordPayment({partner, amount, member = 'me', ts = nowTs()}) {
    const event = buildEvent(partner, amount, member, ts);
    const before = screens.balance(), wasDone = goalDone(), first = !state.events.some(e => e.ts && e.counted === 'full' && (e.member || 'me') === 'me');
    state.events.push(event);
    const completedGoal = !wasDone && goalDone();
    if (completedGoal) state.earnedGoal = true;
    const line = window.uliAI.templates.payment(event);
    state.uliMsg = {text: line, emotion: event.counted === 'full' ? 'proud' : 'calm', source: 'template', day: today()};
    persist();
    render();
    return {event, gain: screens.balance() - before, completedGoal, first: first && event.counted === 'full' && member === 'me'};
  }
  function paymentResult({event, gain, completedGoal, first}, title) {
    const fam = features.familyStreak(state.events, today());
    const visited = new Set(state.events.filter(e => e.day === event.day && !e.refunded && e.counted === 'full' && (e.member || 'me') === 'me').map(e => e.placeKey)).size;
    const who = (state.family || []).find(m => m.id === event.member)?.name;
    const head = event.counted === 'none' ? 'Оплата прошла' : first ? 'Первая улыбка!' : 'Так держать!';
    show(title || head, `<div class="receipt reward-arrival">${state.uliHidden?'':screens.sticker(event.counted === 'none' ? 'frost' : 'lime')}<div><div class="reward-txt">${gain ? `+${gain} ₽ ${bonusLabel()}` : `−${screens.fmt(event.amount)} ₽`}</div><strong>${escapeHTML(event.partner)}</strong><p class="sub">${who ? escapeHTML(who) + ' · ' : ''}${dateText(event.day)}</p></div></div>
      <p class="verdict-line"><i class="verdict ${event.counted}">${bank.verdictLabel[event.counted]}</i> ${escapeHTML(event.reason)}</p>
      ${bank.uliBubble(state.uliMsg.text)}${completedGoal ? '<p>Личная цель недели выполнена.</p>' : ''}
      <div class="progress-title"><span>Места сегодня</span><strong>${Math.min(visited,3)} / 3</strong></div><progress value="${Math.min(visited,3)}" max="3"></progress>
      <p class="small-note">Семейный стрик: ${fam} дн.</p>${btn('close','Готово','primary block')}`);
  }
  function pay(form) {
    const f = new FormData(form);
    const partner = catalog.partners.find(p => p.id === f.get('partner'));
    const amount = Math.round(Number(f.get('amount')));
    const member = String(f.get('member') || 'me');
    if (!partner || !(amount > 0 && amount <= 100000)) return;
    payDraft = {partner: partner.id, amount, member};
    afterScan('Терминал узнаёт тебя…', () => paymentResult(recordPayment({partner, amount, member})));
  }

  /* ---------- Ули: контекст для ИИ, итог недели, пауза, вопросы ---------- */
  function aiContext(trigger, extra = {}) {
    const b = features.budget(state.events, today());
    let top = b.byCategory.map(([c]) => c);
    if (!top.length) {
      const all = {};
      for (const e of state.events) if (e.ts && !e.refunded) all[e.category] = (all[e.category] || 0) + 1;
      top = Object.entries(all).sort((x, y) => y[1] - x[1]).map(([c]) => c);
    }
    if (trigger === 'pause') top = top.filter(c => c !== 'utilities');  // повод вернуться — покупка, а не квитанция
    return {trigger, ageGroup: state.ageGroup || null, simpleMode: !!state.simpleMode, level: screens.levelName(), streak: screens.streak(),
      familyStreak: features.familyStreak(state.events, today()), daysSinceSmile: features.daysSinceSmile(state.events, today()),
      count: b.count, secondsSaved: b.secondsSaved, topCategories: top, topLabel: catalog.categories[top[0]], ...extra};
  }
  const sourceNote = r => `<p class="small-note">${r.source === 'llm' ? 'Ответ сгенерирован Claude через ИИ-прокси.' : 'ИИ-прокси недоступен — Ули ответил шаблоном.'}</p>`;
  async function uliSheet(title, context) {
    show(title, `<div class="uli-loading">${state.uliHidden?'':screens.sticker('lime')}<p>Ули думает…</p></div>`);
    const result = await window.uliAI.ask(context);
    state.uliMsg = {text: result.message, emotion: result.emotion, source: result.source, day: today()};
    persist();
    if (!modal.open || !$('.uli-loading')) { render(); return; }
    show(title, bank.uliBubble(result.message) + bank.offerCard(result.offer, result.source) + sourceNote(result) + btn('close', 'Спасибо, Ули', 'primary block'));
    render();
  }
  // Пауза 3+ дня: вместо игры — персональный повод вернуться (один запрос в день).
  async function maybePauseOffer() {
    const gap = features.daysSinceSmile(state.events, today());
    if (pauseInFlight || gap == null || gap < 3 || state.pauseOffer?.day === today()) return;
    pauseInFlight = true;
    const result = await window.uliAI.ask(aiContext('pause'));
    pauseInFlight = false;
    state.pauseOffer = {day: today(), message: result.message, offerId: result.offer?.id || null, source: result.source};
    persist();
    if (!modal.open) render();
  }
  function askSheet() {
    const presets = ['Это безопасно?', 'Что если терминал меня не узнает?', 'Где можно платить улыбкой?'];
    show('Спросить Ули', `<form id="ask-uli"><label class="form-label" for="question">Твой вопрос</label><input id="question" name="question" maxlength="300" required autocomplete="off" placeholder="Например, а если я в очках?"><div class="tabs-strip">${presets.map(q => `<button type="button" class="chip-btn" data-action="askpreset" data-id="${escapeHTML(q)}">${q}</button>`).join('')}</div><button class="primary block">Спросить</button></form>`);
  }

  /* ---------- Семья и бюджет ---------- */
  function familySheet() {
    const fam = state.family || [];
    show('Семейный стрик', `<p class="muted">День засчитан, если улыбкой платил хотя бы один член семьи. Так привычку поддерживают и те, кто платит не каждый день.</p>
      <p class="big-number">${features.familyStreak(state.events, today())} дн.</p>
      ${fam.length ? `<div class="menu-group">${fam.map(m => `<div class="menu-row"><span class="menu-pic">${escapeHTML(m.name.slice(0,1))}</span><span><strong>${escapeHTML(m.name)}</strong><small>${escapeHTML(m.relation)}${m.sameCard ? ' · общая карта' : ''}</small></span>${btn('removemember','Убрать','textbtn',`data-id="${m.id}"`)}</div>`).join('')}</div>` : ''}
      <form id="family-add"><label class="form-label" for="fam-name">Имя</label><input id="fam-name" name="name" maxlength="20" required autocomplete="off" placeholder="Например, мама">
      <label class="form-label" for="fam-rel">Кто это</label><select id="fam-rel" name="relation"><option>Родитель</option><option>Супруг(а)</option><option>Ребёнок</option><option>Бабушка или дедушка</option></select>
      <label class="check-row"><input type="checkbox" name="sameCard"> Платит моей картой</label><button class="secondary block">Добавить в семью</button></form>
      ${fam.length ? '' : btn('demofamily', 'Добавить демо-семью', 'textbtn')}
      <p class="small-note">Антифрод: одной картой в семейный стрик идёт одна оплата в день.</p>`);
  }
  function budgetSheet() {
    const b = features.budget(state.events, today());
    const max = Math.max(1, ...b.byCategory.map(([, v]) => v));
    const delta = b.prevTotal ? Math.round((b.total - b.prevTotal) * 100 / b.prevTotal) : null;
    show('Умный бюджет', `<div class="budget-top"><div><b>${Math.round(b.secondsSaved / 60)} мин</b><small>сэкономлено у касс</small></div><div><b>${b.phoneFree}</b><small>раз без телефона и карты</small></div></div>
      ${b.byCategory.length ? `<div class="budget-bars">${b.byCategory.map(([c, v]) => `<div><span>${catalog.categories[c] || c}</span><i style="width:${Math.round(v * 100 / max)}%"></i><b>${screens.fmt(v)} ₽</b></div>`).join('')}</div>` : '<p class="muted">За последние 7 дней оплат улыбкой не было.</p>'}
      ${delta !== null ? `<p>По сравнению с прошлой неделей траты улыбкой ${delta >= 0 ? 'выросли' : 'снизились'} на ${Math.abs(delta)}%.</p>` : ''}
      <p class="small-note">Время считаем как ~18 секунд на оплату: не нужно доставать телефон или карту.</p>${btn('weekly', 'Итог недели от Ули', 'primary block')}`);
  }

  /* ---------- Вход, платежи ЖКХ ---------- */
  function finishLogin(how) {
    state.loggedIn = true;
    persist();
    close();
    nav('sber');
    notify(how === 'smile' ? 'Вход выполнен улыбкой' : how === 'skip' ? 'Вход без камеры — только для демо' : 'Вход выполнен по коду');
  }
  function gosSheet(id) {
    const item = bank.gosList.find(g => g[0] === id);
    if (!item) return;
    show(item[1], `<p class="muted">${item[2]}</p><p class="big-number">${screens.fmt(item[3])} ₽</p><p>Вместо СМС-кода подтверди платёж взглядом в камеру телефона. Это засчитается в семейный стрик.</p>${btn('gosconfirm', icon('smile') + ' Подтвердить улыбкой', 'primary block', `data-id="${id}"`)}`);
  }
  function gosConfirm(id) {
    const [tid, title, , sum] = bank.gosList.find(g => g[0] === id);
    afterScan('Подтверждаем улыбкой…', () => paymentResult(recordPayment({partner: {id: tid, name: title, category: 'utilities', lat: null, lon: null}, amount: sum}), 'Платёж подтверждён'));
  }

  /* ---------- Режим эксперта: правила, журнал, сценарии ---------- */
  function expertSheet() {
    const r = features.rules;
    const log = state.events.filter(e => e.ts).slice(-6).reverse();
    show('Режим эксперта', `<p class="muted">Панель для жюри: как антифрод решает, засчитать ли оплату.</p>
      <div class="rules-grid"><span>Мин. сумма для заданий</span><b>${r.minAmount} ₽</b><span>Окно дробления</span><b>${r.splitWindowMin} мин</b><span>Зачётных оплат в день</span><b>${r.dailyCap}</b><span>Макс. скорость</span><b>${r.maxSpeedKmh} км/ч</b></div>
      <h3 class="group-title">Сценарии</h3><div class="scenario-grid">${btn('scen-small','Покупка 50 ₽','chip-btn')}${btn('scen-split','Дробление чека','chip-btn')}${btn('scen-teleport','«Телепорт» в Москву','chip-btn')}${btn('scen-refund','Возврат последней','chip-btn')}${btn('time-day','+1 день','chip-btn')}${btn('time-pause','Пауза 4 дня','chip-btn')}</div>
      <h3 class="group-title">Журнал антифрода</h3>${log.length ? `<div class="fraud-log">${log.map(e => `<div><i class="verdict ${e.refunded ? 'none' : e.counted}">${e.refunded ? 'Возврат' : features.ruleNames[e.rule]}</i><span>${escapeHTML(e.partner)} · ${screens.fmt(e.amount)} ₽</span></div>`).join('')}</div>` : '<p class="small-note">Оплат пока нет.</p>'}
      <p class="small-note">Сдвиг времени: ${state.dayOffset || 0} дн. ${btn('reset','Сбросить демо-данные','textbtn')}</p>`);
  }
  function scenario(kind) {
    const ykt = catalog.partners.find(p => p.id === 'ykt-coffee-07');
    if (kind === 'small') return paymentResult(recordPayment({partner: catalog.partners.find(p => p.id === 'ykt-metro-01'), amount: 50}), 'Сценарий: 50 ₽');
    if (kind === 'split') {
      recordPayment({partner: ykt, amount: 400, ts: nowTs() - 3 * 60000});
      return paymentResult(recordPayment({partner: ykt, amount: 390}), 'Сценарий: дробление');
    }
    if (kind === 'teleport') {
      recordPayment({partner: catalog.partners.find(p => p.id === 'ykt-shop-03'), amount: 760, ts: nowTs() - 20 * 60000});
      return paymentResult(recordPayment({partner: catalog.partners.find(p => p.id === 'msk-coffee-01'), amount: 310}), 'Сценарий: телепорт');
    }
    if (kind === 'refund') {
      const last = state.events.filter(e => e.ts && !e.refunded && e.counted === 'full').sort((a, b) => b.ts - a.ts)[0];
      if (!last) return notify('Нет засчитанных оплат для возврата');
      refund(last.id);
    }
  }
  function refund(id) {
    const e = state.events.find(x => x.id === id);
    if (!e || e.refunded) return;
    const before = screens.balance();
    e.refunded = true; e.rule = 'refund'; e.reason = 'Покупка возвращена: награда за неё отменена.';
    persist(); render();
    show('Возврат покупки', `<p><i class="verdict none">Возврат</i> ${escapeHTML(e.partner)} · ${screens.fmt(e.amount)} ₽</p><p>${before - screens.balance() ? `Награда отменена: −${before - screens.balance()} ₽ ${bonusLabel()}.` : 'Эта покупка не давала награды, прогресс не изменился.'}</p>${btn('close','Готово','primary block')}`);
  }
  function txDetail(id) {
    const e = state.events.find(x => x.id === id);
    if (!e) return;
    show(escapeHTML(e.partner), `<p class="big-number">−${screens.fmt(e.amount)} ₽</p><p class="verdict-line"><i class="verdict ${e.refunded ? 'none' : e.counted}">${e.refunded ? 'Возврат' : bank.verdictLabel[e.counted]}</i> ${escapeHTML(e.reason || '')}</p><p class="small-note">Правило: ${features.ruleNames[e.rule] || '—'} · терминал ${escapeHTML(e.terminalId)}</p>${state.expert && !e.refunded ? btn('refund','Оформить возврат','secondary block',`data-id="${e.id}"`) : ''}${btn('close','Закрыть','primary block')}`);
  }
  function duo() {
    const d = state.duo,
      invitation = d ? 'PX1-' + d.owner + '-' + d.id : '',
      receipt = d ? 'PX2-' + d.owner + '-' + d.id + '-' + state.device : '';
    const input = (action, label) => `<form class="code-form" data-code="${action}"><label class="form-label" for="pair-code">${label}</label><input id="pair-code" maxlength="90" autocomplete="off" autocapitalize="none" placeholder="Вставь код друга" required><button class="secondary block">Применить код</button><p class="small-note" role="status" id="code-status"></p></form>`;
    const share = (c, t) => `<label class="form-label" for="share-code">${t}</label><input id="share-code" readonly value="${c}">${btn('share', 'Поделиться кодом', 'secondary block')}`;
    let inside;
    if (!d) inside = btn('startduo', 'Создать приглашение', 'primary block') + input('join', 'Уже есть приглашение?');else if (d.owner === state.device) inside = (duoDone() ? '<p class="group-link">Достижение открыто · +100 ₽ в игре каждому!</p>' : duoMine() ? share(invitation, 'Код для друга') : '<p class="group-link">Сначала добавь свою отметку за сегодня. Затем сможешь пригласить друга.</p>') + (d.friend ? '' : input('reply', 'Ответ друга после его отметки'));else inside = duoMine() ? share(receipt, 'Отправь ответ создателю цели') : '<p class="group-link">Приглашение принято. Добавь личную отметку, чтобы получить код ответа.</p>';
    show('Вместе теплее', `<p class="muted">Пригласи друга. Когда каждый отметит оплату улыбкой, вы откроете общее достижение и получите по 100 ₽ на игровые счета. Обменяйтесь кодами в своём мессенджере.</p>${d ? `<p class="small-note">Твоя отметка · ${duoMine() ? 'есть' : 'ожидается'}</p>` : ''}${inside}`);
  }
  const official = 'https://www.sberbank.ru/ru/person/payments/sberpay/oplata-ulybkoi';
  const qrInfo = 'https://www.sberbank.ru/ru/aktivniy_vozrast/blog/finance/kak-oplachivat-pokupki-sberkartoi-s-pomoshyu-smartfona-kuarkoda-i-ulibki';
  let liveMap = null;
  function randomID() {
    return Array.from(crypto.getRandomValues(new Uint8Array(6)), n => n.toString(16).padStart(2, '0')).join('');
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]);
  }
  document.addEventListener('submit', e => {
    const form = e.target;
    if (form.id === 'terminal') {
      e.preventDefault();
      pay(form);
      return;
    }
    if (form.id === 'pin-login') {
      e.preventDefault();
      const name = form.elements.nickname.value.trim();
      if (name) state.nickname = name;
      finishLogin('pin');
      return;
    }
    if (form.id === 'ask-uli') {
      e.preventDefault();
      const question = form.elements.question.value.trim();
      if (question) uliSheet('Ули отвечает', aiContext('question', {question}));
      return;
    }
    if (form.id === 'family-add') {
      e.preventDefault();
      const f = new FormData(form), name = String(f.get('name')).trim();
      if (!name) return;
      state.family = [...(state.family || []), {id: randomID(), name, relation: String(f.get('relation')), sameCard: f.get('sameCard') === 'on'}];
      persist(); render(); familySheet();
      return;
    }
    if(form.id==='profile-name'){
      e.preventDefault();
      const value=form.elements.nickname.value.trim();
      if(!value){form.elements.nickname.focus();return}
      state.nickname=value;persist();close();render();notify('Имя сохранено');return;
    }
    if (form.id === 'new-place') {
      e.preventDefault();
      const f = new FormData(form);
      const name = String(f.get('name')).trim(),
        lat = Number(f.get('lat')),
        lon = Number(f.get('lon'));
      if (!name) {
        $('#pname').focus();
        return;
      }
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) return;
      const id = randomID();
      state.places.push({
        id,
        name,
        address: String(f.get('address')).trim(),
        lat,
        lon
      });
      selected = id;
      persist();
      close();
      render();
      notify('Место сохранено');
      return;
    }
    if (!form.dataset.code) return;
    e.preventDefault();
    const parts = $('#pair-code').value.trim().split('-');
    const [version, owner, id, peer] = parts;
    const valid = s => /^[a-f0-9]{12}$/.test(s || '');
    if (form.dataset.code === 'join' && parts.length === 3 && version === 'PX1' && valid(owner) && valid(id) && owner !== state.device && !state.duo) {
      state.duo = {
        id,
        owner,
        start: today(),
        friend: true
      };
      persist();
      render();
      duo();
      return;
    }
    if (form.dataset.code === 'reply' && parts.length === 4 && version === 'PX2' && owner === state.device && id === state.duo?.id && valid(peer) && peer !== owner) {
      state.duo.friend = true;
      persist();
      render();
      duo();
      return;
    }
    $('#code-status').textContent = 'Проверь код: он должен быть от друга и относиться к этой цели.';
  });
  const modal = $('#sheet'),
    main = $('#main');
  let stopRegistration = null;
  function leaveRegistration() {
    if (stopRegistration) stopRegistration();
    stopRegistration = null;
    modal.classList.remove('registration-sheet');
  }
  // Вход в банк по улыбке: настоящая камера, лицо в кадре → улыбка → вход (face-login.js).
  function faceLogin() {
    show('Вход по улыбке', '<div id="face-login"></div>');
    modal.classList.add('registration-sheet');
    stopRegistration = window.mountFaceLogin($('#face-login'), {
      allowSkip: !!state.expert,
      onSuccess: ({skipped}) => finishLogin(skipped ? 'skip' : 'smile')
    });
  }
  // Биометрия обязательна при первом входе в Сбер Улыбку: без неё главная не открывается.
  // mode 'enter' — пользователь сказал «биометрия уже есть»: проверяем камерой и сразу пускаем внутрь.
  function registration(mode = 'setup') {
    show(mode === 'enter' ? 'Проверка биометрии' : 'Регистрация биометрии', '<div id="registration-preview"></div>');
    modal.classList.add('registration-sheet');
    stopRegistration = window.mountRegistration($('#registration-preview'), official, (result = {}) => {
      state.facePractice = true;
      if (mode === 'enter') {
        state.entered = true;
        history.replaceState(null, '', location.pathname + location.search + '#home');  // без hashchange: шторка успеха остаётся
      }
      persist();
      render();
      if (mode === 'enter') notify(result.skipped ? 'Вход без камеры — только для демо' : 'Биометрия подтверждена — добро пожаловать в Сбер Улыбку');
    }, {allowSkip: !!state.expert});
  }
  function show(title, body) {
    leaveRegistration();
    if (!modal.open) lastFocus = document.activeElement;
    $('#sheet-body').innerHTML = `<h2 id="sheet-title">${title}</h2>${body}`;
    if (!modal.open) modal.showModal();
  }
  function close() {
    leaveRegistration();
    modal.close();
  }
  modal.addEventListener('close', () => {
    if (modal.open) return;
    leaveRegistration();
    game = null;
    if (lastFocus?.isConnected) lastFocus.focus();
  });
  modal.addEventListener('click', e => {
    if (e.target === modal) {
      const b = modal.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close();
    }
  });
  let noticeTimer;
  function notify(t) {
    const el = $('#notice');
    el.textContent = t;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      el.textContent = '';
    }, 3300);
  }
  function nav(page) {
    if (modal.open) close();
    if (location.hash === '#' + page) {
      render();
      return;
    }
    location.hash = page;
  }
  window.addEventListener('hashchange', () => {
    if (modal.open) close();
    render();
    window.scrollTo(0, 0);
    main.focus({
      preventScroll: true
    });
  });
  function section(title, right = '') {
    return `<div class="section-head"><h1>${title}</h1>${right}</div>`;
  }
  function navHTML(page) {
    if (isMini(page)) {
      const current = page === 'map' ? 'quests' : page;
      const calmLabels = {quests: 'Цели', ranking: 'Рейтинг'};
      return miniTabs.map(([id, label, symbol]) => [id, screens.calm() && calmLabels[id] || label, symbol]).map(([id, label, symbol]) => `<a href="#${id}" ${current === id ? 'class="active" aria-current="page"' : ''}>${icon(symbol)}${label}</a>`).join('');
    }
    const active = page === 'bank' ? 'sber' : page;
    return tabs.map(([id, label, symbol]) => `<a href="#${id}" ${active === id ? 'class="active" aria-current="page"' : ''}>${icon(symbol)}${label}</a>`).join('');
  }
  function goalSheet() {
    show('Цель на неделю', `${state.goal ? `<p class="small-note">Текущая цель · ${contexts[state.goal.kind].name} · ${goalDays()} из ${state.goal.target} дней</p>` : ''}<p class="muted">Где ты обычно бываешь? Отмечай дни с оплатой улыбкой в выбранных местах.</p><div class="choices">${Object.entries(contexts).map(([k, v]) => btn('context', `<span class="tile">${icon(k)}</span><span class="grow"><strong>${v.name}</strong><small>${v.desc}</small></span>${draft.kind === k ? icon('check') : ''}`, 'choice ' + (draft.kind === k ? 'selected' : ''), `data-id="${k}" aria-pressed="${draft.kind === k}"`)).join('')}</div><span class="form-label">Сколько дней на этой неделе?</span><div class="seg">${[2, 3].map(n => btn('target', `${n} дня`, 'filter ' + (draft.target === n ? 'active' : ''), `data-id="${n}" aria-pressed="${draft.target === n}"`)).join('')}</div>${btn('savegoal', 'Сохранить цель', 'primary block')}`);
  }
  function startGame() {
    if (daySet().size < 3) return;
    const deck = ['snow', 'snow', 'sun', 'sun', 'star', 'star'];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    game = {
      deck,
      open: [],
      matched: [],
      locked: false
    };
    gameSheet();
  }
  function gameSheet() {
    const names = {
        snow: 'Снежинка',
        sun: 'Солнце',
        star: 'Звезда'
      },
      won = game.matched.length === 6;
    show('Северные пары', `<p class="muted">${won ? 'Все три пары собраны. Достижение «Звездочёт» открыто!' : 'Открывай по две карточки и запоминай символы.'}</p><div class="gameboard">${game.deck.map((x, i) => {
      const m = game.matched.includes(i),
        o = game.open.includes(i) || m;
      return btn('flip', o ? icon(x) : '✧', m ? 'matched' : o ? 'revealed' : '', `data-id="${i}" aria-label="Карточка ${i + 1}, ${o ? names[x] : 'закрыта'}" ${m || o || game.locked ? 'disabled' : ''}`);
    }).join('')}</div>${won ? btn('close', 'Готово', 'primary block') : ''}`);
  }
  function flip(i) {
    const current = game;
    if (!current || current.locked || current.open.includes(i) || current.matched.includes(i)) return;
    current.open.push(i);
    if (current.open.length === 2) {
      const [a, b] = current.open;
      if (current.deck[a] === current.deck[b]) {
        current.matched.push(a, b);
        current.open = [];
        if (current.matched.length === 6) {
          state.gamesWon++;
          persist();
          render();
        }
      } else {
        current.locked = true;
        setTimeout(() => {
          if (game !== current || !modal.open) return;
          current.open = [];
          current.locked = false;
          gameSheet();
        }, 850);
      }
    }
    gameSheet();
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const id = el.dataset.id;
    switch (el.dataset.action) {
      case 'home':
      case 'collection':
      case 'map':
        nav(el.dataset.action);
        break;
      case 'close':
        close();
        break;
      case 'goal':
        draft = {
          kind: state.goal?.kind || 'coffee',
          target: state.goal?.target || 2
        };
        goalSheet();
        break;
      case 'context':
        draft.kind = id;
        goalSheet();
        break;
      case 'target':
        draft.target = Number(id);
        goalSheet();
        break;
      case 'savegoal':
        state.goal = {
          ...draft,
          start: today(),
          from: state.events.length
        };
        persist();
        close();
        render();
        notify('Личная цель сохранена');
        break;
      case 'help':
        help();
        break;
      case 'registration':
        registration();
        break;
      case 'addplace':
        newPlace();
        break;
      case 'pick':
        placeDetail(id);
        break;
      case 'markSheet':
      case 'pay':
        paySheet();
        break;
      case 'locate':
        {
          const status = $('#geo-status');
          if (!navigator.geolocation) {
            status.textContent = 'Выбери точку на карте.';
            break;
          }
          status.textContent = 'Определяем положение…';
          navigator.geolocation.getCurrentPosition(pos => {
            if (!status.isConnected) return;
            $('#plat').value = pos.coords.latitude.toFixed(5);
            $('#plon').value = pos.coords.longitude.toFixed(5);
            status.textContent = 'Координаты заполнены.';
          }, () => {
            if (status.isConnected) status.textContent = 'Положение недоступно. Можно нажать на карту или ввести координаты.';
          }, {
            timeout: 8000
          });
          break;
        }
      case 'share':
        {
          const field = $('#share-code');
          const message = field.value;
          if (navigator.share) {
            navigator.share({
              text: message
            }).catch(err => {
              if (err.name !== 'AbortError') field.select();
            });
          } else if (navigator.clipboard) {
            navigator.clipboard.writeText(message).then(() => {
              el.textContent = 'Код скопирован';
            }, () => field.select());
          } else {
            field.select();
            el.textContent = 'Скопируй выделенный код';
          }
          break;
        }
      case 'existing':
        // «Биометрия уже есть» больше не пропускает проверку: сначала камера, потом вход.
        if (state.facePractice) { state.entered = true; persist(); nav('smile'); }
        else registration('enter');
        break;
      case 'finishsetup':
        if (!state.facePractice) { registration(); break; }
        state.entered=true;persist();nav('smile');break;
      case 'openbank': nav('bank');break;
      case 'opensetup': nav('setup');break;
      case 'filteraward':
        screens.filters.award=id;screens.filters.limit=9;render();break;
      case 'moreawards':
        screens.filters.limit+=12;render();break;
      case 'filterrank': screens.filters.rank=id;render();break;
      case 'awarddetail':{
        const [title,,symbol,count,max,detail]=screens.awards()[Number(id)];
        show(title, screens.sticker('lime',escapeHTML(symbol))+`<p>${detail}</p><p class="small-note">${Math.min(count,max)} из ${max} · ${count>=max?'Открыто':'В процессе'}</p>`+btn('close','Понятно','primary block'));break;
      }
      case 'privacy':
        show('Данные и камера','<p>При открытии камеры браузер запрашивает разрешение. Подсказки работают на устройстве. Видео, звук с микрофона и координаты лица не сохраняются. При выходе камера выключается.</p><p class="small-note">Это самостоятельный хакатонный MVP. Зарегистрировать биометрию и привязать настоящую карту можно в Сбере.</p>'+btn('close','Понятно','primary block'));break;
      case 'editname':
        show(currentPage()==='setup'?'Сбер ID · игровой профиль':'Моё имя',`<form id="profile-name">${currentPage()==='setup'?'<p class="small-note">Для прототипа достаточно имени. Вход в банковский аккаунт не требуется.</p>':''}<label class="form-label" for="nickname">Как к тебе обращаться?</label><input id="nickname" name="nickname" maxlength="22" value="${screens.name()}" required autocomplete="off"><button class="primary block">Сохранить</button></form>`);break;
      case 'choosecard':
        show('Выбери карту','<p>Какой картой ты обычно пользуешься? Здесь сохраняется только твой выбор. Подключение карты доступно в Сбере.</p>'+['Карта Сбера','Карта другого банка'].map(v=>btn('cardchoice',v,'secondary block',`data-id="${v}"`)).join(''));break;
      case 'cardchoice':
        state.preferredCard=id;persist();close();render();break;
      case 'points':
        show('Игровой счёт',`<p class="big-number">${screens.balance()} ₽</p><p>Первая отметка — 300 ₽. Каждый следующий отмеченный день — 10 ₽, с уровня «Алмаз» — 20 ₽. Три разных места за день дают ещё 50 ₽, совместная цель с другом — по 100 ₽ каждому.</p><p class="small-note">Уровни Ули: Льдинка → Снежинка → Иней → Айсберг → Алмаз. Новый уровень открывается каждые три отмеченных дня. Все суммы в MVP условные.</p>`+btn('close','Готово','primary block'));break;
      case 'updates':
        show('Уведомления',state.events.length?`<p>Последняя отметка — ${dateText(state.events[state.events.length-1].day)}. Новые достижения появляются в разделе «Награды».</p>`:'<p>Пока тихо. После первой отметки откроется достижение «Первая улыбка».</p>');break;
      case 'questinfo':
        show('Улыбнись в 3 разных местах','<p>Отметь сегодня три разных места, где платил улыбкой. За третье место Ули добавит 50 ₽ на игровой счёт. Завтра начнётся новый челлендж.</p>'+btn('markSheet','Отметить место','primary block'));break;
      case 'payinfo':
        show('Оплата улыбкой', '<p>На кассе выбери оплату улыбкой и посмотри в камеру терминала. После покупки можешь сохранить личную отметку.</p>'+btn('markSheet','Отметить покупку','primary block')+btn('map','Открыть карту','secondary block'));break;
      case 'rankinginfo':
        show('О рейтинге','<p>Твои очки здесь равны числу личных отметок. Соперники и результаты городов приведены для примера. Попробуй реальный челлендж по коду с другом.</p>'+btn('duo','Пригласить друга','primary block'));break;
      case 'gameinfo':
        if(daySet().size>=3)startGame();
        else show('Северные пары','<p>Игра откроется, когда отметишь оплаты в три разных дня.</p>'+btn('goal','Выбрать цель','primary block'));break;
      case 'loginsmile':
        faceLogin();
        break;
      case 'pindigit':
        if (pinCode.length < 5) pinCode += id;
        render();
        if (pinCode.length === 5) { pinCode = ''; setTimeout(() => finishLogin('pin'), 180); }
        break;
      case 'pinback':
        pinCode = pinCode.slice(0, -1); render(); break;
      case 'gosmile': nav('smile'); break;
      case 'qrinfo':
        show('Оплата по QR', `<p>QR-код требует достать телефон, открыть приложение и навести камеру. Улыбкой — просто посмотреть в терминал.</p><a class="secondary block" href="${qrInfo}" target="_blank" rel="noopener">Как платить по QR</a>${btn('pay', 'Попробовать улыбкой', 'primary block')}`);
        break;
      case 'amountpreset': { const input = $('#amount'); if (input) input.value = id; break; }
      case 'gospay': gosSheet(id); break;
      case 'gosconfirm': gosConfirm(id); break;
      case 'txdetail': txDetail(id); break;
      case 'refund': refund(id); break;
      case 'family': familySheet(); break;
      case 'removemember':
        state.family = (state.family || []).filter(m => m.id !== id);
        persist(); render(); familySheet(); break;
      case 'demofamily':
        state.family = [{id: randomID(), name: 'Мама', relation: 'Родитель', sameCard: false}, {id: randomID(), name: 'Тимур', relation: 'Ребёнок', sameCard: true}];
        persist(); render(); familySheet(); break;
      case 'budget': budgetSheet(); break;
      case 'weekly': uliSheet('Итог недели', aiContext('weekly')); break;
      case 'askuli': askSheet(); break;
      case 'askpreset': uliSheet('Ули отвечает', aiContext('question', {question: id})); break;
      case 'togglesimple':
        state.simpleMode = !state.simpleMode; persist(); render(); notify(state.simpleMode ? 'Простой режим включён' : 'Простой режим выключен'); break;
      case 'toggleuli':
        state.uliHidden = !state.uliHidden; persist(); render(); break;
      case 'toggletheme':
        state.theme = screens.calm() ? 'bright' : 'calm'; persist(); render();
        notify(screens.calm() ? 'Спокойное оформление' : 'Яркое оформление по макетам');
        break;
      case 'toggleexpert':
        state.expert = !state.expert; persist(); render(); notify(state.expert ? 'Режим эксперта: кнопка внизу экрана' : 'Режим эксперта выключен'); break;
      case 'agegroup':
        show('Возраст', `<p class="muted">В продукте возраст приходит из профиля банка. С 30 лет — спокойное оформление, с 45 — ещё и простой режим.</p><div class="tabs-strip">${[['18-29','до 30'],['30-44','30–44'],['45-59','45–59'],['60+','60 и старше']].map(([a, label]) => btn('setage', label, 'chip-btn' + (state.ageGroup === a ? ' chosen' : ''), `data-id="${a}"`)).join('')}</div>`);
        break;
      case 'setage':
        state.ageGroup = id;
        delete state.theme;  // оформление снова следует за возрастом
        if ((id === '45-59' || id === '60+') && !state.simpleMode) { state.simpleMode = true; notify('Включили простой режим — его можно выключить в профиле'); }
        persist(); close(); render(); break;
      case 'bonustarget':
        show('Куда направлять бонусы', `<p class="muted">Не только игровые рубли: бонусы могут работать на твои цели или помогать другим.</p><div class="menu-group">${[['game','Игровой счёт','Копить на уровни и награды'],['savings','Накопительный счёт','Небольшая сумма к сбережениям'],['charity','Благотворительный фонд','Каждая улыбка помогает']].map(([k, t, d]) => btn('setbonus', `<span><strong>${t}</strong><small>${d}</small></span>${(state.bonusTarget || 'game') === k ? icon('check') : ''}`, 'menu-row', `data-id="${k}"`)).join('')}</div><p class="small-note">В демо суммы условные.</p>`);
        break;
      case 'setbonus':
        state.bonusTarget = id; persist(); close(); render(); notify('Сохранено'); break;
      case 'expert': expertSheet(); break;
      case 'scen-small': scenario('small'); break;
      case 'scen-split': scenario('split'); break;
      case 'scen-teleport': scenario('teleport'); break;
      case 'scen-refund': scenario('refund'); break;
      case 'time-day':
        state.dayOffset = (state.dayOffset || 0) + 1; persist(); close(); render(); notify('Наступил следующий день'); break;
      case 'time-pause':
        state.dayOffset = (state.dayOffset || 0) + 4; persist(); close(); nav('smile'); notify('Прошло 4 дня без оплат улыбкой'); break;
      case 'reset':
        show('Сбросить демо-данные?', `<p>Удалим оплаты, прогресс, семью и настройки на этом устройстве. Отменить нельзя.</p>${btn('resetconfirm','Сбросить','primary block')}${btn('close','Отмена','secondary block')}`);
        break;
      case 'resetconfirm':
        state = {...fresh(), loggedIn: true, expert: true}; persist(); close(); nav('sber'); notify('Демо-данные сброшены'); break;
      case 'duo':
        duo();
        break;
      case 'startduo':
        state.duo = {
          id: randomID(),
          owner: state.device,
          start: today(),
          friend: false
        };
        persist();
        render();
        duo();
        break;
      case 'game':
        startGame();
        break;
      case 'flip':
        flip(Number(id));
        break;
    }
  });
  window.addEventListener('storage', e => {
    if (e.key !== key) return;
    state = load();
    if (modal.open) close();
    render();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && stopRegistration && modal.open) close();
    if (document.visibilityState === 'visible' && !modal.open) render();
  });
  window.addEventListener('pagehide', () => {
    if (stopRegistration && modal.open) close();
  });
  const params = new URLSearchParams(location.search);
  if (params.has('demo')) seedDemo();
  if (['bright', 'calm'].includes(params.get('theme'))) { state.theme = params.get('theme'); history.replaceState(null, '', location.pathname + location.hash); }  // ?theme — показать нужную подачу
  if (params.has('expert')) { state.expert = true; history.replaceState(null, '', location.pathname + location.hash); }  // ?expert — режим эксперта сразу, для защиты
  persist();
  render();
  // PWA: установка на экран и работа без сети. В iOS-сборке (Capacitor) не нужен.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

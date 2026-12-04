(function app() {
  'use strict';

  // На ноутбуке всё приложение (и СберБанк Онлайн, и Сбер Улыбка) открывается в рамке телефона:
  // внутри iframe ширина 390 px, поэтому работает ровно та же мобильная вёрстка, что на телефоне.
  const boot = new URLSearchParams(location.search);
  if (!boot.has('embed') && window.top === window && matchMedia('(min-width: 760px)').matches) {
    boot.set('embed', '1');
    document.documentElement.classList.add('device-host');
    document.body.innerHTML = `<main class="device-stage"><div class="device"><iframe title="Сбер Улыбка" src="${location.pathname}?${boot}${location.hash}" allow="camera; microphone; geolocation"></iframe><span class="device-island" aria-hidden="true"></span><span class="device-time" aria-hidden="true">9:41</span></div></main>`;
    return;
  }
  if (boot.has('embed') || window.top !== window) document.documentElement.classList.add('embed');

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
  // Нижнее меню повторяет СберБанк Онлайн: Сбер Улыбка — третья вкладка, а не отдельное приложение.
  const tabs = [['sber','Главный','home'],['savings','Накопления','chart'],['smile','Улыбка','smile'],['payments','Платежи','arrow'],['history','История','clock']];
  // Сбер Улыбка — мини-приложение с нижним меню из макета Figma: Главная, Задания, Улыбка, Бейджи, Ещё.
  const smilePages = new Set(['home','quests','map','smilepay','collection','profile','ranking','streak','freeze','frozen','task','txs',
    'games','gamelist','gtasks','gtask','gbadges','minis','grank','me','mira','glevel','gach','pairs','wordle','blocks','cross','tower']);  // игра «Мира» и профиль — game.js
  const introPages = new Set(['welcome','phone']);
  const routes = new Set([...tabs.map(t=>t[0]), ...smilePages, ...introPages, 'bank']);
  // Старые адреса из прошлых версий прототипа ведут на новые экраны.
  const legacy = {smile: 'home', login: 'home', setup: 'phone', quests: 'gtasks', collection: 'gbadges', room: 'games'};  // room — старая комната Миры, теперь сразу игра
  const key = 'polarx.smile.route.2';
  const DAY = 86400000;
  const features = window.smileFeatures, catalog = window.smileCatalog, rewards = window.smileRewards;
  const api = window.smileApi;  // сервер Сбер Улыбки (api.js); без сервера всё работает на устройстве
  // Сервис живёт по времени Якутска — как и сервер: день начинается у всех одинаково.
  const calendarDay = () => rewards.yktDay(Date.now());
  let state = load(),
    selected = '',
    draft = null,
    payPartner = null,
    bioDone = null,  // что сделать, когда биометрия подтверждена (камерой или тестово — с сервера)
    game = null,
    phoneDigits = '',
    currentTask = 'coffee',
    askFace = false,
    unlocked = false,  // в этой сессии вход подтверждён улыбкой (не сохраняется: после перезагрузки — снова лицо)
    cashbackDraft = [],
    lastFocus = null;
  // dayOffset — сдвиг «сегодня» для показа: приходит только с сервера (админ-панель).
  const today = () => calendarDay() + (state.dayOffset || 0);
  const reducedMotion = () => state.simpleMode || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const daySet = () => new Set(state.events.map(e => e.day));
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      api?.saveState(state);  // настройки и прогресс — копия на сервере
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
      grants: [],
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
  const screens=window.makeSmileScreens({getState:()=>state,today,goalDays,goalDone,duoDone,btn,escapeHTML,features,catalog,rewards});
  const mira=window.makeGameScreens({getState:()=>state,today,persist,nav,render,notify,show,close,screens,rewards,escapeHTML,catalog,duoDone});
  const bank=window.makeBankScreens({getState:()=>state,today,icon,btn,escapeHTML,fmt:screens.fmt,features,catalog,streak:()=>screens.streak(),levelName:screens.levelName,xp:()=>screens.xp()});
  window.smileGosList = bank.gosList;
  const bankViews={sber:bank.sber,savings:bank.savings,payments:bank.payments,history:bank.history,bank:bankPage};
  let renderedPage = null, lastLbPage = null;
  // Сбер Улыбка — мини-приложение внутри банка: свои экраны и своё нижнее меню по макетам Figma.
  const isMini = page => smilePages.has(page) || introPages.has(page);
  function currentPage(){
    // Вход в Сбер Улыбку — по макету: обложка → вход по номеру → биометрия → главная.
    let page=location.hash.slice(1);
    page=legacy[page]||page;
    if(!routes.has(page))return 'sber';  // старт всегда с главной СберБанк Онлайн; Сбер Улыбка — по кнопке
    if(smilePages.has(page)&&!state.entered)return 'welcome';
    if(smilePages.has(page)&&!unlocked){askFace=true;return 'sber';}  // зарегистрирован, но в этой сессии ещё не подтвердил вход улыбкой
    if(introPages.has(page)&&state.entered)return 'home';
    return page;
  }
  function render(){
    if(liveMap){liveMap.remove();liveMap=null}
    dropBigMap();
    const page=currentPage();
    const mini=isMini(page);
    document.documentElement.classList.toggle('simple-mode',!!state.simpleMode);
    document.documentElement.classList.toggle('fx-mode',mini);
    if(mini){
      const prev=main.querySelector('.fx-scroll'),keep=page===renderedPage&&prev?prev.scrollTop:0;
      const g=mira.has(page);
      main.innerHTML=`<article class="fx-app fx-page-${page}" data-page="${page}"><div class="fx-scroll ${page===renderedPage?'':'view-enter'}">${g?mira.view(page):screens.view(page,page==='task'?currentTask:phoneDigits)}</div>${smilePages.has(page)&&!mira.noTab(page)?mira.tabbar(page):''}</article>`;
      const box=main.querySelector('.fx-scroll');
      const mark=()=>box.classList.toggle('scrolled',box.scrollTop>4);  // под закреплённым заголовком появляется линия
      box.addEventListener('scroll',mark,{passive:true});
      if(keep)box.scrollTop=keep;
      mark();
    }else{
      const navigation=`<nav class="smile-nav" aria-label="Разделы СберБанк Онлайн">${navHTML(page)}</nav>`;
      const brand=`<a class="brand-home" href="#sber"><span class="sber-mark">${icon('check')}</span><span>СберБанк Онлайн</span></a>`;
      main.innerHTML=`<article class="phone screen-${page} bank-theme" data-page="${page}">
        <header class="app-header"><div class="app-bar">${brand}${navigation}</div></header>
        <div class="phone-scroll ${page===renderedPage?'':'view-enter'}">${bankViews[page]()}</div></article>`;
    }
    renderedPage=page;
    mira.mount(page,mini?main.querySelector('.fx-app'):null);
    if(['map','smilepay','ranking'].includes(page)&&!state.seen?.[page]){state.seen={...state.seen,[page]:true};persist();}  // «Первые шаги»
    if(page==='smilepay')mountMap();
    if(page==='map')mountBigMap();
    main.querySelectorAll('.mx-filters,.sbd-cards,.sbd-people,.sb-chips').forEach(sideScroll);
    if(page==='sber'||page==='home')maybePauseOffer();
    if(page!=='ranking'){screens.filters.city='';screens.filters.rank='me';}
    if((page==='ranking'||page==='grank')&&page!==lastLbPage)loadLeaderboard();
    lastLbPage=page;
    // Открыли раздел Сбер Улыбки (вкладка «Улыбка», ссылка), а вход ещё не подтверждён — просим улыбнуться.
    if(askFace){askFace=false;if(!modal.open)setTimeout(faceLogin,0);}
  }
  // Ввод номера на экране «Вход по номеру»: обновляем только строку номера и кнопку.
  function updatePhone(){
    const out=$('#phone-digits');
    if(!out)return render();
    out.textContent=phoneDigits?screens.phoneText(phoneDigits):'900 000-00-00';
    out.classList.toggle('demo',!phoneDigits);
    const hint=$('#phone-hint');
    if(hint)hint.textContent=!phoneDigits?'Введите номер или нажмите «Продолжить»':phoneDigits.length===10?'Номер введён':'Введите 10 цифр';
    const next=main.querySelector('[data-action=phonenext]');
    if(next)next.disabled=!!phoneDigits&&phoneDigits.length!==10;
  }
  function phoneKey(key){
    if(key==='del')phoneDigits=phoneDigits.slice(0,-1);
    else if(phoneDigits.length<10)phoneDigits+=key;
    updatePhone();
  }
  // После номера — обязательная биометрия: без неё Сбер Улыбка не открывается.
  async function phoneNext(){
    if(phoneDigits&&phoneDigits.length!==10)return;
    state.phone='+7 '+screens.phoneText(phoneDigits||'9000000000');  // пусто — демонстрационный номер из макета
    const online=await api.ready;
    // Код уже подтверждён, осталась биометрия — второй раз код не просим.
    if(online&&api.session&&api.user?.phone===state.phone.replace(/[^+\d]/g,''))return registration('enter');
    if(online)return askCode();
    state.loggedIn=true;
    persist();
    registration('enter');
  }

  /* ---------- Сервер: код из СМС, синхронизация, уведомления ---------- */
  // Шаг «Код из СМС»: сервер создаёт аккаунт при первом входе. СМС-шлюза в прототипе нет — демо-код подставляется.
  async function askCode(){
    let r;
    try{r=await api.requestCode(state.phone);}
    catch(err){
      if(err.code!=='too_soon')return notify(err.message);
      r={resendIn:err.data?.retryAfter};  // прошлый код ещё действует
    }
    show('Код из СМС',`<p class="muted">Отправили код на ${escapeHTML(state.phone)}</p>
      <form id="otp-form" class="otp-form"><label class="form-label" for="otp">Код</label>
      <input id="otp" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required value="${r.devCode||''}">
      <label class="form-label" for="otp-name">Как вас зовут (видно в рейтинге города)</label>
      <input id="otp-name" name="name" maxlength="40" autocomplete="given-name" placeholder="Например, Алина" value="${escapeHTML(state.nickname||'')}">
      <p class="small-note" id="otp-status" role="status">${r.devCode?'Код подставлен автоматически.':'Введите код из прошлого СМС или запросите новый через 30 секунд.'}</p>
      <button class="p-btn">Подтвердить</button></form>`);
  }
  async function verifyCode(code,name){
    const status=$('#otp-status');
    try{
      const r=await api.verify(state.phone,code,state.device,name);
      if(state.userId&&state.userId!==r.user.id)state={...fresh(),phone:state.phone,onboarded:true};  // другой человек на этом устройстве
      state.loggedIn=true;
      await syncAfterLogin();
      if(name){state.nickname=name;if(!r.isNew)api.setName(name).catch(()=>{});}
      else if(r.user?.name&&!state.nickname)state.nickname=r.user.name;
      persist();
      if(state.entered){close();render();}
      else registration('enter');  // дальше обязательная биометрия
      notify(r.isNew?'Аккаунт создан — данные хранятся на сервере':'С возвращением! Данные загружены с сервера');
    }catch(err){
      if(status)status.textContent=err.message+(err.data?.attemptsLeft!=null?` · осталось попыток: ${err.data.attemptsLeft}`:'');
    }
  }
  // Оплаты, начисления и настройки — только с сервера: приложение их показывает, но не создаёт.
  function applyMe(me){
    const fresh=state.userId!==me.user.id&&!state.nickname;
    if(me.state&&fresh){
      const {events,grants,entered,loggedIn,device,expert,dayOffset,lb,lbCities,lbCity,...rest}=me.state;
      Object.assign(state,rest);
    }
    Object.assign(state,{userId:me.user.id,events:me.payments,grants:me.grants,dayOffset:me.user.dayOffset,unread:me.unread,notifyPrefs:me.user.notifyPrefs,geoNotify:me.user.notifyGeo,bioMethod:me.user.biometricsMethod});
    if(me.user.name&&!state.nickname)state.nickname=me.user.name;
    persist();
  }
  async function pull(){
    if(!api.session)return false;
    try{applyMe(await api.me());return true;}catch{return false;}
  }
  async function syncAfterLogin(){
    if(await pull()&&!modal.open)render();
    startServices();
  }
  // Рейтинг Якутска с сервера: общий для всех аккаунтов.
  let lbAt=0,lbStale=false;
  async function loadLeaderboard(force){
    if(!api.online||(!force&&Date.now()-lbAt<1500))return;
    lbAt=Date.now();
    const {rank,city}=screens.filters,open=currentPage()==='ranking';
    try{
      const [lb,cities,other]=await Promise.all([api.leaderboard(),open&&rank==='cities'?api.cities():null,open&&city?api.leaderboard(city):null]);
      state.lb=lb;
      if(cities)state.lbCities=cities;
      if(other&&city===screens.filters.city)state.lbCity=other;
      if(!['ranking','home','grank','games','me'].includes(currentPage()))return;
      if(modal.open)lbStale=true;else render();  // под открытой шторкой обновим, когда её закроют
    }catch{}
  }
  /* ---------- 3D-карта (вкладка «Карта»): MapLibre, улицы с объёмными домами или спутник ---------- */
  let bigMap = null, bigCam = null, mapStyle = 'streets', mapMarkers = [], mapCounts = {}, mapLib = null;
  const STYLE = {
    streets: 'https://tiles.openfreemap.org/styles/liberty',
    satellite: {version: 8, sources: {sat: {type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19, attribution: 'Esri World Imagery'}},
      layers: [{id: 'sat', type: 'raster', source: 'sat'}]}
  };
  function loadMapLibre() {
    if (window.maplibregl) return Promise.resolve();
    if (mapLib) return mapLib;
    mapLib = new Promise((ok, fail) => {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'maplibre-gl.css'; document.head.appendChild(css);
      const s = document.createElement('script'); s.src = 'maplibre-gl.js'; s.onload = ok; s.onerror = () => { mapLib = null; fail(); }; document.head.appendChild(s);
    });
    return mapLib;
  }
  // Подписи на карте — по-русски (в стиле карты они на двух языках).
  function russianLabels() {
    for (const l of bigMap?.getStyle()?.layers || []) {
      const t = l.layout?.['text-field'];
      if (l.type === 'symbol' && t && /name/.test(JSON.stringify(t))) bigMap.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:ru'], ['get', 'name:nonlatin'], ['get', 'name']]);
    }
  }
  // Горизонтальные ленты на ноутбуке: колесо мыши и перетаскивание (пальцем на телефоне листается само).
  function sideScroll(el) {
    let from = null, moved = false;
    el.addEventListener('wheel', e => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, max = el.scrollWidth - el.clientWidth;
      if (max <= 0 || (d < 0 && el.scrollLeft <= 0) || (d > 0 && el.scrollLeft >= max - 1)) return;  // край — прокручивается страница
      e.preventDefault();
      el.scrollLeft += d;
    }, {passive: false});
    el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { from = {x: e.clientX, left: el.scrollLeft}; moved = false; } });
    el.addEventListener('pointermove', e => {
      if (!from) return;
      if (e.buttons !== 1) { from = null; return; }
      if (Math.abs(e.clientX - from.x) > 5) moved = true;
      if (moved) el.scrollLeft = from.left - (e.clientX - from.x);
    });
    for (const t of ['pointerup', 'pointerleave']) el.addEventListener(t, () => { from = null; });
    el.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);  // перетащили — это не нажатие
    el.addEventListener('dragstart', e => e.preventDefault());
  }
  // После фильтра показываем все найденные точки, а не пустое место карты.
  function showFiltered() {
    const pts = screens.mapFiltered(screens.filters.map);
    if (!bigMap || !pts.length) return;
    const b = new window.maplibregl.LngLatBounds();
    for (const p of pts) b.extend([p.lon, p.lat]);
    bigMap.fitBounds(b, {padding: {top: 190, bottom: 230, left: 50, right: 90}, maxZoom: 15.5, pitch: 45, bearing: bigMap.getBearing(), duration: reducedMotion() ? 0 : 900});
  }
  function dropBigMap() {
    if (!bigMap) return;
    bigCam = {center: bigMap.getCenter().toArray(), zoom: bigMap.getZoom(), pitch: bigMap.getPitch(), bearing: bigMap.getBearing()};
    bigMap.remove(); bigMap = null; mapMarkers = []; mapHL = new Set();
  }
  function addMapMarkers() {
    if (!bigMap) return;
    for (const m of mapMarkers) m.remove();
    mapMarkers = screens.mapFiltered(screens.filters.map).map(p => {
      const el = document.createElement('button');
      el.className = 'mk mk-' + p.kind + (p.smile ? ' smile' : '') + (mapHL.has(p.id) ? ' mk-hl' : '');
      el.type = 'button';
      el.setAttribute('aria-label', p.name);
      el.innerHTML = screens.mapMarker(p, mapCounts[p.id] || 0);
      el.addEventListener('click', e => { e.stopPropagation(); show(null, screens.mapPointSheet(p.id, mapCounts[p.id] || 0)); });
      return new window.maplibregl.Marker({element: el, anchor: 'bottom'}).setLngLat([p.lon, p.lat]).addTo(bigMap);
    });
  }
  // Показать на карте места задания: одно — подлететь и открыть карточку; несколько — вписать все и дать список.
  let mapFocus = null, mapHL = new Set();  // mapHL — места задания: подпрыгивают и пульсируют, пока не сменили фильтр
  function openOnMap(ids, opts = {}) {
    mapFocus = {ids, ...opts};
    if (bigMap && renderedPage === 'map') { close(); addMapMarkers(); applyMapFocus(); } else nav('map');
  }
  function applyMapFocus() {
    const f = mapFocus; if (!f || !bigMap) return;
    mapFocus = null;
    const pts = screens.mapFiltered('all').filter(p => f.ids.includes(p.id)), slow = reducedMotion() ? 0 : 1300;
    if (!pts.length) return;
    mapHL = new Set(pts.map(p => p.id)); addMapMarkers();
    const one = pts.length === 1 ? pts[0] : null;
    const camera = () => {
      if (!bigMap) return;
      if (one) bigMap.flyTo({center: [one.lon, one.lat], zoom: 16, pitch: 60, offset: [0, -150], duration: slow});
      else { const b = new window.maplibregl.LngLatBounds(); pts.forEach(p => b.extend([p.lon, p.lat])); bigMap.fitBounds(b, {padding: {top: 200, bottom: 430, left: 70, right: 70}, pitch: 50, maxZoom: 15.5, duration: slow}); }
    };
    if (bigMap.isStyleLoaded()) camera(); else bigMap.once('load', camera);
    setTimeout(() => { if (renderedPage !== 'map') return; one ? show(null, screens.mapPointSheet(one.id, mapCounts[one.id] || 0)) : show(f.title, screens.taskPlacesSheet(f.task)); }, slow);
  }
  async function mountBigMap() {
    const el = document.getElementById('big-map');
    if (!el) return;
    try { await loadMapLibre(); } catch { el.innerHTML = '<p class="mx-off">Карта не загрузилась — нужен интернет</p>'; return; }
    if (!el.isConnected || bigMap) return;
    const first = !bigCam;
    bigMap = new window.maplibregl.Map({container: el, style: STYLE[mapStyle], attributionControl: {compact: true}, maxPitch: 75,
      ...(bigCam || {center: [129.7300, 62.0298], zoom: 14.5, pitch: 60, bearing: -20})});
    // Подпись источников карты — свёрнутой кнопкой (i): убрать совсем нельзя по лицензии OpenStreetMap.
    bigMap.on('style.load', russianLabels);
    bigMap.once('load', () => el.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'));
    addMapMarkers();
    el.closest('.p-mapx')?.classList.toggle('sat', mapStyle === 'satellite');
    if (first && !reducedMotion() && !mapFocus) bigMap.once('load', () => bigMap && bigMap.easeTo({bearing: -36, zoom: 14.8, duration: 2600}));
    applyMapFocus();
    // Погода в Якутске (Open-Meteo, без ключа) и сколько раз сегодня платили улыбкой в каждой точке (с сервера).
    if (state.weatherAt !== today()) fetch('https://api.open-meteo.com/v1/forecast?latitude=62.03&longitude=129.73&current=temperature_2m')
      .then(r => r.json()).then(d => { state.weatherC = Math.round(d.current.temperature_2m); state.weatherAt = today(); persist(); const t = $('#map-temp'); if (t) t.textContent = `${state.weatherC} °C`; }).catch(() => {});
    if (api.online) api.mapStats().then(r => { mapCounts = r.terminals || {}; addMapMarkers(); }).catch(() => {});
  }
  function startServices(){
    if(!document.hidden)api.openStream({notification:onNote,update:onUpdate,leaderboard:()=>loadLeaderboard(true)});
    loadLeaderboard(true);
    if(state.geoNotify)api.startGeo();
    api.refreshPush();  // подписка браузера могла смениться — обновляем молча, если push уже разрешён
    localReminder();
  }
  const buzz=ms=>{if(navigator.userActivation?.hasBeenActive!==false)try{navigator.vibrate?.(ms);}catch{}};
  // Напоминание о серии средствами телефона (iOS-сборка) — работает и без push с сервера.
  function localReminder(){
    if(!state.userId)return;
    const marks=rewards.markedDays(state,today());
    api.localReminder({streak:screens.streak(),paid:marks.has(today()),on:(state.notifyPrefs||{}).streak!==false});
  }
  // Что изменилось на сервере: оплата на терминале, начисление, задание, возврат, тестовая биометрия, сдвиг дня.
  async function onUpdate(u){
    if(u.kind==='biometrics'){if(bioDone)bioDone({test:true});return;}
    if(u.kind==='reset')state={...fresh(),device:state.device,phone:state.phone,nickname:state.nickname,userId:state.userId,loggedIn:true,entered:state.entered,onboarded:true,simpleMode:state.simpleMode};
    await pull();
    localReminder();
    const camera=modal.classList.contains('registration-sheet')&&modal.open;
    if(!modal.open||u.kind==='payment')render();
    if(u.kind==='payment'&&!camera&&unlocked){buzz(30);show(null,screens.success(u),'fx-success');}
    else if(u.kind==='payment')inApp({kind:'payment',title:`Оплата улыбкой · ${screens.fmt(u.payment.amount)} ₽`,body:u.payment.partner,url:'#txs'});
    else if(u.kind==='refund')inApp({kind:'payment',title:'Возврат покупки',body:`${u.payment.partner}: награда отменена`,url:'#txs'});
    else if(u.kind==='task'){buzz(30);inApp({kind:'grant',title:`Задание выполнено · +${u.xp} XP`,body:u.title,url:'#quests'});}
    else if(u.kind==='grant'&&u.grant){buzz(30);const g=u.grant,n=(g.amount>0?'+':'')+screens.fmt(g.amount);inApp({kind:'grant',title:{xp:`${n} XP`,cashback:`${n} ₽ кэшбэка`,freeze:`Заморозки: ${n}`}[g.kind]||'Начисление',body:g.title,url:'#home'});}
  }
  const shownNotes=new Set();
  function onNote(n){
    if(!n||shownNotes.has(n.id))return;
    shownNotes.add(n.id);
    state.unread=(state.unread||0)+1;
    const b=main.querySelector('.p-bell');
    if(b&&!modal.open)render();
    inApp(n);
  }
  // Сообщение внутри приложения. Это не push: системные уведомления показывает сам телефон или браузер.
  let laterNote=null;
  function inApp(n){
    if(modal.open&&modal.classList.contains('fx-success')){laterNote=n;return;}  // не закрываем результат оплаты — покажем после него
    document.querySelector('.in-app')?.remove();
    const [ico,tone]=screens.noteIcon(n.kind),el=document.createElement('button');
    el.className='in-app';
    el.type='button';
    el.innerHTML=`<i class="p-ava ${tone}">${screens.ic(ico)}</i><span><strong>${escapeHTML(n.title)}</strong><small>${escapeHTML(n.body)}</small></span>`;
    el.addEventListener('click',()=>{el.remove();if(/^#[a-z]+$/.test(n.url||'')){if(modal.open)close();location.hash=n.url;}});
    (modal.open?modal:document.body).appendChild(el);  // поверх открытой шторки тоже видно
    setTimeout(()=>el.remove(),6000);
  }
  async function inbox(){
    await api.ready;
    if(!api.online||!api.session)return show('Уведомления',screens.inboxSheet([]));
    try{
      const {notifications}=await api.notifications();
      show('Уведомления',screens.inboxSheet(notifications));
      if(state.unread){state.unread=0;persist();render();api.readNotifications().catch(()=>{});}
    }catch(err){notify(err.message);}
  }
  const notifySettings=()=>show('Уведомления',screens.notifySheet());
  async function pushOn(){
    await api.ready;
    if(!api.session)return accountSheet();
    const r=await api.enablePush();
    notify({subscribed:'Push включены',denied:'Уведомления запрещены в настройках',unsupported:'Push здесь не поддерживаются',local:'Включены напоминания на этом устройстве'}[r]||'Не получилось включить push');
    notifySettings();
  }
  async function notifyToggle(id){
    await api.ready;
    if(!api.online||!api.session)return api.online?accountSheet():notify('Нет связи с сервером');
    if(id==='geo')return toggleGeo();
    const prefs={...(state.notifyPrefs||{})};
    prefs[id]=prefs[id]===false;
    try{await api.setPrefs(prefs);state.notifyPrefs=prefs;persist();notifySettings();}catch(err){notify(err.message);}
  }
  async function toggleGeo(){
    await api.ready;
    if(!api.online)return notify('Нет связи с сервером');
    if(!api.session)return accountSheet();
    const on=!state.geoNotify;
    try{await api.setGeoConsent(on);}catch(err){return notify(err.message);}
    state.geoNotify=on;
    persist();
    if(on){
      api.startGeo();
      notify('Подскажем, когда рядом можно заплатить улыбкой');
    }else{api.stopGeo();notify('Подсказки «рядом» выключены');}
    notifySettings();
  }
  // «Аккаунт и данные»: что хранится на сервере, активные сессии с IP, удаление данных.
  async function accountSheet(){
    await api.ready;
    if(!api.online)return show('Аккаунт и данные','<p>Сервер сейчас недоступен. Данные на устройстве сохранены, обновятся при подключении.</p>'+btn('close','Понятно','p-btn'));
    if(!api.session)return show('Аккаунт и данные',`<p>Войдите по номеру — тогда аккаунт, история оплат и прогресс будут храниться на сервере и не потеряются при смене телефона.</p>${btn('serverlogin','Войти по номеру','p-btn')}`);
    let list=[],me=null;
    try{[list,me]=await Promise.all([api.sessions().then(r=>r.sessions),api.me()]);}catch(err){return notify(err.message);}
    const when=t=>t?new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(new Date(t)):'—';
    show('Аккаунт и данные',`<div class="fx-rows">
      ${screens.row({tone:'blue',icon:'call',title:escapeHTML(me.user.phone),sub:'Аккаунт на сервере с '+when(me.user.createdAt)})}
      ${screens.row({tone:'green',icon:'doc',title:'История оплат',sub:`На сервере: ${me.payments.length}`,href:'txs'})}
      ${screens.row({tone:'violet',icon:'face',title:'Биометрия',sub:me.user.biometricsAt?(me.user.biometricsMethod==='test'?'Подтверждена администратором ':'Пройдена ')+when(me.user.biometricsAt)+' · снимков лица нет':'Не пройдена'})}
      </div><h3 class="group-title">Где выполнен вход</h3><div class="fx-rows">
      ${list.map(x=>screens.row({tone:'grey',icon:'lock',title:(x.current?'Это устройство':'Другое устройство')+' · IP '+escapeHTML(x.ip||'—'),sub:'Активность: '+when(x.lastSeenAt)})).join('')}
      </div>${btn('switchaccount','Выйти и войти в другой аккаунт','p-btn p-btn-light')}${btn('deleteacc','Удалить мои данные с сервера','textbtn danger')}`);
  }
  // Простой режим: озвучить главное на экране.
  function speakStatus(){
    if(!('speechSynthesis' in window))return notify('Озвучка недоступна в этом браузере');
    const text=[...main.querySelectorAll('.p-simple h1,.s-status,.s-cash,.s-last')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).join('. ');
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang='ru-RU';u.rate=.9;
    speechSynthesis.speak(u);
  }
  function bankPage(){
    return `<section><h1 class="screen-title">Способы оплаты</h1><div class="bank-wallet"><small>СберБанк Онлайн</small><h2>Кошелёк</h2><div><a href="#smile">${icon('scan')}Оплата улыбкой</a><a href="${qrInfo}" target="_blank" rel="noopener">${icon('qr')}По QR</a></div></div><div class="menu-group">${btn('opensetup',icon('camera')+' Регистрация биометрии','menu-row')}${btn('map',icon('map')+' Места на карте','menu-row')}</div></section>`;
  }
  function partnerSheet(id) {
    const p = catalog.partners.find(x => x.id === id);
    if (p) show(escapeHTML(p.name), screens.partnerSheet(p));
  }
  // Карта на вкладке «Улыбка»: где работает оплата улыбкой и какой там кэшбэк.
  function mountMap() {
    const el = document.getElementById('live-map');
    if (!window.L || !el) return;
    const p = state.places.find(x => x.id === selected);
    liveMap = L.map(el, {
      scrollWheelZoom: false,
      zoomControl: false,
      attributionControl: false  // подпись Leaflet и OSM на карте не показываем; источник указан в README
    }).setView(p ? [p.lat, p.lon] : [62.0302, 129.7310], p ? 15 : 14);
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
    for (const partner of catalog.partners.filter(x => !x.id.startsWith('msk'))) {
      const rate = screens.partnerRate(partner);
      L.circleMarker([partner.lat, partner.lon], {radius: 10, weight: 2.5, color: '#fff', fillColor: partner.smile ? '#21A038' : '#7CC48B', fillOpacity: 1})
        .addTo(liveMap).bindTooltip(`${escapeHTML(partner.name)} · ${rewards.fmtRate(rate)}%`).on('click', () => partnerSheet(partner.id));
    }
    for (const place of state.places) {
      const marker = L.circleMarker([place.lat, place.lon], {
        radius: 9,
        weight: 3,
        color: 'white',
        fillColor: '#AF96FB',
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
  /* ---------- Оплата ----------
   * Покупку на кассе сообщает терминал: приложение ждёт результат с сервера и показывает его.
   * Своими силами пользователь проводит только платежи ЖКХ — с подтверждением улыбкой. */
  async function paySheet(partner = null) {
    payPartner = partner;
    await api.ready;
    show(null, screens.payWait({status: !api.online ? 'offline' : !api.session ? 'login' : 'wait', partner}), 'fx-wait');
  }

  /* ---------- Персональный оффер после паузы ---------- */
  // Пауза 3+ дня: вместо игры — оффер по категории, где клиент чаще всего платил улыбкой.
  function maybePauseOffer() {
    const gap = features.daysSinceSmile(state.events, today());
    if (gap == null || gap < 3 || state.pauseOffer?.day === today()) return;
    const counts = {};
    for (const e of state.events) if (e.ts && !e.refunded && e.category !== 'utilities') counts[e.category] = (counts[e.category] || 0) + 1;
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
    const offer = catalog.offers.find(o => o.category === top) || catalog.offers.find(o => o.id === 'charity_round');
    state.pauseOffer = {day: today(), offerId: offer.id, message: `Вы ${gap} дн. не платили улыбкой. ${catalog.categories[top] ? `В категории «${catalog.categories[top]}» для вас есть предложение.` : 'Для вас есть предложение.'}`};
    persist();
    if (!modal.open) render();
  }

  /* ---------- Семья и бюджет ---------- */
  function familySheet() {
    const fam = state.family || [];
    show('Семейная серия', `<p class="p-note">День засчитан, если улыбкой заплатил хотя бы один из близких.</p>
      <p class="big-number">${features.familyStreak(state.events, today())} дн.</p>
      ${fam.length ? `<div class="menu-group">${fam.map(m => `<div class="menu-row"><span class="menu-pic">${escapeHTML(m.name.slice(0,1))}</span><span><strong>${escapeHTML(m.name)}</strong><small>${escapeHTML(m.relation)}${m.sameCard ? ' · общая карта' : ''}</small></span>${btn('removemember','Убрать','textbtn',`data-id="${m.id}"`)}</div>`).join('')}</div>` : ''}
      <form id="family-add"><label class="form-label" for="fam-name">Имя</label><input id="fam-name" name="name" maxlength="20" required autocomplete="off" placeholder="Например, мама">
      <label class="form-label" for="fam-rel">Кто это</label><select id="fam-rel" name="relation"><option>Родитель</option><option>Супруг(а)</option><option>Ребёнок</option><option>Бабушка или дедушка</option></select>
      <label class="check-row"><input type="checkbox" name="sameCard"> Платит моей картой</label><button class="secondary block">Добавить в семью</button></form>
      <p class="small-note">Одной картой — одна оплата в день.</p>`);
  }
  function budgetSheet() {
    const b = features.budget(state.events, today());
    const max = Math.max(1, ...b.byCategory.map(([, v]) => v));
    const delta = b.prevTotal ? Math.round((b.total - b.prevTotal) * 100 / b.prevTotal) : null;
    show('Умный бюджет', `<div class="budget-top"><div><b>${Math.round(b.secondsSaved / 60)} мин</b><small>сэкономлено у касс</small></div><div><b>${b.phoneFree}</b><small>раз без телефона и карты</small></div></div>
      ${b.byCategory.length ? `<div class="budget-bars">${b.byCategory.map(([c, v]) => `<div><span>${catalog.categories[c] || c}</span><i style="width:${Math.round(v * 100 / max)}%"></i><b>${screens.fmt(v)} ₽</b></div>`).join('')}</div>` : '<p class="muted">За последние 7 дней оплат улыбкой не было.</p>'}
      ${delta !== null ? `<p>По сравнению с прошлой неделей траты улыбкой ${delta >= 0 ? 'выросли' : 'снизились'} на ${Math.abs(delta)}%.</p>` : ''}
      <p class="small-note">Время считаем как ~18 секунд на оплату: не нужно доставать телефон или карту.</p>${btn('close', 'Понятно', 'primary block')}`);
  }

  /* ---------- Вход по улыбке, платежи ЖКХ ---------- */
  function finishLogin(how) {
    unlocked = true;
    if (how === 'smile') api.biometrics('smile-login');
    Object.assign(state, {loggedIn: true, entered: true, facePractice: true});
    persist();
    close();
    nav('home');
    notify(how === 'test' ? 'Вход подтверждён' : 'Вход выполнен улыбкой');
  }
  function gosSheet(id) {
    const item = bank.gosList.find(g => g[0] === id);
    if (!item) return;
    show(item[1], `<p class="p-lead">${item[2]}</p><p class="p-result-sum">${screens.fmt(item[3])} ₽</p><p class="p-note">Подтвердите улыбкой вместо кода из СМС.</p>${btn('gosconfirm', 'Подтвердить улыбкой', 'p-btn', `data-id="${id}"`)}`);
  }
  // Подтверждение — настоящая проверка камерой (лицо в кадре → улыбка), затем платёж уходит на сервер.
  async function gosConfirm(id) {
    const item = bank.gosList.find(g => g[0] === id);
    await api.ready;
    if (!item) return;
    if (!api.online) return notify('Нет связи с сервером — платёж не отправлен');
    if (!api.session) return accountSheet();
    const paymentId = 'g' + randomID();  // один id на все повторы: дубля платежа не будет
    smileCheck('Подтверждение платежа', async () => {
      try {
        const r = await api.payGos(paymentId, id, item[3]);
        await pull();
        render();
        show(null, screens.success(r), 'fx-success');
      } catch (err) { close(); notify(err.message); }
    }, {start: 'Подтвердим платёж по улыбке. Кадры остаются на устройстве.', done: 'Отправляем платёж.'});
  }
  function txDetail(id) {
    const e = state.events.find(x => x.id === id);
    if (e) show(escapeHTML(e.partner), screens.txSheet(e));
  }
  // «Пригласить друга» — одно окно в игре и в профиле (QR-код, ссылка, условия) — game.js.
  function duo() { mira.invite(); }
  // Код из ссылки-приглашения: PX1 — приглашение друга, PX2 — ответ друга после его оплаты.
  // Код игрока — 12 hex-символов; у демо-аккаунтов id устройства другой — тогда свой ключ (как в game.js).
  const myKey = () => /^[a-f0-9]{12}$/.test(state.device || '') ? state.device : (state.duoKey || (state.duoKey = randomID()));
  function applyDuoCode(code) {
    const parts = String(code || '').trim().split('-'), [version, owner, id, peer] = parts, me = myKey();
    const valid = s => /^[a-f0-9]{12}$/.test(s || '');
    const d = state.duo, mineOpen = d && (d.owner === me || d.owner === state.device) && !d.friend;  // своё приглашение ещё никто не принял
    if (parts.length === 3 && version === 'PX1' && d && d.owner === owner && d.id === id) return 'same';
    if (parts.length === 3 && version === 'PX1' && valid(owner) && valid(id) && owner !== me && (!d || mineOpen)) {
      state.duo = {id, owner, start: today(), friend: true};
      return 'join';
    }
    if (parts.length === 4 && version === 'PX2' && owner === me && d?.owner === me && id === d.id && valid(peer) && peer !== owner) {
      d.friend = true;
      return 'reply';
    }
    return '';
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
    if (form.id === 'otp-form') {
      e.preventDefault();
      verifyCode(String(new FormData(form).get('code') || '').trim(), String(new FormData(form).get('name') || '').trim());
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
      state.nickname=value;
      if(form.elements.email)state.email=form.elements.email.value.trim();
      persist();close();render();notify('Профиль сохранён');return;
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
    if (applyDuoCode($('#pair-code').value)) { persist(); render(); duo(); return; }
    $('#code-status').textContent = 'Проверь код: он должен быть от друга и относиться к этой цели.';
  });
  const modal = $('#sheet'),
    main = $('#main');
  let stopRegistration = null;
  function leaveRegistration() {
    if (stopRegistration) stopRegistration();
    stopRegistration = null;
    bioDone = null;
    modal.classList.remove('registration-sheet');
  }
  // Проверка улыбки камерой: вход или подтверждение платежа. Обхода на устройстве нет;
  // тестовое подтверждение возможно только с сервера (админ-панель) и отмечается отдельно.
  function smileCheck(title, onSuccess, texts = {}, onRegister) {
    show(title, '<div id="face-login"></div>');
    modal.classList.add('registration-sheet');
    sheetTrail = []; markBack();
    bioDone = () => { const done = onSuccess; bioDone = null; done({test: true}); };
    stopRegistration = window.mountFaceLogin($('#face-login'), {texts, onSuccess: () => { bioDone = null; onSuccess({test: false}); }, onRegister});
  }
  function faceLogin() {
    smileCheck('Вход по улыбке', ({test}) => finishLogin(test ? 'test' : 'smile'), {}, () => registration('enter'));
  }
  // Биометрия обязательна при первом входе в Сбер Улыбку: без неё главная не открывается.
  function registration(mode = 'setup') {
    show(mode === 'enter' ? 'Проверка биометрии' : 'Регистрация биометрии', '<div id="registration-preview"></div>');
    modal.classList.add('registration-sheet');
    sheetTrail = []; markBack();
    const done = ({test = false} = {}) => {
      bioDone = null;
      state.facePractice = true;
      state.bioMethod = test ? 'test' : '4-pose';
      if (!test) api.biometrics('4-pose');  // на сервер — только отметка «пройдена», без снимков
      if (mode === 'enter') {
        state.entered = true;
        unlocked = true;
        history.replaceState(null, '', location.pathname + location.search + '#home');  // без hashchange: шторка успеха остаётся
      }
      persist();
      render();
      if (test) { close(); notify('Вход подтверждён'); }
      else if (mode === 'enter') notify('Биометрия подтверждена');
    };
    bioDone = done;
    stopRegistration = window.mountRegistration($('#registration-preview'), official, () => done());
  }
  // title === null — заголовок внутри тела (экран «Успех оплаты»); cls — вид шторки.
  // Шторка, открытая из другой шторки, помнит дорогу: стрелка возвращает на предыдущую, а не закрывает всё.
  let sheetNow = null, sheetTrail = [];
  const sheetKey = (title, body) => title ?? (/id="sheet-title"[^>]*>([^<]*)/.exec(body)?.[1] || '');
  function show(title, body, cls = '') {
    const key = sheetKey(title, body), nested = modal.open && sheetNow && cls !== 'fx-success' && !['registration-sheet', 'fx-success'].some(c => modal.classList.contains(c));
    if (!nested) sheetTrail = [];
    else if (key !== sheetNow.key) {
      const seen = sheetTrail.findIndex(x => x.key === key);
      if (seen >= 0) sheetTrail.length = seen;  // уже были здесь — не накручиваем круг
      else sheetTrail.push({...sheetNow, top: $('#sheet-body').scrollTop});
    }
    drawSheet(title, body, cls);
  }
  function markBack() {
    $('.sheet-back').hidden = !sheetTrail.length;
    modal.classList.toggle('has-back', !!sheetTrail.length);
  }
  function sheetBack() {
    const p = sheetTrail.pop();
    if (!p) return close();
    drawSheet(p.title, p.body, p.cls);
    $('#sheet-body').scrollTop = p.top;
  }
  function drawSheet(title, body, cls) {
    sheetNow = {key: sheetKey(title, body), title, body, cls};
    markBack();
    leaveRegistration();
    if (!modal.open) lastFocus = document.activeElement;
    modal.classList.toggle('fx-success', cls === 'fx-success');
    modal.classList.toggle('fx-wait', cls === 'fx-wait');
    $('#sheet-body').innerHTML = `${title === null ? '' : `<h2 id="sheet-title">${title}</h2>`}${body}`;
    $('#sheet-body').scrollTop = 0;
    if (!modal.open) modal.showModal();
  }
  function close() {
    sheetNow = null; sheetTrail = []; markBack();
    leaveRegistration();
    modal.close();
  }
  modal.addEventListener('close', () => {
    if (modal.open) return;
    sheetNow = null; sheetTrail = []; markBack();
    leaveRegistration();
    modal.classList.remove('fx-success', 'fx-wait');
    payPartner = null;
    if (lbStale) { lbStale = false; render(); }
    if (laterNote) { const n = laterNote; laterNote = null; setTimeout(() => inApp(n), 300); }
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
  function navHTML(page) {
    const active = page === 'bank' ? 'sber' : page;
    return tabs.map(([id, label, symbol]) => `<a href="#${id}" ${active === id ? 'class="active" aria-current="page"' : ''}>${icon(symbol)}${label}</a>`).join('');
  }
  function goalSheet() {
    show('Цель на неделю', `${state.goal ? `<p class="small-note">Текущая цель · ${contexts[state.goal.kind].name} · ${goalDays()} из ${state.goal.target} дней</p>` : ''}<p class="p-note">Выберите привычную покупку — оплаты засчитаются сами.</p><div class="choices">${Object.entries(contexts).map(([k, v]) => btn('context', `<span class="tile">${icon(k)}</span><span class="grow"><strong>${v.name}</strong><small>${v.desc}</small></span>${draft.kind === k ? icon('check') : ''}`, 'choice ' + (draft.kind === k ? 'selected' : ''), `data-id="${k}" aria-pressed="${draft.kind === k}"`)).join('')}</div><span class="form-label">Сколько дней на этой неделе?</span><div class="seg">${[2, 3].map(n => btn('target', `${n} дня`, 'filter ' + (draft.target === n ? 'active' : ''), `data-id="${n}" aria-pressed="${draft.target === n}"`)).join('')}</div>${btn('savegoal', 'Сохранить цель', 'primary block')}`);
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
    show('Северные пары', `<p class="muted">${won ? (game.first ? 'Все три пары собраны. +50 XP начислено.' : 'Все три пары собраны. +50 XP даются за первую победу — они уже у вас.') : 'Открывай по две карточки и запоминай символы.'}</p><div class="gameboard">${game.deck.map((x, i) => {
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
          current.first = !state.gamesWon;
          state.gamesWon++;
          state.gameDay = today();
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
      case 'sheetback':
      case 'sheetdone': sheetBack(); break;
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
        show(null, screens.tour(0));
        break;
      case 'tournext': show(null, screens.tour(Number(id) || 0)); break;
      case 'onbnext': screens.setOnboarding(Number(id) || 0); render(); break;
      case 'onbdone': state.onboarded = true; screens.setOnboarding(0); persist(); render(); break;
      case 'maplayer':
        mapStyle = mapStyle === 'streets' ? 'satellite' : 'streets';
        if (bigMap) bigMap.setStyle(STYLE[mapStyle]);
        document.querySelector('.p-mapx')?.classList.toggle('sat', mapStyle === 'satellite');
        notify(mapStyle === 'satellite' ? 'Спутник' : 'Улицы в 3D'); break;
      case 'mapfilter':
        screens.filters.map = id; mapHL = new Set();
        document.querySelectorAll('.mx-filters button').forEach(b => {
          const on = b.dataset.id === id;
          b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
          if (on) { const box = b.parentElement; box.scrollTo({left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: reducedMotion() ? 'auto' : 'smooth'}); }
        });
        addMapMarkers(); showFiltered(); break;
      case 'maplist': show('Где платить улыбкой', screens.mapListSheet(screens.filters.map)); break;
      case 'mappoint': {
        const p = screens.mapFiltered('all').find(x => x.id === id);
        close();
        if (p && bigMap) bigMap.flyTo({center: [p.lon, p.lat], zoom: 16, pitch: 60, offset: [0, -150], duration: reducedMotion() ? 0 : 1400});  // точка над карточкой
        setTimeout(() => show(null, screens.mapPointSheet(id, mapCounts[id] || 0)), reducedMotion() ? 0 : 1300); break;
      }
      case 'maplocate':
        if (!bigMap) break;
        if (navigator.geolocation) navigator.geolocation.getCurrentPosition(
          pos => bigMap && bigMap.flyTo({center: [pos.coords.longitude, pos.coords.latitude], zoom: 15.5, pitch: 60}),
          () => { bigMap && bigMap.flyTo({center: [129.7310, 62.0275], zoom: 14.6, pitch: 58}); notify('Показываем центр Якутска'); }, {timeout: 6000});
        break;
      case 'paystore': paySheet(id); break;
      case 'payretry': api.check().then(() => paySheet(payPartner)); break;
      case 'benefit': show(null, screens.benefitSheet()); break;
      case 'starter': show('Первые шаги', screens.starterList()); break;
      case 'gosall': show('Госуслуги и ЖКХ', screens.gosList()); break;
      case 'privall': show('Привилегии', screens.privList()); break;
      case 'starterhide': state.starterHidden = true; persist(); close(); render(); break;
      case 'registration':
        registration();
        break;
      case 'addplace':
        newPlace();
        break;
      case 'pick':
        placeDetail(id);
        break;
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
        // «Биометрия уже есть» не пропускает проверку: вход по улыбке через камеру.
        faceLogin();
        break;
      case 'finishsetup':
        if (!state.facePractice) { registration(); break; }
        state.entered=true;persist();nav('smile');break;
      case 'openbank': nav('bank');break;
      case 'opensetup': nav('setup');break;
      /* ---------- Экраны из макета Figma ---------- */
      case 'skip': nav('sber'); break;
      case 'hidebanner': state.smileBannerHidden=true; persist(); render(); break;
      case 'ranktab': screens.filters.rank=id; screens.filters.city=''; render(); loadLeaderboard(true); break;
      case 'rankcity': screens.filters.city=id||''; state.lbCity=null; render(); main.querySelector('.fx-scroll').scrollTop=0; loadLeaderboard(true); break;
      case 'back': if(history.length>1)history.back();else nav('home'); break;
      case 'questmode': screens.filters.quest=id; render(); break;
      case 'paytask':{  // «Приступить к заданию»: карта с местами, где его выполнить, и их список
        const where=screens.taskWhere(id);
        if(!where.length){paySheet(null);break;}
        screens.filters.map=screens.MAP_FILTERS.some(([f])=>f===id)?id:'smile';
        openOnMap(where.map(p=>p.id),{task:id,title:'Где выполнить'});break;
      }
      case 'taskplace':{  // место из «Где выполнить» — сразу на карте с кнопкой «Оплатить здесь»
        const p=catalog.partners.find(x=>x.id===id);
        if(!p)break;
        screens.filters.map=screens.MAP_FILTERS.some(([f])=>f===p.category)?p.category:'smile';
        openOnMap([id]);break;
      }
      case 'freezerestore':
        if(screens.freezesLeft()){state.frozenDays=[...(state.frozenDays||[]),today()-1];persist();render();notify('Серия восстановлена');}
        break;
      case 'misshide': state.lostSeen=today();persist();render();break;
      case 'freezeuse':{
        const t=today();
        if(!screens.freezesLeft()){notify('Заморозки закончились');break}
        state.frozenDays=[...(state.frozenDays||[]),t+1];persist();nav('frozen');break;
      }
      case 'badgeinfo':
        show(null,screens.badgeSheet(id));break;
      case 'lang':
        show('Язык', `<div class="menu-group">${[['Русский','Выбран'],['English','Скоро'],['Саха тыла','Скоро']].map(([l,s],i)=>`<div class="menu-row"><span><strong>${l}</strong><small>${s}</small></span>${i?'':icon('check')}</div>`).join('')}</div>${btn('close','Готово','primary block')}`);break;
      case 'phonekey': phoneKey(id); break;
      case 'phonedel': phoneKey('del'); break;
      case 'phonenext': phoneNext(); break;
      case 'dailybonus':
        if((state.bonusDays||[]).includes(today())){notify('Бонус дня уже получен — заходите завтра');break}
        state.bonusDays=[...(state.bonusDays||[]),today()];persist();render();buzz(20);notify('+10 XP');break;
      case 'cashback':
        cashbackDraft=[...screens.cashbackChosen()];show('Кэшбэк месяца',screens.cashbackSheet(cashbackDraft));break;
      case 'cbtoggle':
        if(cashbackDraft.includes(id))cashbackDraft=cashbackDraft.filter(c=>c!==id);
        else if(cashbackDraft.length<4)cashbackDraft=[...cashbackDraft,id];
        else{notify('Можно выбрать только 4 категории');break}
        show('Кэшбэк месяца',screens.cashbackSheet(cashbackDraft));break;
      case 'cbsave':
        if(cashbackDraft.length!==4)break;
        state.cashback={month:new Date(today()*DAY).toISOString().slice(0,7),cats:cashbackDraft};persist();close();render();notify('Категории кэшбэка сохранены');break;
      case 'privilege':{const p=screens.privilege(id,modal.open&&sheetNow?.key==='Привилегии');if(p)show(p.title,p.html);break}
      case 'partner': partnerSheet(id); break;
      case 'level':
        show('Мой уровень',screens.levelSheet());break;
      case 'settings':
        show('Настройки',screens.settingsSheet());break;
      case 'notifysettings': notifySettings(); break;
      case 'notifytoggle': notifyToggle(id); break;
      case 'pushon': pushOn(); break;
      case 'pushoff': api.disablePush().then(()=>{notify('Push выключены');notifySettings();}); break;
      case 'logout':
        state.entered=false;unlocked=false;persist();close();nav('sber');notify('Вы вышли из Сбер Улыбки. Войти снова — по улыбке');break;
      case 'task':
        currentTask=id; nav('task'); break;
      case 'pauseoffer':{
        const o=catalog.offers.find(x=>x.id===state.pauseOffer?.offerId);
        if(o)show('Давно не виделись',`<p>${escapeHTML(state.pauseOffer.message)}</p><p><b>${escapeHTML(o.title)}.</b> ${escapeHTML(o.terms)}</p>${btn('pay','Оплатить улыбкой','p-btn')}`);break;
      }
      case 'privacy':
        show('Данные и камера','<p>При открытии камеры браузер запрашивает разрешение. Подсказки работают на устройстве. Видео, звук с микрофона и координаты лица не сохраняются. При выходе камера выключается.</p><p>На сервере Сбер Улыбки хранятся аккаунт (номер телефона), сессии входа с IP, история оплат с решением антифрода и прогресс. От биометрии — только отметка «пройдена». Геопозиция — только последняя и только с согласия. Удалить всё можно в «Аккаунт и данные».</p><p class="small-note">Прототип команды POLAR X: деньги не списываются. Биометрия и карта подключаются в Сбере.</p>'+btn('close','Понятно','primary block'));break;
      case 'editname':
        show('Профиль',`<form id="profile-name"><label class="form-label" for="nickname">Как к вам обращаться?</label><input id="nickname" name="nickname" maxlength="22" value="${screens.name()}" required autocomplete="off"><label class="form-label" for="email">Эл. почта</label><input id="email" name="email" type="email" maxlength="60" value="${escapeHTML(state.email||'')}" autocomplete="off" placeholder="Необязательно"><p class="small-note">Телефон ${escapeHTML(state.phone||'')} привязан к Сбер ID и меняется в банке.</p><button class="primary block">Сохранить</button></form>`);break;
      case 'choosecard':
        show('Выбери карту','<p>Какой картой ты обычно пользуешься? Здесь сохраняется только твой выбор. Подключение карты доступно в Сбере.</p>'+['Карта Сбера','Карта другого банка'].map(v=>btn('cardchoice',v,'secondary block',`data-id="${v}"`)).join(''));break;
      case 'cardchoice':
        state.preferredCard=id;persist();close();render();break;
      case 'updates': inbox(); break;
      case 'gameinfo':
        if(daySet().size>=3)startGame();
        else show('Северные пары','<p class="p-lead">Откроется после оплат улыбкой в три разных дня.</p>'+btn('pay','Оплатить улыбкой','p-btn'));break;
      case 'loginsmile':
        faceLogin();
        break;
      case 'gobank': close(); nav('sber'); break;  // как закрыть мини-приложение: вход в этой сессии сохраняется
      // Кнопка Сбер Улыбки в банке: новичок — вход через Сбер ID и биометрию; уже зарегистрирован — подтверждение улыбкой.
      case 'gosmile':
        if(!state.entered)nav('welcome');
        else if(!unlocked)faceLogin();
        else nav('home');
        break;
      case 'qrinfo':
        show('Оплата по QR', `<p>QR-код требует достать телефон, открыть приложение и навести камеру. Улыбкой — просто посмотреть в терминал.</p><a class="secondary block" href="${qrInfo}" target="_blank" rel="noopener">Как платить по QR</a>${btn('gosmile', 'Попробовать улыбкой', 'primary block')}`);
        break;
      case 'gospay': gosSheet(id); break;
      case 'gosconfirm': gosConfirm(id); break;
      case 'txdetail': txDetail(id); break;
      case 'family': familySheet(); break;
      case 'removemember':
        state.family = (state.family || []).filter(m => m.id !== id);
        persist(); render(); familySheet(); break;
      case 'budget': budgetSheet(); break;
      case 'togglesimple':
        state.simpleMode = !state.simpleMode; persist(); render(); notify(state.simpleMode ? 'Простой режим включён' : 'Простой режим выключен'); break;
      case 'agegroup':
        show('Возраст', `<p class="muted">В продукте возраст приходит из профиля банка. С 45 лет включим простой режим.</p><div class="tabs-strip">${[['18-29','до 30'],['30-44','30–44'],['45-59','45–59'],['60+','60 и старше']].map(([a, label]) => btn('setage', label, 'chip-btn' + (state.ageGroup === a ? ' chosen' : ''), `data-id="${a}"`)).join('')}</div>`);
        break;
      case 'setage':
        state.ageGroup = id;
        if ((id === '45-59' || id === '60+') && !state.simpleMode) { state.simpleMode = true; notify('Включили простой режим — его можно выключить в профиле'); }
        persist(); close(); render(); break;
      case 'bonustarget':
        show('Куда направлять бонусы', `<p class="muted">Не только игровые рубли: бонусы могут работать на твои цели или помогать другим.</p><div class="menu-group">${[['game','Игровой счёт','Копить на уровни и награды'],['savings','Накопительный счёт','Небольшая сумма к сбережениям'],['charity','Благотворительный фонд','Каждая улыбка помогает']].map(([k, t, d]) => btn('setbonus', `<span><strong>${t}</strong><small>${d}</small></span>${(state.bonusTarget || 'game') === k ? icon('check') : ''}`, 'menu-row', `data-id="${k}"`)).join('')}</div>`);
        break;
      case 'setbonus':
        state.bonusTarget = id; persist(); close(); render(); notify('Сохранено'); break;
      case 'geonotify': toggleGeo(); break;
      case 'account': accountSheet(); break;
      case 'serverlogin': askCode(); break;
      case 'deleteacc': show('Удалить данные с сервера?', `<p>Удалим аккаунт, историю оплат, прогресс и подписки на уведомления. Отменить нельзя.</p>${btn('deleteaccok','Удалить','p-btn')}${btn('close','Отмена','p-btn p-btn-light')}`); break;
      case 'deleteaccok': api.deleteAccount().then(() => { state = fresh(); unlocked = false; persist(); close(); nav('sber'); notify('Данные удалены с сервера'); }).catch(err => notify(err.message)); break;
      case 'speak': speakStatus(); break;
      case 'switchaccount': api.logout().then(()=>{state={...fresh(),onboarded:true};unlocked=false;phoneDigits='';persist();close();nav('welcome');notify('Вы вышли из аккаунта. Войдите другим номером');}); break;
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
  // Ввод номера с физической клавиатуры на экране «Вход по номеру».
  document.addEventListener('keydown', e => {
    if (modal.open || currentPage() !== 'phone') return;
    if (/^\d$/.test(e.key)) { phoneKey(e.key); e.preventDefault(); }
    else if (e.key === 'Backspace') { phoneKey('del'); e.preventDefault(); }
    else if (e.key === 'Enter' && phoneDigits.length === 10) { e.preventDefault(); phoneNext(); }
  });
  window.addEventListener('storage', e => {
    if (e.key !== key) return;
    state = load();
    if (modal.open) close();
    render();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && stopRegistration && modal.open) close();
    if (document.hidden) api.closeStream();
    else {
      if (api.session && api.online) pull().then(ok => { if (ok && !modal.open) render(); startServices(); });
      else if (!modal.open) render();
    }
  });
  window.addEventListener('pagehide', () => {
    if (stopRegistration && modal.open) close();
  });
  // Открыли по ссылке-приглашению из QR-кода: задание «Вместе теплее» становится общим с другом.
  if (boot.has('duo')) {
    const r = applyDuoCode(boot.get('duo'));
    boot.delete('duo');
    history.replaceState(null, '', location.pathname + (String(boot) ? '?' + boot : '') + location.hash);
    if (r) setTimeout(() => { duo(); notify(r === 'reply' ? 'Друг заплатил улыбкой — задание засчитано' : 'Приглашение принято'); }, 400);
    else setTimeout(() => notify('Это приглашение уже не подходит'), 400);
  }
  persist();
  render();
  // Есть сервер и сессия — подтягиваем данные и включаем уведомления.
  api.ready.then(online => { if (online && api.session) syncAfterLogin(); });
  api.onOpen(url => { if (/^#[a-z]+$/.test(url || '')) location.hash = url; });  // нажали на системное уведомление
  // PWA: установка на экран и работа без сети. В iOS-сборке (Capacitor) не нужен.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

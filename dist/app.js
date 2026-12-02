(function app() {
  'use strict';

  // На ноутбуке всё приложение (и СберБанк Онлайн, и Сбер Улыбка) открывается в рамке телефона:
  // внутри iframe ширина 390 px, поэтому работает ровно та же мобильная вёрстка, что на телефоне.
  const boot = new URLSearchParams(location.search);
  if (!boot.has('embed') && window.top === window && matchMedia('(min-width: 760px)').matches) {
    boot.set('embed', '1');
    document.documentElement.classList.add('device-host');
    document.body.innerHTML = `<main class="device-stage"><div class="device"><iframe title="Сбер Улыбка — прототип" src="${location.pathname}?${boot}${location.hash}" allow="camera; microphone; geolocation"></iframe><span class="device-island" aria-hidden="true"></span><span class="device-time" aria-hidden="true">9:41</span></div></main>`;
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
  // Нижнее меню повторяет СберБанк Онлайн: Smile Pay — третья вкладка, а не отдельное приложение.
  const tabs = [['sber','Главный','home'],['savings','Накопления','chart'],['smile','Улыбка','smile'],['payments','Платежи','arrow'],['history','История','clock']];
  // Сбер Улыбка — мини-приложение с нижним меню из макета Figma: Главная, Задания, Улыбка, Бейджи, Ещё.
  const smilePages = new Set(['home','quests','map','smilepay','collection','profile','ranking','streak','freeze','frozen','task','txs']);
  const introPages = new Set(['welcome','phone']);
  const routes = new Set([...tabs.map(t=>t[0]), ...smilePages, ...introPages, 'bank']);
  // Старые адреса из прошлых версий прототипа ведут на новые экраны.
  const legacy = {smile: 'home', login: 'home', setup: 'phone'};
  const key = 'polarx.smile.route.2';
  const DAY = 86400000;
  const features = window.smileFeatures, catalog = window.smileCatalog;
  const api = window.smileApi;  // сервер Сбер Улыбки (api.js); без сервера всё работает на устройстве
  function calendarDay() {
    const date = new Date();
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;
  }
  let state = load(),
    selected = '',
    draft = null,
    payDraft = null,
    game = null,
    phoneDigits = '',
    currentTask = 'coffee',
    askFace = false,
    unlocked = false,  // в этой сессии вход подтверждён улыбкой (не сохраняется: после перезагрузки — снова лицо)
    cashbackDraft = [],
    lastFocus = null;
  // dayOffset двигает «сегодня» в режиме эксперта, чтобы на защите показать стрик и паузу.
  const today = () => calendarDay() + (state.dayOffset || 0);
  const nowTs = () => Date.now() + (state.dayOffset || 0) * DAY;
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
  const screens=window.makeSmileScreens({getState:()=>state,today,goalDays,goalDone,duoDone,btn,escapeHTML,features,catalog});
  const bank=window.makeBankScreens({getState:()=>state,today,icon,btn,sticker:screens.sticker,escapeHTML,fmt:screens.fmt,features,catalog,streak:()=>screens.streak(),levelName:screens.levelName,xp:()=>screens.xp()});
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
    // Кнопка «Эксперт» — только внутри Сбер Улыбки: на входе она закрывала клавиатуру номера.
    const fab=state.expert&&smilePages.has(page)?btn('expert','Эксперт','expert-fab'):'';
    if(mini){
      const prev=main.querySelector('.fx-scroll'),keep=page===renderedPage&&prev?prev.scrollTop:0;
      main.innerHTML=`<article class="fx-app fx-page-${page}" data-page="${page}"><div class="fx-scroll ${page===renderedPage?'':'view-enter'}">${screens.view(page,page==='task'?currentTask:phoneDigits)}</div>${smilePages.has(page)?screens.tabbar(page):''}${fab}</article>`;
      if(keep)main.querySelector('.fx-scroll').scrollTop=keep;
    }else{
      const navigation=`<nav class="smile-nav" aria-label="Разделы СберБанк Онлайн">${navHTML(page)}</nav>`;
      const brand=`<a class="brand-home" href="#sber"><span class="sber-mark">${icon('check')}</span><span>СберБанк Онлайн</span></a>`;
      main.innerHTML=`<article class="phone screen-${page} bank-theme" data-page="${page}">
        <header class="app-header"><div class="app-bar">${brand}${navigation}</div></header>
        <div class="phone-scroll ${page===renderedPage?'':'view-enter'}">${bankViews[page]()}</div>${fab}</article>`;
    }
    renderedPage=page;
    // Отмечаем пройденные «Первые шаги» и показываем тур при первом заходе на главную.
    if(['smilepay','ranking','txs'].includes(page)&&!state.seen?.[page]){state.seen={...state.seen,[page]:true};persist();}
    if(page==='home')maybeTour();
    if(page==='smilepay')mountMap();
    if(page==='map')mountBigMap();
    if(page==='sber'||page==='home')maybePauseOffer();
    if(page==='ranking'&&page!==lastLbPage)loadLeaderboard();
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
    if(hint)hint.textContent=!phoneDigits?'Демонстрационный номер':phoneDigits.length===10?'Номер введён':'Введите 10 цифр';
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
    if(await api.ready)return askCode();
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
      <p class="small-note" id="otp-status" role="status">${r.devCode?'Демо: СМС-шлюза в прототипе нет, поэтому сервер вернул код — он уже подставлен.':'Введите код из прошлого СМС или запросите новый через 30 секунд.'}</p>
      <button class="p-btn">Подтвердить</button></form>`);
  }
  async function verifyCode(code,name){
    const status=$('#otp-status');
    try{
      const r=await api.verify(state.phone,code,state.device,name);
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
  const fromServer=p=>({...p,placeKey:p.category==='utilities'?null:String(p.partner).toLocaleLowerCase('ru-RU'),source:'terminal',synced:true});
  function applyServer(list){
    const byId=new Map(list.map(p=>[p.id,p]));
    for(const e of state.events){
      const p=byId.get(e.id);
      if(p)Object.assign(e,{counted:p.counted,rule:p.rule,reason:p.reason,refunded:p.refunded,synced:true});
    }
  }
  // После входа: забираем с сервера оплаты и прогресс (новое устройство), отправляем то, что было сделано без сети.
  async function syncAfterLogin(){
    if(!api.session)return;
    try{
      const me=await api.me();
      const freshDevice=!state.events.some(e=>e.ts)&&!state.nickname;
      if(me.state&&freshDevice){
        const {events,entered,loggedIn,device,expert,dayOffset,...rest}=me.state;
        Object.assign(state,rest);
      }
      const local=new Set(state.events.map(e=>e.id));
      applyServer(me.payments);
      for(const p of me.payments)if(!local.has(p.id))state.events.push(fromServer(p));
      const unsent=state.events.filter(e=>e.ts&&!e.synced&&e.terminalId);
      if(unsent.length)applyServer((await api.bulk(unsent)).payments);
      state.events.sort((a,b)=>(a.ts||0)-(b.ts||0));
      persist();
      if(!modal.open)render();
    }catch{}
    startServices();
  }
  // Рейтинг Якутска с сервера: общий для всех аккаунтов.
  let lbAt=0;
  async function loadLeaderboard(force){
    if(!api.online||(!force&&Date.now()-lbAt<1500))return;
    lbAt=Date.now();
    try{state.lb=await api.leaderboard();if(!modal.open&&['ranking','home','quests'].includes(currentPage()))render();}catch{}
  }
  function maybeTour(){
    if(state.tourDone||!state.entered||state.simpleMode)return;
    setTimeout(()=>{if(!modal.open&&!state.tourDone&&currentPage()==='home')show(null,screens.tour(0));},600);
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
  function dropBigMap() {
    if (!bigMap) return;
    bigCam = {center: bigMap.getCenter().toArray(), zoom: bigMap.getZoom(), pitch: bigMap.getPitch(), bearing: bigMap.getBearing()};
    bigMap.remove(); bigMap = null; mapMarkers = [];
  }
  function addMapMarkers() {
    if (!bigMap) return;
    for (const m of mapMarkers) m.remove();
    mapMarkers = screens.mapFiltered(screens.filters.map || 'all').map(p => {
      const el = document.createElement('button');
      el.className = 'mk mk-' + p.kind + (p.smile ? ' smile' : '');
      el.type = 'button';
      el.setAttribute('aria-label', p.name);
      el.innerHTML = screens.mapMarker(p, mapCounts[p.id] || 0);
      el.addEventListener('click', e => { e.stopPropagation(); show(null, screens.mapPointSheet(p.id, mapCounts[p.id] || 0)); });
      return new window.maplibregl.Marker({element: el, anchor: 'bottom'}).setLngLat([p.lon, p.lat]).addTo(bigMap);
    });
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
    bigMap.once('load', () => el.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'));
    addMapMarkers();
    el.closest('.p-mapx')?.classList.toggle('sat', mapStyle === 'satellite');
    if (first && !reducedMotion()) bigMap.once('load', () => bigMap && bigMap.easeTo({bearing: -36, zoom: 14.8, duration: 2600}));
    // Погода в Якутске (Open-Meteo, без ключа) и сколько раз сегодня платили улыбкой в каждой точке (с сервера).
    if (state.weatherAt !== today()) fetch('https://api.open-meteo.com/v1/forecast?latitude=62.03&longitude=129.73&current=temperature_2m')
      .then(r => r.json()).then(d => { state.weatherC = Math.round(d.current.temperature_2m); state.weatherAt = today(); persist(); const t = $('#map-temp'); if (t) t.lastChild.textContent = ` ${state.weatherC} °C`; }).catch(() => {});
    if (api.online) api.mapStats().then(r => { mapCounts = r.terminals || {}; addMapMarkers(); }).catch(() => {});
  }
  function startServices(){
    api.openStream(showPush,ev=>{if(ev==='leaderboard')loadLeaderboard(true);});
    loadLeaderboard(true);
    if(state.geoNotify)api.startGeo();
  }
  // Оплата уходит на сервер; решение антифрода сервера главное.
  function pushPayment(event){
    if(!api.session||!api.online)return;
    api.sendPayment(event).then(r=>{
      const e=state.events.find(x=>x.id===event.id);
      if(!e)return;
      const changed=e.counted!==r.payment.counted;
      Object.assign(e,{counted:r.payment.counted,rule:r.payment.rule,reason:r.payment.reason,synced:true});
      persist();
      if(changed&&!modal.open)render();
      loadLeaderboard(true);
    }).catch(()=>{});
  }
  // Уведомление в открытом приложении — баннер сверху, как пуш на телефоне. Свёрнуто — системное уведомление.
  const shownPush=new Set();
  function showPush(n){
    if(!n||shownPush.has(n.id))return;
    shownPush.add(n.id);
    if(document.hidden&&'Notification' in window&&Notification.permission==='granted'&&navigator.serviceWorker)
      navigator.serviceWorker.ready.then(r=>r.showNotification(n.title,{body:n.body,icon:'icons/icon-192.png',tag:'smile-'+n.id,data:{url:n.url||'#home'}})).catch(()=>{});
    const el=document.createElement('button');
    el.className='push-banner';
    el.type='button';
    el.innerHTML=`<span class="push-app">${screens.ic('face')}Сбер Улыбка · сейчас</span><strong>${escapeHTML(n.title)}</strong><span>${escapeHTML(n.body)}</span>`;
    el.addEventListener('click',()=>{el.remove();if(n.url)location.hash=n.url;});
    document.body.appendChild(el);
    setTimeout(()=>el.remove(),7000);
  }
  async function toggleGeo(){
    await api.ready;
    if(!api.online)return notify('Сервер недоступен: подсказки «рядом» работают только с ним');
    if(!api.session)return accountSheet();
    const on=!state.geoNotify;
    try{await api.setGeoConsent(on);}catch(err){return notify(err.message);}
    state.geoNotify=on;
    persist();
    if(on){
      const p=await api.enablePush();
      api.startGeo();
      notify(p==='subscribed'?'Включено: пришлём уведомление, когда будете рядом':'Включено: подсказки придут в приложении');
    }else{api.stopGeo();notify('Подсказки «рядом» выключены');}
    show('Настройки',`<div class="fx-rows">${screens.settingsSheet()}</div>`);
  }
  // «Аккаунт и данные»: что хранится на сервере, активные сессии с IP, удаление данных.
  async function accountSheet(){
    await api.ready;
    if(!api.online)return show('Аккаунт и данные','<p>Сервер сейчас недоступен. Данные хранятся на этом устройстве, а оплаты уйдут на сервер при подключении.</p>'+btn('close','Понятно','p-btn'));
    if(!api.session)return show('Аккаунт и данные',`<p>Войдите по номеру — тогда аккаунт, история оплат и прогресс будут храниться на сервере и не потеряются при смене телефона.</p>${btn('serverlogin','Войти по номеру','p-btn')}`);
    let list=[],me=null;
    try{[list,me]=await Promise.all([api.sessions().then(r=>r.sessions),api.me()]);}catch(err){return notify(err.message);}
    const waiting=state.events.filter(e=>e.ts&&!e.synced).length;
    const when=t=>t?new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(new Date(t)):'—';
    show('Аккаунт и данные',`<div class="fx-rows">
      ${screens.row({tone:'blue',icon:'call',title:escapeHTML(me.user.phone),sub:'Аккаунт на сервере с '+when(me.user.createdAt)})}
      ${screens.row({tone:'green',icon:'doc',title:'История оплат',sub:`На сервере: ${me.payments.length}${waiting?` · ждут отправки: ${waiting}`:' · всё отправлено'}`,href:'txs'})}
      ${screens.row({tone:'violet',icon:'face',title:'Биометрия',sub:me.user.biometricsAt?'Пройдена '+when(me.user.biometricsAt)+' · снимков лица на сервере нет':'Не пройдена'})}
      </div><h3 class="group-title">Где выполнен вход</h3><div class="fx-rows">
      ${list.map(x=>screens.row({tone:'grey',icon:'lock',title:(x.current?'Это устройство':'Другое устройство')+' · IP '+escapeHTML(x.ip||'—'),sub:'Активность: '+when(x.lastSeenAt)})).join('')}
      </div>${btn('testpush','Проверить уведомление','p-btn p-btn-light')}${btn('switchaccount','Выйти и войти в другой аккаунт','p-btn p-btn-light')}${btn('deleteacc','Удалить мои данные с сервера','textbtn danger')}`);
  }
  async function museumScenario(){
    await api.ready;
    if(!api.online)return notify('Сценарий работает с сервером: запустите npm start');
    if(!api.session)return accountSheet();
    try{
      if(!state.geoNotify){await api.setGeoConsent(true);state.geoNotify=true;persist();}
      const {museums}=await api.catalog();
      const m=museums[(state.museumDemo=((state.museumDemo||0)+1))%museums.length];
      persist();
      const r=await api.sendGeo(m.lat+0.0006,m.lon,12);  // 12 м/с ≈ 43 км/ч — «проезжали мимо»
      close();
      if(r.nudge)setTimeout(()=>showPush(r.nudge),400);  // поток доставит раньше; повтор отсеется по id
      else notify({cooldown:`Про «${r.poi}» уже напоминали сегодня — сервер не повторяет`,daily_limit:'Лимит: не больше 3 подсказок «рядом» в день',nothing_near:'Рядом ничего нет',no_consent:'Нет согласия на подсказки'}[r.reason]||'Без уведомления');
    }catch(err){notify(err.message);}
  }
  // Простой режим: озвучить главное на экране.
  function speakStatus(){
    if(!('speechSynthesis' in window))return notify('Озвучка недоступна в этом браузере');
    const text=[...main.querySelectorAll('.p-simple-hello,.p-simple-status,.p-simple-last')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).join('. ');
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang='ru-RU';u.rate=.9;
    speechSynthesis.speak(u);
  }
  function bankPage(){
    return `<section><h1 class="screen-title">Способы оплаты</h1><div class="bank-wallet"><small>СберБанк Онлайн · концепт</small><h2>Кошелёк</h2><div><a href="#smile">${icon('scan')}Оплата улыбкой</a><a href="${qrInfo}" target="_blank" rel="noopener">${icon('qr')}По QR</a></div></div><div class="menu-group">${btn('opensetup',icon('camera')+' Регистрация биометрии','menu-row')}${btn('map',icon('map')+' Места на карте','menu-row')}</div></section>`;
  }
  function help() {
    show('Как это работает', `<div class="steps"><p><b>1. Подключите улыбку.</b><br>Вход через Сбер ID и биометрия — один раз. Дальше вход в Сбер Улыбку и подтверждения — по улыбке.</p><p><b>2. Платите взглядом.</b><br>У кассы выберите оплату улыбкой и посмотрите в камеру терминала. Телефон и карта не нужны.</p><p><b>3. Получайте опыт.</b><br>Оплата проходит антифрод и засчитывается в задания дня, серию и бейджи. В демо терминал эмулирует кнопка «Я оплатил улыбкой».</p></div><a class="primary block" href="${official}" target="_blank" rel="noopener">Инструкция Сбера</a>`);
  }
  function partnerSheet(id) {
    const p = catalog.partners.find(x => x.id === id);
    if (!p) return;
    const rate = screens.cashbackRate(p.category), task = screens.TASKS[p.category];
    show(escapeHTML(p.name), `<p class="muted">${catalog.categories[p.category] || ''} · Якутск</p><p class="big-number">${rate}%</p><p>Кэшбэк при оплате улыбкой${rate > 1 ? ' — категория выбрана на этот месяц' : ''}. Картой — 1%.</p>${task ? `<p class="small-note">Задание дня «${task.title}» — +${task.xp} XP.</p>` : ''}${btn('pay', 'Я оплатил улыбкой', 'primary block')}`);
    payDraft = {partner: p.id, amount: payDraft?.amount || 320, member: 'me'};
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
      const rate = screens.cashbackRate(partner.category);
      L.circleMarker([partner.lat, partner.lon], {radius: 10, weight: 2.5, color: '#000', fillColor: rate > 1 ? '#BEFF6C' : '#FFFFFF', fillOpacity: 1})
        .addTo(liveMap).bindTooltip(`${escapeHTML(partner.name)} · ${rate}%`).on('click', () => partnerSheet(partner.id));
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
  /* ---------- Оплата: эмулятор терминала → антифрод → геймификация ---------- */
  const kindFor = category => ({coffee:'coffee', groceries:'shop', food:'food'})[category] || category;
  const bonusLabel = () => ({savings:'на накопительный счёт', charity:'в благотворительный фонд'})[state.bonusTarget] || 'в игре';
  const scanAnim = text => `<div class="scan-anim fx-scan" role="status">${screens.asterisk('#BEFF6C', 'spin')}<p>${text}</p></div>`;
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
    unlocked = ready;
    state = {...fresh(), loggedIn: true, entered: ready, tourDone: ready, starterHidden: ready, nickname: 'Алина', facePractice: ready, preferredCard: 'Карта Сбера', ageGroup: '30-44',
      phone: '+7 900 123-45-67', email: 'alina@sber.id', bonusDays: [calendarDay() - 1],
      family: [{id: 'mom', name: 'Мама', relation: 'Родитель', sameCard: false}, {id: 'kid', name: 'Тимур', relation: 'Ребёнок', sameCard: true}]};
    const plan = [[-6,'ykt-coffee-07',280,'me',9],[-5,'ykt-shop-03',1240,'me',18],[-4,'ykt-coffee-12',310,'me',8],[-4,'ykt-food-05',450,'mom',13],
      [-3,'ykt-pharm-02',620,'me',19],[-2,'ykt-shop-09',980,'mom',17],[-2,'ykt-food-05',410,'me',13],[-1,'ykt-coffee-07',340,'me',9],[-1,'ykt-coffee-07',330,'me',9.05],[-1,'ykt-fuel-04',1850,'me',18],[0,'ykt-metro-01',50,'me',8.5],[0,'ykt-coffee-07',320,'me',9]];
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
    const had = new Set(screens.ledger().map(e => e.key + ':' + e.day));
    state.events.push(event);
    const completedGoal = !wasDone && goalDone();
    if (completedGoal) state.earnedGoal = true;
    persist();
    render();
    pushPayment(event);
    // Что именно принесла эта оплата: задание дня, бейдж серии — для экрана «Успех оплаты».
    const earned = screens.ledger().filter(e => !had.has(e.key + ':' + e.day));
    return {event, gain: screens.balance() - before, earned, completedGoal, first: first && event.counted === 'full' && member === 'me'};
  }
  // Экран «Успех оплаты» из макета: снежинка, «Улыбка засчитана!», серия и кнопка «Забрать +N XP».
  function paymentResult(result, title) {
    show(null, screens.success(result, title), 'fx-success');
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
      <p class="small-note">Время считаем как ~18 секунд на оплату: не нужно доставать телефон или карту.</p>${btn('close', 'Понятно', 'primary block')}`);
  }

  /* ---------- Вход по улыбке, платежи ЖКХ ---------- */
  // «У меня уже есть биометрия»: вход по настоящей камере (лицо в кадре → улыбка) сразу на главную.
  function finishLogin(how) {
    unlocked = true;
    if (how === 'smile') api.biometrics('smile-login');
    state.loggedIn = true;
    state.entered = true;
    state.facePractice = true;
    persist();
    close();
    nav('home');
    notify(how === 'skip' ? 'Вход без камеры — только для демо' : 'Вход выполнен улыбкой');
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
      <h3 class="group-title">Сценарии</h3><div class="scenario-grid">${btn('scen-small','Покупка 50 ₽','chip-btn')}${btn('scen-split','Дробление чека','chip-btn')}${btn('scen-teleport','«Телепорт» в Москву','chip-btn')}${btn('scen-refund','Возврат последней','chip-btn')}${btn('scen-museum','Мимо музея → пуш','chip-btn')}${btn('time-day','+1 день','chip-btn')}${btn('time-pause','Пауза 4 дня','chip-btn')}</div>
      <h3 class="group-title">Журнал антифрода</h3>${log.length ? `<div class="fraud-log">${log.map(e => `<div><i class="verdict ${e.refunded ? 'none' : e.counted}">${e.refunded ? 'Возврат' : features.ruleNames[e.rule]}</i><span>${escapeHTML(e.partner)} · ${screens.fmt(e.amount)} ₽</span></div>`).join('')}</div>` : '<p class="small-note">Оплат пока нет.</p>'}
      <p class="small-note">Сдвиг времени: ${state.dayOffset || 0} дн. ${btn('reset','Сбросить демо-данные','textbtn')}</p>${btn('expertoff','Скрыть кнопку «Эксперт»','p-btn p-btn-light')}`);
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
    if (api.session && e.synced) api.refund(id).catch(() => {});
    show('Возврат покупки', `<p><i class="verdict none">Возврат</i> ${escapeHTML(e.partner)} · ${screens.fmt(e.amount)} ₽</p><p>${before - screens.balance() ? `Награда отменена: −${before - screens.balance()} XP.` : 'Эта покупка не давала опыта, прогресс не изменился.'}</p>${btn('close','Готово','primary block')}`);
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
    if (form.id === 'otp-form') {
      e.preventDefault();
      verifyCode(String(new FormData(form).get('code') || '').trim(), String(new FormData(form).get('name') || '').trim());
      return;
    }
    if (form.id === 'pin-login') {
      e.preventDefault();
      const name = form.elements.nickname.value.trim();
      if (name) state.nickname = name;
      finishLogin('pin');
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
      onSuccess: ({skipped}) => finishLogin(skipped ? 'skip' : 'smile'),
      onRegister: () => registration('enter')  // повторная регистрация: снова 4 поворота головы
    });
  }
  // Биометрия обязательна при первом входе в Сбер Улыбку: без неё главная не открывается.
  // mode 'enter' — пользователь сказал «биометрия уже есть»: проверяем камерой и сразу пускаем внутрь.
  function registration(mode = 'setup') {
    show(mode === 'enter' ? 'Проверка биометрии' : 'Регистрация биометрии', '<div id="registration-preview"></div>');
    modal.classList.add('registration-sheet');
    stopRegistration = window.mountRegistration($('#registration-preview'), official, (result = {}) => {
      state.facePractice = true;
      if (!result.skipped) api.biometrics('4-pose');  // на сервер — только отметка «пройдена», без снимков
      if (mode === 'enter') {
        state.entered = true;
        unlocked = true;
        history.replaceState(null, '', location.pathname + location.search + '#home');  // без hashchange: шторка успеха остаётся
      }
      persist();
      render();
      if (mode === 'enter') notify(result.skipped ? 'Вход без камеры — только для демо' : 'Биометрия подтверждена — добро пожаловать в Сбер Улыбку');
    }, {allowSkip: !!state.expert});
  }
  // title === null — заголовок внутри тела (экран «Успех оплаты»); cls — вид шторки.
  function show(title, body, cls = '') {
    leaveRegistration();
    if (!modal.open) lastFocus = document.activeElement;
    modal.classList.toggle('fx-success', cls === 'fx-success');
    $('#sheet-body').innerHTML = `${title === null ? '' : `<h2 id="sheet-title">${title}</h2>`}${body}`;
    if (!modal.open) modal.showModal();
  }
  function close() {
    leaveRegistration();
    modal.close();
  }
  modal.addEventListener('close', () => {
    if (modal.open) return;
    if ($('#sheet-body .p-tour')) { state.tourDone = true; persist(); }  // закрыли тур крестиком — больше не показываем
    else setTimeout(() => { if (currentPage() === 'home') maybeTour(); }, 0);
    leaveRegistration();
    modal.classList.remove('fx-success');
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
      case 'maplayer':
        mapStyle = mapStyle === 'streets' ? 'satellite' : 'streets';
        if (bigMap) bigMap.setStyle(STYLE[mapStyle]);
        document.querySelector('.p-mapx')?.classList.toggle('sat', mapStyle === 'satellite');
        notify(mapStyle === 'satellite' ? 'Спутник' : 'Улицы в 3D'); break;
      case 'mapfilter': {
        const F = screens.MAP_FILTERS, i = F.findIndex(x => x[0] === (screens.filters.map || 'all'));
        screens.filters.map = F[(i + 1) % F.length][0]; render(); notify(F[(i + 1) % F.length][1]); break;
      }
      case 'maplist': show('Где платить улыбкой', `<div class="fx-rows">${screens.mapListSheet(screens.filters.map || 'all')}</div>`); break;
      case 'mappoint': {
        const p = screens.mapFiltered('all').find(x => x.id === id);
        close();
        if (p && bigMap) bigMap.flyTo({center: [p.lon, p.lat], zoom: 16, pitch: 60, duration: reducedMotion() ? 0 : 1400});
        setTimeout(() => show(null, screens.mapPointSheet(id, mapCounts[id] || 0)), reducedMotion() ? 0 : 1300); break;
      }
      case 'maplocate':
        if (!bigMap) break;
        if (navigator.geolocation) navigator.geolocation.getCurrentPosition(
          pos => bigMap && bigMap.flyTo({center: [pos.coords.longitude, pos.coords.latitude], zoom: 15.5, pitch: 60}),
          () => { bigMap && bigMap.flyTo({center: [129.7310, 62.0275], zoom: 14.6, pitch: 58}); notify('Показываем центр Якутска'); }, {timeout: 6000});
        break;
      case 'paystore': payDraft = {partner: id, amount: payDraft?.amount || 320, member: 'me'}; paySheet(); break;
      case 'tournext': show(null, screens.tour(Number(id) || 0)); break;
      case 'starter': show('Первые шаги', screens.starterList()); break;
      case 'gosall': show('Госуслуги и ЖКХ', `<p class="muted">Подтверждайте платежи улыбкой вместо СМС — это засчитается в серию.</p><div class="fx-rows">${screens.gosList()}</div>`); break;
      case 'privall': show('Привилегии', `<div class="fx-rows">${screens.privList()}</div>`); break;
      case 'tourdone': state.tourDone = true; persist(); close(); render(); break;
      case 'starterhide': state.starterHidden = true; persist(); close(); render(); notify('«Первые шаги» скрыты. Тур — в профиле: «Как это работает»'); break;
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
        // «Биометрия уже есть» не пропускает проверку: вход по улыбке через камеру.
        faceLogin();
        break;
      case 'finishsetup':
        if (!state.facePractice) { registration(); break; }
        state.entered=true;persist();nav('smile');break;
      case 'openbank': nav('bank');break;
      case 'opensetup': nav('setup');break;
      case 'filteraward':
        screens.filters.award=id;screens.filters.limit=9;close();render();break;
      case 'moreawards':
        screens.filters.limit+=12;render();break;
      case 'filterrank': screens.filters.rank=id;render();break;
      case 'awarddetail':
      case 'badge':{
        const [title,,symbol,count,max,detail]=screens.awards()[Number(id)]||[];
        if(!title)break;
        show(title, `<div class="fx-sheet-ava">${screens.asterisk(count>=max?'#BEFF6C':'#E4E9F2','small')}</div><p>${detail}</p><p class="small-note">Серия ${Math.min(count,max)} из ${max} ${symbol==='1'?'дня':'дней'} · ${count>=max?'бейдж получен':'в процессе'}</p>`+btn('close','Понятно','primary block'));break;
      }
      /* ---------- Экраны из макета Figma ---------- */
      case 'skip': nav('sber'); break;
      case 'hidebanner': state.smileBannerHidden=true; persist(); render(); break;
      case 'back': if(history.length>1)history.back();else nav('home'); break;
      case 'questmode': screens.filters.quest=id; render(); break;
      case 'paytask':{
        const t=screens.TASK_INFO[id];
        payDraft={partner:t?.partner||catalog.partners[0].id,amount:t?.key==='transport'?50:320,member:'me'};
        paySheet();break;
      }
      case 'freezeuse':{
        const t=today();
        if(!screens.freezesLeft()){notify('Заморозки закончились');break}
        state.frozenDays=[...(state.frozenDays||[]),t+1];persist();nav('frozen');break;
      }
      case 'badgeinfo':
        show('Бейдж',`<p>${screens.BADGE_INFO[Number(id)]||''}</p>`+btn('close','Понятно','primary block'));break;
      case 'lang':
        show('Язык', `<div class="menu-group">${[['Русский','Выбран'],['English','Скоро'],['Саха тыла','Скоро']].map(([l,s],i)=>`<div class="menu-row"><span><strong>${l}</strong><small>${s}</small></span>${i?'':icon('check')}</div>`).join('')}</div>${btn('close','Готово','primary block')}`);break;
      case 'phonekey': phoneKey(id); break;
      case 'phonedel': phoneKey('del'); break;
      case 'phonenext': phoneNext(); break;
      case 'streak': nav('streak'); break;
      case 'streakold':{
        const st=screens.streak(),fam=features.familyStreak(state.events,today()),left=screens.freezesLeft();
        show('Серия',`<p class="big-number">${st} ${st%10===1&&st%100!==11?'день':[2,3,4].includes(st%10)&&![12,13,14].includes(st%100)?'дня':'дней'}</p><p>Платите улыбкой хотя бы раз в день — серия растёт, за 3, 7, 14 и 30 дней открываются бейджи. Покупки дешевле 100 ₽ тоже продлевают серию.</p><p class="small-note">Лёд: ${left} шт. Заморозка сохраняет серию на день без оплаты. Новый лёд — за серию 7 и 14 дней. Семейный стрик — ${fam} дн.</p>${btn('freeze','Заморозить серию','primary block')}${btn('close','Понятно','secondary block')}`);break;
      }
      case 'freeze': nav('freeze'); break;
      case 'freezeold':{
        const t=today(),paid=state.events.some(e=>e.day===t&&!e.refunded&&(e.member||'me')==='me'&&e.counted!=='none');
        if((state.frozenDays||[]).includes(t)){notify('Серия уже заморожена на сегодня');break}
        if(paid){show('Серия в безопасности','<p>Сегодня уже есть оплата улыбкой — замораживать серию не нужно. Лёд пригодится в день, когда не получится заплатить.</p>'+btn('close','Понятно','primary block'));break}
        if(!screens.freezesLeft()){show('Лёд закончился','<p>Новый лёд даётся за серию 7 и 14 дней. Сегодня серию можно продлить только оплатой улыбкой.</p>'+btn('pay','Я оплатил улыбкой','primary block'));break}
        state.frozenDays=[...(state.frozenDays||[]),t];persist();close();render();notify('Серия заморожена на сегодня · −1 лёд');break;
      }
      case 'dailybonus':
        if((state.bonusDays||[]).includes(today())){notify('Бонус дня уже получен — заходите завтра');break}
        state.bonusDays=[...(state.bonusDays||[]),today()];persist();render();notify('+10 XP · бонус дня');break;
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
      case 'privilege':{const p=screens.privilege(id);if(p)show(p.title,p.html);break}
      case 'partner': partnerSheet(id); break;
      case 'level':
        if(!state.seen?.level){state.seen={...state.seen,level:true};persist();render();}
        show('Мой уровень',screens.levelSheet());break;
      case 'settings':
        show('Настройки',`<div class="fx-rows">${screens.settingsSheet()}</div>`);break;
      case 'logout':
        state.entered=false;unlocked=false;persist();close();nav('sber');notify('Вы вышли из Сбер Улыбки. Войти снова — по улыбке');break;
      case 'claim':
        close();notify(`+${id} XP — опыт начислен`);break;
      case 'task':
        currentTask=id; nav('task'); break;
      case 'taskinfo':{
        const t=screens.TASKS[id];
        const info=id==='weekly'?['3 оплаты за неделю','Три оплаты улыбкой с понедельника по воскресенье — +120 XP. Считаются покупки от 100 ₽, прошедшие антифрод.']:t?[t.title,`Оплатите улыбкой в категории «${catalog.categories[id]||t.sub}» — +${t.xp} XP. Задание засчитывается один раз в день${id==='transport'?', даже если поездка дешевле 100 ₽':''}.`]:null;
        if(info)show(info[0],`<p>${info[1]}</p>${btn('pay','Я оплатил улыбкой','primary block')}`);break;
      }
      case 'tasksfilter': nav('quests'); break;
      case 'awardsfilter':
        show('Показать',`<div class="tabs-strip">${['Все','Серии','Покупки'].map(k=>btn('filteraward',k,'chip-btn '+(screens.filters.award===k?'chosen':''),`data-id="${k}" aria-pressed="${screens.filters.award===k}"`)).join('')}</div>`);break;
      case 'pauseoffer':{
        const o=catalog.offers.find(x=>x.id===state.pauseOffer?.offerId);
        if(o)show('Давно не виделись',`<p>${escapeHTML(state.pauseOffer.message)}</p><p><b>${escapeHTML(o.title)}.</b> ${escapeHTML(o.terms)}</p>${btn('pay','Я оплатил улыбкой','primary block')}`);break;
      }
      case 'scrollmap': document.getElementById('live-map')?.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'center'}); break;
      case 'scrollprivileges': document.getElementById('privileges')?.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'}); break;
      case 'privacy':
        show('Данные и камера','<p>При открытии камеры браузер запрашивает разрешение. Подсказки работают на устройстве. Видео, звук с микрофона и координаты лица не сохраняются. При выходе камера выключается.</p><p>На сервере Сбер Улыбки хранятся аккаунт (номер телефона), сессии входа с IP, история оплат с решением антифрода и прогресс. От биометрии — только отметка «пройдена». Геопозиция — только последняя и только с согласия. Удалить всё можно в «Аккаунт и данные».</p><p class="small-note">Это самостоятельный хакатонный MVP. Зарегистрировать биометрию и привязать настоящую карту можно в Сбере.</p>'+btn('close','Понятно','primary block'));break;
      case 'editname':
        show('Профиль',`<form id="profile-name"><label class="form-label" for="nickname">Как к вам обращаться?</label><input id="nickname" name="nickname" maxlength="22" value="${screens.name()}" required autocomplete="off"><label class="form-label" for="email">Эл. почта</label><input id="email" name="email" type="email" maxlength="60" value="${escapeHTML(state.email||'')}" autocomplete="off" placeholder="Необязательно"><p class="small-note">Телефон ${escapeHTML(state.phone||'')} привязан к Сбер ID и меняется в банке.</p><button class="primary block">Сохранить</button></form>`);break;
      case 'choosecard':
        show('Выбери карту','<p>Какой картой ты обычно пользуешься? Здесь сохраняется только твой выбор. Подключение карты доступно в Сбере.</p>'+['Карта Сбера','Карта другого банка'].map(v=>btn('cardchoice',v,'secondary block',`data-id="${v}"`)).join(''));break;
      case 'cardchoice':
        state.preferredCard=id;persist();close();render();break;
      case 'points':
        show('Мой уровень',screens.levelSheet());break;
      case 'updates':
        show('Уведомления',state.events.length?`<p>Последняя отметка — ${dateText(state.events[state.events.length-1].day)}. Новые достижения появляются в разделе «Награды».</p>`:'<p>Пока тихо. После первой отметки откроется достижение «Первая улыбка».</p>');break;
      case 'questinfo':
        show('Улыбнись в 3 разных местах','<p>Отметь сегодня три разных места, где платил улыбкой. За третье место добавим 50 ₽ на игровой счёт. Завтра начнётся новый челлендж.</p>'+btn('markSheet','Отметить место','primary block'));break;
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
      case 'gobank': nav('sber'); break;
      // Кнопка Сбер Улыбки в банке: новичок — вход через Сбер ID и биометрию; уже зарегистрирован — подтверждение улыбкой.
      case 'gosmile':
        if(!state.entered)nav('welcome');
        else if(!unlocked)faceLogin();
        else nav('home');
        break;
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
      case 'togglesimple':
        state.simpleMode = !state.simpleMode; persist(); render(); notify(state.simpleMode ? 'Простой режим включён' : 'Простой режим выключен'); break;
      case 'toggleexpert':
        state.expert = !state.expert; persist(); render(); notify(state.expert ? 'Режим эксперта: кнопка внизу экрана' : 'Режим эксперта выключен'); break;
      case 'agegroup':
        show('Возраст', `<p class="muted">В продукте возраст приходит из профиля банка. С 45 лет включим простой режим.</p><div class="tabs-strip">${[['18-29','до 30'],['30-44','30–44'],['45-59','45–59'],['60+','60 и старше']].map(([a, label]) => btn('setage', label, 'chip-btn' + (state.ageGroup === a ? ' chosen' : ''), `data-id="${a}"`)).join('')}</div>`);
        break;
      case 'setage':
        state.ageGroup = id;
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
      case 'scen-museum': museumScenario(); break;
      case 'geonotify': toggleGeo(); break;
      case 'account': accountSheet(); break;
      case 'serverlogin': askCode(); break;
      case 'testpush': api.testPush().then(r => { close(); showPush(r.notification); }).catch(err => notify(err.message)); break;
      case 'deleteacc': show('Удалить данные с сервера?', `<p>Удалим аккаунт, историю оплат, прогресс и подписки на уведомления. Отменить нельзя.</p>${btn('deleteaccok','Удалить','p-btn')}${btn('close','Отмена','p-btn p-btn-light')}`); break;
      case 'deleteaccok': api.deleteAccount().then(() => { state = fresh(); persist(); close(); nav('sber'); notify('Данные удалены с сервера'); }).catch(err => notify(err.message)); break;
      case 'speak': speakStatus(); break;
      case 'expertoff': state.expert=false; persist(); close(); render(); notify('Кнопка «Эксперт» скрыта. Вернуть: Профиль → Настройки → Режим эксперта'); break;
      case 'switchaccount': api.logout().then(()=>{state=fresh();unlocked=false;phoneDigits='';persist();close();nav('welcome');notify('Вы вышли из аккаунта. Войдите другим номером');}); break;
      case 'time-day':
        state.dayOffset = (state.dayOffset || 0) + 1; persist(); close(); render(); notify('Наступил следующий день'); break;
      case 'time-pause':
        state.dayOffset = (state.dayOffset || 0) + 4; persist(); close(); nav('smile'); notify('Прошло 4 дня без оплат улыбкой'); break;
      case 'reset':
        show('Сбросить демо-данные?', `<p>Удалим оплаты, прогресс, семью и настройки на этом устройстве. Отменить нельзя.</p>${btn('resetconfirm','Сбросить','primary block')}${btn('close','Отмена','secondary block')}`);
        break;
      case 'resetconfirm':
        api.logout(); state = {...fresh(), expert: true}; persist(); close(); nav('welcome'); notify('Демо-данные сброшены'); break;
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
    if (document.visibilityState === 'visible' && !modal.open) render();
  });
  window.addEventListener('pagehide', () => {
    if (stopRegistration && modal.open) close();
  });
  const params = new URLSearchParams(location.search);
  if (params.has('demo')) seedDemo();
  if (params.has('expert')) { state.expert = true; history.replaceState(null, '', location.pathname + location.hash); }  // ?expert — режим эксперта сразу, для защиты
  persist();
  render();
  // Есть сервер и сессия — подтягиваем данные и включаем уведомления.
  api.ready.then(online => { if (online && api.session) syncAfterLogin(); });
  // PWA: установка на экран и работа без сети. В iOS-сборке (Capacitor) не нужен.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

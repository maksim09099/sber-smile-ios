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
  const tabs = [['home','Главная','home'],['quests','Квесты','target'],['collection','Награды','star'],['ranking','Друзья','people'],['profile','Профиль','person']];
  const routes = new Set([...tabs.map(t=>t[0]), 'welcome','setup','bank','map']);
  const key = 'polarx.smile.route.2';
  const DAY = 86400000;
  function calendarDay() {
    const date = new Date();
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;
  }
  let state = load(),
    selected = '',
    draft = null,
    game = null,
    lastFocus = null;
  const today = calendarDay;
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
      earnedGoal: false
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
  let renderedPage = null;
  function currentPage(){
    const page=location.hash.slice(1);
    return routes.has(page)?page:state.entered?'home':'welcome';
  }
  function render(){
    if(liveMap){liveMap.remove();liveMap=null}
    const page=currentPage();
    const intro=page==='welcome'||page==='setup';
    const navigation=intro?'':`<nav class="smile-nav" aria-label="Разделы приложения">${navHTML(page)}</nav>`;
    const brand=`<a class="brand-home" href="#${state.entered?'home':'welcome'}">${screens.sticker('ink')}<span>Сбер Улыбка</span></a>`;
    main.innerHTML=`<article class="phone screen-${page}" data-page="${page}">
      <header class="app-header"><div class="app-bar">${brand}${navigation}${btn('help','Как это работает '+icon('smile'),'guide-link')}</div></header>
      <div class="phone-scroll ${page===renderedPage?'':'view-enter'}">${screens.view(page)}</div></article>`;
    renderedPage=page;
    if(page==='map')mountMap();
  }
  function bankPage(){
    return `<section><h1 class="screen-title">Способы оплаты</h1><div class="bank-wallet"><small>СберБанк Онлайн · концепт</small><h2>Кошелёк</h2><div><a href="#home">${icon('scan')}Оплата улыбкой</a><a href="${qrInfo}" target="_blank" rel="noopener">${icon('qr')}По QR</a></div></div><div class="menu-group">${btn('opensetup',icon('camera')+' Регистрация биометрии','menu-row')}${btn('map',icon('map')+' Места на карте','menu-row')}</div></section>`;
  }
  function help() {
    show('Как платить улыбкой', `<div class="steps"><p><b>1. Подключи сервис в Сбере.</b><br>Проверь подключение и выбранную карту в официальном приложении банка.</p><p><b>2. У кассы выбери оплату улыбкой.</b><br>Посмотри в камеру подходящего терминала. Телефон доставать не требуется.</p><p><b>3. Отметь день в своей цели.</b><br>Здесь ведётся личный календарь. Отметки добавляешь ты сам.</p></div><a class="primary block" href="${official}" target="_blank" rel="noopener">Инструкция Сбера</a>`);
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
  function markSheet() {
    const kind = state.goal?.kind || 'coffee';
    const options = Object.entries(contexts).map(([key, context]) =>
      `<option value="${key}" ${key === kind ? 'selected' : ''}>${context.label}</option>`
    ).join('');
    const places = state.places.map(p => `<option value="${escapeHTML(p.name)}"></option>`).join('');
    show('Отметить оплату', `<form id="mark-payment"><p>Ули запомнит, где ты сегодня платил улыбкой. Эта отметка пополнит твой игровой календарь.</p>
      <label class="form-label" for="visit-kind">Тип места</label><select id="visit-kind" name="kind">${options}</select>
      <label class="form-label" for="visit-place">Название места</label><input id="visit-place" name="place" maxlength="65" list="saved-places" placeholder="Например, Кофе на Ленина" required><datalist id="saved-places">${places}</datalist>
      <p class="small-note" id="mark-status" role="status">Отметку добавляешь ты. Награды начисляются на игровой счёт.</p>
      <button class="primary block">Сохранить отметку</button></form>`);
  }
  function mark(form) {
    const data = new FormData(form);
    const kind = String(data.get('kind'));
    const place = String(data.get('place')).normalize('NFKC').trim().replace(/\s+/g, ' ');
    if (!place || !Object.hasOwn(contexts, kind)) {
      $('#mark-status').textContent = 'Введи название места.';
      return;
    }
    const placeKey = place.toLocaleLowerCase('ru-RU'), day = today();
    if (state.events.some(e => e.day === day && e.placeKey === placeKey)) {
      $('#mark-status').textContent = 'Это место уже отмечено сегодня.';
      return;
    }
    const first = state.events.length === 0;
    const before = screens.balance();
    const wasDone = goalDone();
    state.events.push({day, kind, placeKey, source: 'self'});
    const completedGoal = !wasDone && goalDone();
    if (completedGoal) state.earnedGoal = true;
    persist();
    render();
    const gain = screens.balance() - before;
    const visited = new Set(state.events.filter(e => e.day === day && e.placeKey).map(e => e.placeKey)).size;
    const feedback = first ? 'Открыто достижение «Первая улыбка».' : visited === 3 ? 'Челлендж дня выполнен! Ули собрал все три места.' : 'Ещё одна улыбка в твоём календаре.';
    show(first ? 'Первая улыбка!' : 'Так держать!', `<div class="receipt reward-arrival">${screens.sticker('lime')}<div><div class="reward-txt">${gain ? '+'+gain+' ₽ в игре' : 'Место отмечено'}</div><strong>${escapeHTML(place)}</strong><p class="sub">${dateText(day)} · твоя отметка</p></div></div>
      <p>Ули: «${feedback}»</p>${completedGoal?'<p>Личная цель недели тоже выполнена.</p>':''}
      <div class="progress-title"><span>Места сегодня</span><strong>${Math.min(visited,3)} / 3</strong></div><progress value="${Math.min(visited,3)}" max="3"></progress>${btn('close','Готово','primary block')}`);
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
    if (form.id === 'mark-payment') {
      e.preventDefault();
      mark(form);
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
  function registration() {
    show('Регистрация биометрии', '<div id="registration-preview"></div>');
    modal.classList.add('registration-sheet');
    stopRegistration = window.mountRegistration($('#registration-preview'), official, ()=>{state.facePractice=true;persist();render()});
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
  function navHTML(active) {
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
        markSheet();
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
      case 'finishsetup':
        state.entered=true;persist();nav('home');break;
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
  persist();
  render();
})();

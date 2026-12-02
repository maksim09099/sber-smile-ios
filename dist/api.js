/* Связь приложения с сервером Сбер Улыбки (server/): аккаунт, оплаты с терминала, прогресс, уведомления.
 * Оплаты приложение не создаёт — их сообщает терминал, сервер присылает результат.
 * Адрес сервера — config.js (iOS-сборка: Настройки iPhone → Сбер Улыбка). Без сервера видны сохранённые данные. */
window.smileApi = (function api() {
  'use strict';
  const KEY = 'polarx.smile.session';
  const base = String(window.SMILE_CONFIG?.apiBase || '').replace(/\/$/, '');
  const native = !!window.Capacitor?.isNativePlatform?.();
  const plugin = name => native ? window.Capacitor.Plugins?.[name] : null;
  let session = null, online = false, stream = null, streamRetry = null, geoWatch = null, lastGeo = 0;
  try { session = JSON.parse(localStorage.getItem(KEY)); } catch {}

  const save = () => { try { session ? localStorage.setItem(KEY, JSON.stringify(session)) : localStorage.removeItem(KEY); } catch {} };

  async function req(method, path, body) {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(session?.token ? { Authorization: 'Bearer ' + session.token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(8000)
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && session) { session = null; save(); closeStream(); }
    if (!res.ok) throw Object.assign(new Error(data.message || 'Сервер недоступен'), { status: res.status, code: data.error, data });
    return data;
  }

  async function check() {
    if (window.Capacitor && !base) return (online = false);  // в сборке адрес сервера не задан
    try {
      const r = await fetch(base + '/api/health', { signal: AbortSignal.timeout(2500) });
      online = r.ok && (await r.json()).ok === true;
    } catch { online = false; }
    return online;
  }
  const ready = check();

  /* ---------- Вход: номер → код из СМС → сессия ---------- */
  const requestCode = phone => req('POST', '/api/auth/otp', { phone });
  async function verify(phone, code, deviceId, name) {
    const r = await req('POST', '/api/auth/verify', { phone, code, deviceId, name });
    session = { token: r.token, user: r.user };
    save();
    return r;
  }
  async function logout() {
    closeStream(); stopGeo();
    if (session && pushState === 'on') await disablePush().catch(() => {});  // чужие уведомления на этот телефон не придут
    try { if (session) await req('POST', '/api/auth/logout', {}); } catch {}
    session = null; save();
  }

  /* ---------- Данные ---------- */
  const me = () => req('GET', '/api/me');
  const sessions = () => req('GET', '/api/auth/sessions');
  const deleteAccount = async () => { await req('DELETE', '/api/me'); closeStream(); stopGeo(); session = null; save(); };
  const biometrics = method => session ? req('POST', '/api/me/biometrics', { method }).catch(() => null) : Promise.resolve(null);
  const payGos = (id, terminalId, amount) => req('POST', '/api/payments', { id, terminalId, amount });  // ЖКХ и налоги с подтверждением улыбкой

  let stateTimer = null;
  function saveState(state) {
    if (!session || !online) return;
    clearTimeout(stateTimer);
    stateTimer = setTimeout(() => req('PUT', '/api/me/state', { state }).catch(() => {}), 1200);
  }

  /* ---------- Поток в приложение, пока оно на экране. Свёрнуто — поток закрыт, сервер шлёт системный push ---------- */
  function closeStream() { clearTimeout(streamRetry); if (stream) stream.close(); stream = null; }
  async function openStream(on) {
    closeStream();
    if (!session || !online || !window.EventSource) return;
    try {
      const { ticket } = await req('POST', '/api/stream/ticket', {});
      if (document.hidden) return;
      closeStream();
      stream = new EventSource(`${base}/api/stream?ticket=${encodeURIComponent(ticket)}`);
      for (const [name, fn] of Object.entries(on)) stream.addEventListener(name, ev => { try { fn(JSON.parse(ev.data)); } catch {} });
      // Билет одноразовый: при обрыве берём новый.
      stream.onerror = () => { closeStream(); if (!document.hidden) streamRetry = setTimeout(() => openStream(on), 5000); };
    } catch { streamRetry = setTimeout(() => openStream(on), 15000); }
  }

  /* ---------- Системные push: Web Push (браузер, PWA) или APNs (iOS-сборка Capacitor) ---------- */
  let pushState = 'off';  // on | off | denied | unsupported | install | local
  const isIOSBrowser = !native && /iPhone|iPad/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;
  async function readPush() {
    if (native) {
      const P = plugin('PushNotifications');
      if (!P) return (pushState = 'unsupported');
      const perm = await P.checkPermissions().catch(() => ({}));
      return (pushState = perm.receive === 'denied' ? 'denied' : perm.receive !== 'granted' ? 'off' : localStorage.getItem('polarx.push') || 'off');
    }
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return (pushState = isIOSBrowser ? 'install' : 'unsupported');
    if (Notification.permission === 'denied') return (pushState = 'denied');
    const sub = await navigator.serviceWorker.getRegistration().then(r => r?.pushManager.getSubscription()).catch(() => null);
    return (pushState = sub && Notification.permission === 'granted' ? 'on' : 'off');
  }
  async function nativePush() {
    const P = plugin('PushNotifications');
    const perm = await P.requestPermissions();
    if (perm.receive !== 'granted') { pushState = 'denied'; return 'denied'; }
    const token = await new Promise(resolve => {
      P.addListener('registration', t => resolve(t.value));
      P.addListener('registrationError', () => resolve(null));  // сборка без ключа Apple
      P.register().catch(() => resolve(null));
      setTimeout(() => resolve(null), 8000);
    });
    let delivery = false;
    if (token) try { delivery = (await req('POST', '/api/push/native', { token, platform: window.Capacitor.getPlatform() })).delivery; localStorage.setItem('polarx.pushtoken', token); } catch {}
    pushState = delivery ? 'on' : 'local';
    localStorage.setItem('polarx.push', pushState);
    return delivery ? 'subscribed' : 'local';
  }
  async function subscribe() {
    const reg = await navigator.serviceWorker.ready;
    const { publicKey } = await req('GET', '/api/push/key');
    const key = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    let sub = await reg.pushManager.getSubscription();
    const old = sub?.options?.applicationServerKey && new Uint8Array(sub.options.applicationServerKey);
    if (old && (old.length !== key.length || old.some((b, i) => b !== key[i]))) { await sub.unsubscribe(); sub = null; }  // ключ сервера сменился
    sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await req('POST', '/api/push/subscribe', sub.toJSON());
    pushState = 'on';
  }
  async function enablePush() {
    if (native) return nativePush().catch(() => 'unsupported');
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return 'unsupported';
    const perm = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (perm !== 'granted') { await readPush(); return 'denied'; }
    try { await subscribe(); return 'subscribed'; } catch { return 'error'; }
  }
  async function disablePush() {
    if (native) {
      const token = localStorage.getItem('polarx.pushtoken');
      if (token) await req('POST', '/api/push/native/remove', { token }).catch(() => {});
      await plugin('PushNotifications')?.unregister?.().catch(() => {});
      localStorage.setItem('polarx.push', 'off');
      pushState = 'off';
      return;
    }
    const sub = await navigator.serviceWorker.getRegistration().then(r => r?.pushManager.getSubscription()).catch(() => null);
    if (sub) { await req('POST', '/api/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe().catch(() => {}); }
    pushState = 'off';
  }
  // Подписка могла обновиться в браузере: если push уже включён, тихо пересохраняем её на сервере.
  async function refreshPush() { if (await readPush() === 'on' && !native && session && online) await subscribe().catch(() => {}); }
  // Нажатие на системное уведомление: service worker сообщает адрес, в iOS — плагин Capacitor.
  function onOpen(fn) {
    navigator.serviceWorker?.addEventListener?.('message', e => { if (e.data?.type === 'open') fn(e.data.url); });
    plugin('PushNotifications')?.addListener('pushNotificationActionPerformed', a => fn(a.notification?.data?.url));
    plugin('LocalNotifications')?.addListener('localNotificationActionPerformed', () => fn('#streak'));
  }
  // iOS-сборка: вечернее напоминание о серии ставит сам телефон — приходит и без сервера.
  async function localReminder({ streak, paid, on }) {
    const L = plugin('LocalNotifications');
    if (!L || !['on', 'local'].includes(pushState)) return;
    await L.cancel({ notifications: [{ id: 1 }] }).catch(() => {});
    const at = new Date(); at.setHours(19, 0, 0, 0);
    if (!on || paid || streak < 2 || at <= new Date()) return;
    await L.schedule({ notifications: [{ id: 1, title: `Серия ${streak} дн. сгорит сегодня`, body: 'Заплатите улыбкой до полуночи, чтобы её сохранить.', schedule: { at } }] }).catch(() => {});
  }

  /* ---------- Геопозиция → «вы рядом с музеем» ---------- */
  const sendGeo = (lat, lon, speed = null) => req('POST', '/api/geo', { lat, lon, speed });
  function startGeo() {
    if (geoWatch !== null || !navigator.geolocation) return;
    geoWatch = navigator.geolocation.watchPosition(p => {
      if (Date.now() - lastGeo < 60000) return;  // не чаще раза в минуту — бережём батарею
      lastGeo = Date.now();
      sendGeo(p.coords.latitude, p.coords.longitude, p.coords.speed).catch(() => {});
    }, () => {}, { enableHighAccuracy: false, maximumAge: 60000, timeout: 20000 });
  }
  function stopGeo() { if (geoWatch !== null && navigator.geolocation) navigator.geolocation.clearWatch(geoWatch); geoWatch = null; }
  const setGeoConsent = on => req('PATCH', '/api/me', { notifyGeo: !!on });

  readPush();
  return {
    ready, get online() { return online; }, get session() { return session; }, get user() { return session?.user || null; },
    check, requestCode, verify, logout, me, sessions, deleteAccount, biometrics, payGos, saveState,
    openStream, closeStream, enablePush, disablePush, refreshPush, localReminder, onOpen, pushStatus: () => pushState, startGeo, stopGeo, setGeoConsent,
    setPrefs: notifyPrefs => req('PATCH', '/api/me', { notifyPrefs }),
    readNotifications: () => req('POST', '/api/notifications/read', {}),
    leaderboard: city => req('GET', '/api/leaderboard' + (city ? '?city=' + encodeURIComponent(city) : '')),
    cities: () => req('GET', '/api/leaderboard/cities'),
    mapStats: () => req('GET', '/api/map/stats'),
    setName: name => req('PATCH', '/api/me', { name }),
    notifications: () => req('GET', '/api/notifications')
  };
})();

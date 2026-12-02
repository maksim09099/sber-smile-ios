/* Связь приложения с сервером Сбер Улыбки (server/).
 * Сервер есть — аккаунт, оплаты и прогресс хранятся у нас, приходят уведомления «вы рядом».
 * Сервера нет (статичный хостинг, iOS-сборка, нет сети) — приложение работает как раньше, на устройстве,
 * а оплаты ждут отправки и уходят при следующем подключении. */
window.smileApi = (function api() {
  'use strict';
  const KEY = 'polarx.smile.session';
  const base = (new URLSearchParams(location.search).get('api') || '').replace(/\/$/, '');  // ?api=https://… — сервер на другом адресе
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

  const ready = (async () => {
    if (window.Capacitor && !base) return false;
    try {
      const r = await fetch(base + '/api/health', { signal: AbortSignal.timeout(1500) });
      online = r.ok && (await r.json()).ok === true;
    } catch { online = false; }
    return online;
  })();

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
    try { if (session) await req('POST', '/api/auth/logout', {}); } catch {}
    session = null; save();
  }

  /* ---------- Данные ---------- */
  const me = () => req('GET', '/api/me');
  const sessions = () => req('GET', '/api/auth/sessions');
  const deleteAccount = async () => { await req('DELETE', '/api/me'); closeStream(); stopGeo(); session = null; save(); };
  const biometrics = method => session ? req('POST', '/api/me/biometrics', { method }).catch(() => null) : Promise.resolve(null);
  const sendPayment = e => req('POST', '/api/payments', { id: e.id, ts: e.ts, day: e.day, amount: e.amount, terminalId: e.terminalId, member: e.member, card: e.card });
  const refund = id => req('POST', `/api/payments/${encodeURIComponent(id)}/refund`, {});
  const pick = e => ({ id: e.id, ts: e.ts, day: e.day, amount: e.amount, terminalId: e.terminalId, member: e.member, card: e.card });
  const bulk = events => req('POST', '/api/payments/bulk', { events: events.map(pick), refunded: events.filter(e => e.refunded).map(e => e.id) });

  let stateTimer = null;
  function saveState(state) {
    if (!session || !online) return;
    clearTimeout(stateTimer);
    stateTimer = setTimeout(() => req('PUT', '/api/me/state', { state }).catch(() => {}), 1200);
  }

  /* ---------- Уведомления: поток в открытое приложение ---------- */
  function closeStream() { clearTimeout(streamRetry); if (stream) stream.close(); stream = null; }
  async function openStream(onNote, onEvent = () => {}) {
    closeStream();
    if (!session || !online || !window.EventSource) return;
    try {
      const { ticket } = await req('POST', '/api/stream/ticket', {});
      stream = new EventSource(`${base}/api/stream?ticket=${encodeURIComponent(ticket)}`);
      stream.addEventListener('notification', ev => { try { onNote(JSON.parse(ev.data)); } catch {} });
      stream.addEventListener('leaderboard', () => onEvent('leaderboard'));  // кто-то заплатил — рейтинг изменился
      // Билет одноразовый: при обрыве берём новый.
      stream.onerror = () => { closeStream(); streamRetry = setTimeout(() => openStream(onNote, onEvent), 5000); };
    } catch { streamRetry = setTimeout(() => openStream(onNote, onEvent), 15000); }
  }

  /* ---------- Web Push: уведомления, когда приложение закрыто ---------- */
  async function enablePush() {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported';
    const perm = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (perm !== 'granted') return perm;
    try {
      const reg = await navigator.serviceWorker.ready;
      if (!reg.pushManager) return 'granted';
      const { publicKey } = await req('GET', '/api/push/key');
      const key = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      await req('POST', '/api/push/subscribe', sub.toJSON());
      return 'subscribed';
    } catch { return 'granted'; }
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

  return {
    ready, get online() { return online; }, get session() { return session; }, get user() { return session?.user || null; },
    requestCode, verify, logout, me, sessions, deleteAccount, biometrics, sendPayment, refund, bulk, saveState,
    openStream, closeStream, enablePush, startGeo, stopGeo, sendGeo, setGeoConsent,
    catalog: () => req('GET', '/api/catalog'),
    leaderboard: () => req('GET', '/api/leaderboard'),
    mapStats: () => req('GET', '/api/map/stats'),
    setName: name => req('PATCH', '/api/me', { name }),
    notifications: () => req('GET', '/api/notifications'),
    testPush: () => req('POST', '/api/push/test', {})
  };
})();

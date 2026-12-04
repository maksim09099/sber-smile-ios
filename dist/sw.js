/* Service Worker: прототип открывается и без сети (например, на защите с плохим Wi-Fi).
 * Стратегия «сначала сеть»: онлайн всегда свежие файлы, офлайн — последняя сохранённая версия.
 * Запросы к /api не кэшируются. */
const CACHE = 'smilepay-v26';
const CORE = ['./', 'index.html', 'style.css', 'smile.css', 'bank.css', 'figma.css', 'polar.css', 'game.css', 'leaflet.css', 'leaflet.js', 'maplibre-gl.css', 'maplibre-gl.js', 'streets.js',
  'pose-engine.js', 'face-login.js', 'registration.js', 'config.js', 'offers.js', 'rewards.js', 'features.js', 'api.js', 'screens.js', 'bank.js', 'mira-art.js', 'qr.js', 'game.js', 'app.js',
  'inter.woff', 'rubik.woff', 'biometric-face.webp', 'onboarding-money.webp', 'fonts/onest-cyrillic-400-normal.woff2', 'fonts/onest-cyrillic-500-normal.woff2', 'fonts/onest-cyrillic-700-normal.woff2', 'fonts/onest-latin-400-normal.woff2', 'fonts/onest-latin-500-normal.woff2', 'fonts/onest-latin-700-normal.woff2', 'iney.webp', 'manifest.webmanifest', 'icons/icon-192.png',
  'art/mascot-pay.svg', 'art/mascot-ice.svg', 'art/mascot-frozen.webp', 'art/badge-pioneer.webp', 'art/badge-bolt.webp', 'art/badge-coffee.webp', 'art/badge-podium.webp', 'art/badge-sparkle.webp', 'art/badge-party.webp'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(event.request, copy)); }
    return response;
  }).catch(() => caches.match(event.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
});

// Системный push от сервера: приходит, когда приложение закрыто или свёрнуто (открытое получает сообщения потоком).
self.addEventListener('push', event => {
  let n = {};
  try { n = event.data ? event.data.json() : {}; } catch {}
  event.waitUntil(self.registration.showNotification(n.title || 'Сбер Улыбка', {
    body: n.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'smile-' + (n.id || Date.now()), data: { url: n.url || '#home' }
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '#home', self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list.find(w => w.url.startsWith(self.registration.scope) && 'focus' in w);
    if (c) { for (const w of list) w.postMessage({ type: 'open', url: event.notification.data?.url || '#home' }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});

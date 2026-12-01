/* Service Worker: прототип открывается и без сети (например, на защите с плохим Wi-Fi).
 * Стратегия «сначала сеть»: онлайн всегда свежие файлы, офлайн — последняя сохранённая версия.
 * Запросы к /api не кэшируются. */
const CACHE = 'smilepay-v4';
const CORE = ['./', 'index.html', 'style.css', 'smile.css', 'bank.css', 'figma.css', 'polar.css', 'leaflet.css', 'leaflet.js', 'streets.js',
  'pose-engine.js', 'face-login.js', 'registration.js', 'offers.js', 'features.js', 'screens.js', 'bank.js', 'app.js',
  'inter.woff', 'rubik.woff', 'biometric-face.webp', 'onboarding-money.webp', 'fonts/onest-cyrillic-400-normal.woff2', 'fonts/onest-cyrillic-500-normal.woff2', 'fonts/onest-cyrillic-700-normal.woff2', 'fonts/onest-latin-400-normal.woff2', 'fonts/onest-latin-500-normal.woff2', 'fonts/onest-latin-700-normal.woff2', 'iney.webp', 'manifest.webmanifest', 'icons/icon-192.png'];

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

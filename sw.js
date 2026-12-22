const cachePrefix = 'mokeys-restaurant-';
const currentCache = cachePrefix + '3';
const files = [
  './', './index.html', './app.js', './game.js', './scene.js', './rewarded-ads.js',
  './banner-ads.js', './i18n.js',
  './styles.css', './manifest.webmanifest', './assets/three.module.js', './assets/three.core.js',
  './assets/bricolage.woff2', './assets/dm-sans.woff2', './assets/food.webp',
  './assets/icon-192.png', './assets/icon-512.png', './assets/mokeys-logo.webp',
  ...['en', 'zh-Hans', 'hi', 'es', 'ar', 'fr', 'pt-BR'].map((locale) => './assets/locale-' + locale + '.js'),
  ...[0, 1, 2, 3, 4].map((level) => './assets/restaurant-' + level + '.webp'),
];
const urls = new Set(files.map((file) => new URL(file, self.registration.scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(currentCache).then((cache) => cache.addAll(files)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith(cachePrefix) && key !== currentCache)
      .map((key) => caches.delete(key)),
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !urls.has(event.request.url)) return;
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(currentCache);
    return (await cache.match(event.request)) ?? Response.error();
  }));
});

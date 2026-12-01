const CACHE = 'ovro-v3';
const APP_SHELL = [
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
];

async function cacheResponse(cache, url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Unable to cache ${url}`);
  await cache.put(url, response.clone());
  return response;
}

async function precacheApp() {
  const cache = await caches.open(CACHE);
  const indexResponse = await cacheResponse(cache, '/');
  const html = await indexResponse.text();
  const buildAssets = Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g), (match) => match[1]);
  const urls = [...new Set([...APP_SHELL, ...buildAssets])];

  await Promise.all(urls.map(async (url) => {
    const response = await cacheResponse(cache, url);
    if (!url.endsWith('.css')) return;

    // Vite emits hashed font URLs inside the stylesheet. Cache those too so
    // Bangla type remains available on the very first offline launch.
    const css = await response.text();
    const fontUrls = Array.from(css.matchAll(/url\((?:'|")?(\/assets\/[^)'"\s]+)(?:'|")?\)/g), (match) => match[1]);
    await Promise.all([...new Set(fontUrls)].map((fontUrl) => cacheResponse(cache, fontUrl)));
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheApp().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put('/', copy));
          return response;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
      }
      return response;
    })),
  );
});

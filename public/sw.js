const CACHE_VERSION = 'pillpal-v1';
const PRECACHE_URLS = [
  '/',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-512-maskable.png',
];
const BYPASS_PREFIXES = ['/api/scan', '/api/scan-multi', '/api/chat'];
const FONT_EXT_RE = /\.(?:woff2?|ttf|otf)$/i;

function classifyRequest(request) {
  if (request.method !== 'GET') return 'bypass';
  if (request.headers && request.headers.has('Authorization')) return 'bypass';

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return 'bypass';

  const pathname = url.pathname;
  for (const prefix of BYPASS_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(prefix + '/')) {
      return 'bypass';
    }
  }

  if (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/icons/') ||
    FONT_EXT_RE.test(pathname)
  ) {
    return 'cache-first';
  }

  if (request.mode === 'navigate') {
    return 'network-first';
  }

  if (pathname.startsWith('/api/medicines/')) {
    return 'stale-while-revalidate';
  }

  return 'bypass';
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const strategy = classifyRequest(event.request);
  if (strategy === 'bypass') return;

  if (strategy === 'cache-first') {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  if (strategy === 'network-first') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(event.request).then((cached) => cached || caches.match('/'))
        )
    );
    return;
  }

  if (strategy === 'stale-while-revalidate') {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const networkPromise = fetch(event.request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
});

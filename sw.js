const CACHE_PREFIX = 'chiaogoo-workspace-';
const CACHE_NAME = `${CACHE_PREFIX}v12`;
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/css/style.css',
  '/manifest.json',
  '/img/tlkc-logo-192.png',
  '/img/tlkc-logo-512.png',
  '/js/apiQuery.js',
  '/js/basket/basket.js',
  '/js/basket/basketStorage.js',
  '/js/catalogue/data.js',
  '/js/checkout/shopify.js',
  '/js/compatibility/compatibility.js',
  '/js/compatibility/compatibilityFormatting.js',
  '/js/constants.js',
  '/js/main.js',
  '/js/state.js',
  '/js/ui/accessories.js',
  '/js/ui/cables.js',
  '/js/ui/compatibilityModal.js',
  '/js/ui/installPrompt.js',
  '/js/ui/tips.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache.startsWith(CACHE_PREFIX) && cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      ).then(() => self.clients.claim());
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'GET_CACHE_VERSION' && event.ports[0]) {
    event.ports[0].postMessage(CACHE_NAME.slice(CACHE_PREFIX.length));
  }
});

function isAppAsset(request) {
  if (request.method !== 'GET') return false;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;

  return url.pathname === '/' ||
    /^\/(?:index\.html|css\/style\.css|manifest\.json)$/.test(url.pathname) ||
    /^\/(?:js\/.*\.js|img\/.*\.(?:png|svg))$/.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  if (!isAppAsset(event.request)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedResponse = await cache.match(event.request);
      if (cachedResponse) {
        return cachedResponse;
      }

      try {
        const networkResponse = await fetch(event.request);
        if (networkResponse && networkResponse.status === 200 && networkResponse.type !== 'opaque') {
          await cache.put(event.request, networkResponse.clone());
        }
        return networkResponse;
      } catch {
        if (event.request.mode === 'navigate') {
          return cache.match('/index.html');
        }
        return Response.error();
      }
    })()
  );
});

// v2: v1 answered every visit from its first copy, so a returning visitor never got a newer page or
// newer data. The page and the data now come from the network first; the copy is for offline use.
const CACHE_PREFIX = 'urban-farm-year-';
const CACHE_NAME = `${CACHE_PREFIX}v2`;
const BASE = '/urban-farm-year/';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(
          [
            BASE,
            `${BASE}data/v1/crops.json`,
            `${BASE}data/v1/locations.json`,
            `${BASE}data/v1/garden-data.meta.json`,
          ].map((url) => new Request(url, { cache: 'reload' })),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      // Other apps on this address keep their own caches.
      .then((keys) => keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME))
      .then(async (oldKeys) => {
        await Promise.all(oldKeys.map((key) => caches.delete(key)));
        await self.clients.claim();
        if (oldKeys.length > 0) {
          // An open page still runs the old code, whose files are gone now.
          // Not awaited: the reload itself waits for this worker.
          const pages = await self.clients.matchAll({ type: 'window' });
          pages.forEach((page) => {
            page.navigate(page.url).catch(() => undefined);
          });
        }
      }),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }
  const isPage = request.mode === 'navigate';
  if (isPage || url.pathname.startsWith(`${BASE}data/`)) {
    const key = isPage ? BASE : request;
    event.respondWith(fetchAndKeep(request, key).catch(() => caches.match(key)));
    return;
  }
  event.respondWith(
    caches.match(request).then((cached) => cached || fetchAndKeep(request, request)),
  );
});

async function fetchAndKeep(request, key) {
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    void caches.open(CACHE_NAME).then((cache) => cache.put(key, copy));
  }
  return response;
}

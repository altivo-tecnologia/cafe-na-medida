// VERSION e ASSETS são gerados a partir da saída estática do Astro.
declare const VERSION: string;
declare const ASSETS: string[];
if (!(self instanceof ServiceWorkerGlobalScope)) throw new Error('Service worker inválido');
const worker: ServiceWorkerGlobalScope = self;
const scope = worker.registration.scope;
const prefix = 'cafe-na-medida:' + scope + ':';
const cacheName = prefix + VERSION;
const urls = new Set(ASSETS.map((path) => new URL(path, scope).href));

worker.addEventListener('install', (event) => {
  // Só instale uma versão completa. A anterior atende as abas abertas até serem fechadas.
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll([...urls].map((url) => new Request(url, { cache: 'reload' })));
    })(),
  );
});

worker.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(prefix) && key !== cacheName)
          .map((key) => caches.delete(key)),
      );
      await worker.clients.claim();
    })(),
  );
});

worker.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // ?metodo e a versão do favicon não alteram o arquivo estático.
  url.search = '';
  url.hash = '';
  if (request.mode === 'navigate') {
    url.pathname = url.pathname.replace(/\/index\.html$/, '/');
    if (!url.pathname.endsWith('/')) url.pathname += '/';
  }
  if (!urls.has(url.href)) return;
  event.respondWith(
    (async () => {
      const response = await caches.match(url.href, { cacheName });
      return response ?? fetch(request);
    })(),
  );
});

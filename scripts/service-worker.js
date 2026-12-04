const version = "CACHE_VERSION";
const prefix = 'sre-bruce-app-v1:' + self.registration.scope + ':';
const cacheName = prefix + version;
const assets = ['ASSETS'];
const runtime = ['RUNTIME'];
const base = new URL(self.registration.scope);
const runtimePaths = new Set(runtime.map((asset) => new URL(asset,base).pathname));
const paths = new Set(assets.map((asset) => new URL(asset,base).pathname));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(assets)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith(prefix) && key !== cacheName).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
  if (request.mode === 'navigate' && (url.pathname === base.pathname || url.pathname === base.pathname + 'index.html')) {
    event.respondWith(fetch(request).catch(async () => (await caches.open(cacheName)).match('./index.html')));
  } else if (runtimePaths.has(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      const existing = await cache.match(request);
      if (existing) return existing;
      const response = await fetch(request);
      if (response.ok) await cache.put(request,response.clone());
      return response;
    })());
  } else if (paths.has(url.pathname)) {
    event.respondWith(fetch(request).catch(async () => (await caches.open(cacheName)).match(request, {ignoreSearch:true})));
  }
});

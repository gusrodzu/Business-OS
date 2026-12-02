/* Business OS — cache only public application shell; never cache ERP/API responses. */
const SHELL_CACHE = 'business-os-shell-v3';
const ASSETS_CACHE = 'business-os-assets-v3';
const PREFIX = 'business-os-';
const SHELL_FILES = ['/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_FILES)).catch(() => {}));
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys
      .filter((key) => key.startsWith(PREFIX) && ![SHELL_CACHE, ASSETS_CACHE].includes(key))
      .map((key) => caches.delete(key)))),
  );
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, {cache: 'no-cache'}).then(async (response) => {
        if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
          try {
            const publicShell = response.clone();
            const cache = await caches.open(SHELL_CACHE);
            await cache.put('/index.html', publicShell);
          } catch {
            // A full device cache must never interrupt an otherwise successful request.
          }
        }
        return response;
      }).catch(async () => (await caches.match('/index.html')) || Response.error()),
    );
    return;
  }
  // Vite hashes CSS and JS in /assets/. Only those immutable public bundles are cached.
  if (!url.pathname.startsWith('/assets/') || !/\.(?:js|css)$/.test(url.pathname)) return;
  event.respondWith(caches.open(ASSETS_CACHE).then(async (cache) => {
    const cached = await cache.match(request).catch(() => null);
    if (cached) return cached;
    const response = await fetch(request);
    const mime = response.headers.get('content-type') || '';
    const valid = url.pathname.endsWith('.css') ? /text\/css/i.test(mime) : /(?:java|ecma)script/i.test(mime);
    if (response.ok && !valid) return new Response('Asset unavailable', {status: 404, headers: {'Cache-Control': 'no-store'}});
    if (response.ok && response.type === 'basic' && valid) {
      try { await cache.put(request, response.clone()); } catch { /* Cache quota must not block loading. */ }
    }
    return response;
  }).catch(() => fetch(request, {cache: 'no-cache'})));
});

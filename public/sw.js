// Sport Lab's server supplies shellVersion and shellFiles for this release.
const prefix = 'sport-lab-shell-';
const shellCache = prefix + shellVersion;
const assets = new Set(shellFiles);

self.addEventListener('install', event => {
  const requests = shellFiles.map(path => new Request(path, { cache: 'reload', redirect: 'error' }));
  event.waitUntil(caches.open(shellCache).then(cache => cache.addAll(requests)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const versions = await caches.keys();
    await Promise.all(versions.filter(name => name.startsWith(prefix) && name !== shellCache).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  if (!assets.has(path)) return;
  event.respondWith((async () => {
    const cache = await caches.open(shellCache);
    return await cache.match(path) ?? fetch(request);
  })());
});

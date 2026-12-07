/**
 * LEGENDS OF KAI-JAX — BROWSER OFFLINE SHELL
 *
 * Network-first: a previous cached index.html or script must not silently
 * replace the installed/redeployed frontend when the current origin responds.
 *
 * Native Android/iOS Capacitor builds serve assets from the packaged app.
 * The native runtime should retire this site's old shell registration rather
 * than install a service worker (see offlineModeSystem.ts).
 */
const CACHE = 'kai-jax-shell-v3';
const CACHE_PREFIX = 'kai-jax-shell-v';
const SHELL_PATHS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/privacy.html',
  '/terms.html',
];

function cacheable(request, response) {
  if (request.method !== 'GET' || !response || response.status !== 200) return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  // Native bundles already contain models. Never duplicate large game assets.
  if (/\.(?:glb|gltf|wasm|ktx2?|mp4|mov|mp3|ogg|wav|zip)(?:$|\?)/i.test(url.pathname)) return false;
  const destination = request.destination || '';
  return SHELL_PATHS.includes(url.pathname)
    || ['document', 'script', 'style', 'font', 'manifest'].includes(destination);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async cache => {
      await Promise.all(SHELL_PATHS.map(async path => {
        try {
          await cache.add(path);
        } catch (error) {
          console.warn('[Kai-Jax SW] Optional shell asset unavailable', path, error);
        }
      }));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    // Never erase unrelated apps' origin caches or game progress storage.
    await Promise.all(names.filter(name =>
      name.startsWith(CACHE_PREFIX) && name !== CACHE
    ).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  if (/\.(?:glb|gltf|wasm|ktx2?|mp4|mov|mp3|ogg|wav|zip)(?:$|\?)/i.test(new URL(request.url).pathname)) return;

  event.respondWith((async () => {
    try {
      // A cache-first policy can continue to serve an older app after an
      // update, even when newer packaged/live content is available.
      const response = await fetch(request, { cache: 'no-store' });
      if (cacheable(request, response)) {
        const copy = response.clone();
        event.waitUntil(
          caches.open(CACHE).then(cache => cache.put(request, copy))
            .catch(error => console.warn('[Kai-Jax SW] Cache refresh failed', error))
        );
      }
      return response;
    } catch (error) {
      // Offline fallback is explicit; it must never masquerade as fresh data.
      const saved = await caches.match(request);
      if (saved) {
        console.warn('[Kai-Jax SW] Offline cached response:', request.url);
        return saved;
      }
      if (request.mode === 'navigate' || request.destination === 'document') {
        const shell = await caches.match('/index.html');
        if (shell) {
          console.warn('[Kai-Jax SW] Offline document shell fallback:', request.url);
          return shell;
        }
      }
      throw error;
    }
  })());
});

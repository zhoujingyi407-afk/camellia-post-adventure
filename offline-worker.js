const PREFIX = 'camellia-offline-';
const CACHE = PREFIX + 'characters-v3-787d932016';
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./offline.js",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./assets/banyan.png",
  "./assets/chacha.png",
  "./assets/citrus.png",
  "./assets/index-CXC4EjqR.css",
  "./assets/index-characters-787d932016.js",
  "./assets/petal.png",
  "./assets/tower-short.png",
  "./assets/tower-tall.png"
];
const absolute = value => new URL(value, self.registration.scope).href;
const GAME_FILES = new Set(FILES.map(absolute));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      const responses = await Promise.all(FILES.map(async file => {
        const url = absolute(file);
        const response = await fetch(url, { cache: 'reload', redirect: 'error' });
        if (!response.ok) throw new Error('Unable to cache ' + file);
        if (file === './' || file === './index.html') {
          const page = await response.clone().text();
          if (!page.includes('index-characters-787d932016.js')) throw new Error('Unexpected page');
        } else if (file.endsWith('.png') && !/^image\/png(?:;|$)/i.test(response.headers.get('content-type') || '')) {
          throw new Error('Unexpected PNG response for ' + file);
        } else if ((response.headers.get('content-type') || '').includes('text/html')) {
          throw new Error('Unexpected HTML for ' + file);
        }
        return [url, response];
      }));
      await Promise.all(responses.map(([url, response]) => cache.put(url, response)));
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const address = url.origin + url.pathname;
  if (!GAME_FILES.has(address)) return;

  if (event.request.mode === 'navigate') {
    if (address !== absolute('./') && address !== absolute('./index.html')) return;
    // Return the live response when reachable, including any sign-in prompt.
    event.respondWith(fetch(event.request, { cache: 'no-store' }).catch(async () =>
      (await (await caches.open(CACHE)).match(address)) ?? Response.error()));
  } else if (url.searchParams.has('retry')) {
    event.respondWith(fetch(event.request, { cache: 'reload' }).then(response => {
      if (!response.ok) throw new Error('Image retry failed: ' + response.status);
      return response;
    }));
  } else {
    event.respondWith((async () =>
      (await (await caches.open(CACHE)).match(address)) ?? fetch(event.request))());
  }
});

// Offline cache (docs/ARCHITECTURE.md section 11.5). Registered by js/app/main.js on http(s) only, never for a file.
// The game is a fixed set of files: fetch them all once, then serve from the cache. The cache name carries the version
// and a hash of those files, written by `node tools/check.js --stamp`, so no change can be left behind.
'use strict';
const CACHE = 'postown-2.0.1-c1759767';
const EXTRA = ['manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'icons/icon-maskable-512.png'];

async function get(url) {
  const response = await fetch(url, { cache: 'reload' });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

// the page itself says which scripts and styles it needs
async function fill() {
  const cache = await caches.open(CACHE);
  const page = await get('index.html');
  const text = await page.clone().text();
  const assets = [...text.matchAll(/(?:src|href)="([^"#?:]+\.(?:js|css|png|svg|webmanifest))"/g)].map(m => m[1]);
  await cache.put('index.html', page);
  await Promise.all([...new Set([...assets, ...EXTRA])].map(async url => cache.put(url, await get(url))));
}

self.addEventListener('install', event => {
  event.waitUntil(fill().then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names.filter(n => n.startsWith('postown-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function answer(request) {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  const home = request.mode === 'navigate' && /(\/|\/index\.html)$/.test(url.pathname);
  const kept = await cache.match(home ? 'index.html' : request, { ignoreSearch: true });
  return kept || fetch(request);
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(answer(request));
});

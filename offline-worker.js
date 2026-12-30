// MAKES THE APP WORK WITHOUT INTERNET.
// The browser runs this file in the background. It keeps a copy of the
// app's files on the phone. Your numbers are not in here (see storage.js).
//
// offline-plugin.js fills in the two values below each time the site is built.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const CACHE = 'budget-2027-' + VERSION;

// First visit, or a new version: save a copy of every file.
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))),
  );
});

// Then delete the copies from older versions.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('budget-2027-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

async function savedCopy(request) {
  const cache = await caches.open(CACHE);
  return cache.match(request, { ignoreSearch: true, ignoreVary: true });
}

// Opening the app: get the newest page, but use the saved one
// if there is no internet or it takes longer than 3 seconds.
async function openPage(request) {
  const saved = await savedCopy('./');
  if (!saved) return fetch(request);

  const newest = fetch(request).then((response) => (response.ok ? response : saved)).catch(() => saved);
  const tooSlow = new Promise((resolve) => { setTimeout(() => resolve(saved), 3000); });
  return Promise.race([newest, tooSlow]);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') event.respondWith(openPage(request));
  else event.respondWith(savedCopy(request).then((saved) => saved || fetch(request)));
});

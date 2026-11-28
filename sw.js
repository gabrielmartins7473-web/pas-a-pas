// Service worker : garde l'appli en mémoire pour qu'elle marche sans connexion.
// Changer VERSION à chaque mise en ligne d'une nouvelle version.

const VERSION = 'pas-a-pas-v1.1.0';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './js/main.js',
  './js/store.js',
  './js/dates.js',
  './js/rules.js',
  './js/seances.js',
  './js/player.js',
  './js/ui.js',
  './js/charts.js',
  './js/screens/accueil.js',
  './js/screens/seances.js',
  './js/screens/missions.js',
  './js/screens/progres.js',
  './js/screens/reglages.js',
  './js/screens/sante.js',
  './js/screens/onboarding.js',
  './js/screens/installation.js',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

const DEV = ['localhost', '127.0.0.1'].includes(self.location.hostname);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // En développement : toujours la dernière version, le cache sert de secours.
  if (DEV) {
    event.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }

  if (req.mode === 'navigate') {
    // Seule la page de l'appli sort du cache ; les autres pages (ex. tests) passent par le réseau.
    const scopePath = new URL(self.registration.scope).pathname;
    const isApp = url.pathname === scopePath || url.pathname === `${scopePath}index.html`;
    event.respondWith(isApp
      ? caches.match('./index.html').then((cached) => cached || fetch(req))
      : fetch(req).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => cached || fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    })),
  );
});

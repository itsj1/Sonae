// Service worker : met en cache l'interface pour un démarrage instantané et hors ligne.
// Les appels à YouTube Music, au proxy et à LRCLIB ne sont jamais mis en cache.

const VERSION = 'metroweb-v1';
const SHELL = [
  './',
  'index.html',
  'styles.css',
  'config.js',
  'manifest.webmanifest',
  'js/app.js',
  'js/api.js',
  'js/player.js',
  'js/store.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
const IMG_CACHE = 'metroweb-img';
const IMG_MAX = 300;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== IMG_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Interface : réseau d'abord (pour recevoir les mises à jour), cache en secours.
  if (url.origin === location.origin) {
    e.respondWith(
      // no-cache : on revalide auprès du serveur au lieu de prendre la copie gardée 10 minutes.
      fetch(req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' }))
        .then((res) => {
          if (res.ok) caches.open(VERSION).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))),
    );
    return;
  }

  // Pochettes : cache d'abord, taille limitée.
  // (Les requêtes CORS — lecture de la couleur d'accent — passent directement au réseau.)
  if (req.mode === 'no-cors' && /(googleusercontent\.com|ytimg\.com)$/.test(url.hostname)) {
    e.respondWith(
      caches.open(IMG_CACHE).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') {
          await c.put(req, res.clone());
          const keys = await c.keys();
          for (const k of keys.slice(0, Math.max(0, keys.length - IMG_MAX))) c.delete(k);
        }
        return res;
      }),
    );
  }
});

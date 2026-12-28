// Généré au build à partir de outils/sw-modele.js. Ne pas modifier à la main.
const PREFIXE = 'neon-ascension-';
const CACHE = PREFIXE + '__CLE__';
const FICHIERS = __FICHIERS__;

self.addEventListener('install', (e) => {
  const demandes = FICHIERS.map((f) => new Request(f, { cache: 'reload' }));
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(demandes)));
});

self.addEventListener('activate', (e) => {
  const anciens = (cles) => cles.filter((c) => c.startsWith(PREFIXE) && c !== CACHE);
  e.waitUntil(
    caches
      .keys()
      .then((cles) => Promise.all(anciens(cles).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

// La nouvelle version n'est activée que si le joueur touche « Mettre à jour ».
self.addEventListener('message', (e) => {
  if (e.data === 'active') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('/version.json')) return;
  const demande = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(
    caches
      .open(CACHE)
      .then((c) => c.match(demande))
      .then((r) => r ?? fetch(e.request)),
  );
});

// Hors ligne : tout est mis en cache à la première visite, puis servi depuis le cache.
// Une nouvelle version est téléchargée en arrière-plan et apparaît à l'ouverture suivante.
const CACHE = 'ubac-v1';
const FICHIERS = ['./', 'jeu.js', 'jeu.css', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())
));

// Le domaine est partagé avec d'autres jeux : ne supprimer que les caches d'UBAC.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('ubac-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/canopee/')) return; // Canopée a son propre service
  const cle = e.request.mode === 'navigate' ? './' : e.request;
  const reseau = async c => {
    const r = await fetch(e.request.mode === 'navigate' ? './' : e.request, { cache: 'no-cache' });
    if (r.ok) await c.put(cle, r.clone());
    return r;
  };
  e.respondWith(caches.open(CACHE).then(async c => {
    const garde = await c.match(cle);
    if (!garde) return reseau(c);
    e.waitUntil(reseau(c).catch(() => {}));
    return garde;
  }));
});

// Offline cache aplikace. Při změně souborů zvyš verzi.
const CACHE = 'touran-v13';
const SHELL = ['./', './index.html', './app.js', './app.css', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './car.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && /^(kniha-auta|touran)-v/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/kniha-auta\/superb\//.test(u.pathname)) return; // jiné auto má vlastní service worker // Google API a fonty jdou přímo
  // network-first, ať se nová verze z GitHubu projeví hned; offline z cache
  e.respondWith(
    fetch(e.request, {cache: 'no-cache'}).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});

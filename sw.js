// Offline cache aplikace. PĹ™i zmÄ›nÄ› souborĹŻ zvyĹˇ verzi.
const CACHE = 'touran-v30';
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
  if (/\/kniha-auta\/superb\//.test(u.pathname)) return; // jinĂ© auto mĂˇ vlastnĂ­ service worker // Google API a fonty jdou pĹ™Ă­mo
  // network-first, aĹĄ se novĂˇ verze z GitHubu projevĂ­ hned; offline z cache
  e.respondWith(
    fetch(e.request, {cache: 'no-cache'}).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});

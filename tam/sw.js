// Sipariş Takip (tam sürüm) service worker: ekranı telefonda saklar, böylece hızlı ve internetsiz de açılır.
// Bu sürümü güncellerseniz numarayı bir artırın (t2, t3...).
const VERSION = 't1';
const SHELL = `tam-${VERSION}`;
const SHELL_FILES = ['./', './index.html', './manifest.json', '../upload-a94399712a141781.png', '../upload-5137a558b94bd9b3.png',
  '../upload-ea6265d92e0eb014.png', '../upload-f427211dbd429ecf.png', '../upload-9c4c2275d125f07a.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Yalnızca bu sürümün eski kopyalarını siler; ana adresteki uygulamanın kayıtlarına dokunmaz.
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('tam-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Sipariş verisi (Apps Script'e giden POST istekleri) hiç önbelleğe alınmaz.
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const kaydet = r => { if (r && r.ok) { const kopya = r.clone(); caches.open(SHELL).then(c => c.put(e.request, kopya)); } return r; };
  if (e.request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) {
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(kaydet)
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(kaydet).catch(() => hit);
    return hit || net;
  }));
});

// Sipariş Takip service worker: uygulama ekranını telefonda saklar, böylece hızlı ve internetsiz de açılır.
// Uygulamayı güncellediğinizde bu numarayı bir artırın (v2, v3...), telefonlar yeni sürümü alır.
const VERSION = 'v1';
const SHELL = `shell-${VERSION}`;
const SHELL_FILES = ['./', './index.html', './manifest.json', './upload-a94399712a141781.png', './upload-5137a558b94bd9b3.png',
  './upload-ea6265d92e0eb014.png', './upload-f427211dbd429ecf.png', './upload-9c4c2275d125f07a.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k !== SHELL).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Sipariş verisi (Apps Script'e giden POST istekleri) hiç önbelleğe alınmaz; uygulama son veriyi kendisi saklar.
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Ekran dosyaları: önce telefondaki kopya (hızlı açılış), arkada internetten güncelle.
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(r => {
      if (r.ok) { const kopya = r.clone(); caches.open(SHELL).then(c => c.put(e.request, kopya)); }
      return r;
    }).catch(() => hit || caches.match('./index.html'));
    return hit || net;
  }));
});

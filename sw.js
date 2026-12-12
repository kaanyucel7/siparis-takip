// Sipariş Takip service worker: uygulama ekranını telefonda saklar, böylece hızlı ve internetsiz de açılır.
// Uygulamayı güncellediğinizde bu numarayı bir artırın (v3, v4...), telefonlar yeni sürümü ilk açılışta alır.
const VERSION = 'v3';
const SHELL = `shell-${VERSION}`;
const SHELL_FILES = ['./', './index.html', './manifest.json', './upload-a94399712a141781.png', './upload-5137a558b94bd9b3.png',
  './upload-ea6265d92e0eb014.png', './upload-f427211dbd429ecf.png', './upload-9c4c2275d125f07a.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => {
    const eskiler = keys.filter(k => k !== SHELL);
    // Eski sürüm (v2) önce telefondaki kopyayı gösterdiği için açık ekran eski kalır; onu bir kez yeniler.
    const eskiAcik = eskiler.some(k => k === 'shell-v2');
    return Promise.all(eskiler.map(k => caches.delete(k)))
      .then(() => self.clients.claim())
      .then(() => eskiAcik ? self.clients.matchAll({ type: 'window' }).then(cs => Promise.all(cs.map(c => c.navigate ? c.navigate(c.url).catch(() => {}) : null))) : null);
  }));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Sipariş verisi (Apps Script'e giden POST istekleri) hiç önbelleğe alınmaz; uygulama son veriyi kendisi saklar.
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const kaydet = r => { if (r && r.ok) { const kopya = r.clone(); caches.open(SHELL).then(c => c.put(e.request, kopya)); } return r; };
  // Uygulama sayfası: önce internetten en yeni sürüm, internet yoksa telefondaki kopya.
  if (e.request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) {
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(kaydet)
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html').then(h => h || caches.match('./')))));
    return;
  }
  // Simgeler ve diğer dosyalar: önce telefondaki kopya (hızlı), arkada internetten güncelle.
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(kaydet).catch(() => hit);
    return hit || net;
  }));
});

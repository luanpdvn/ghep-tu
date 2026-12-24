// Lưu toàn bộ app vào máy để chạy không cần mạng.
// Mỗi lần sửa app và đưa lên lại, tăng số phiên bản này và số BAN trong js/app.js để iPhone nhận bản mới.
const BAN = 'ghep-tu-10';
const FILE = [
  './index.html', './app.css', './manifest.webmanifest',
  './js/app.js', './js/hoc.js', './js/tu-vung.js', './js/cap-do.js', './js/ngu-phap.js', './js/dong-tu.js', './js/luyen-thi.js', './js/am-thanh.js', './js/phao-giay.js',
  './du-lieu/tu-1.js', './du-lieu/tu-2.js', './du-lieu/tu-3.js', './du-lieu/tu-4.js',
  './du-lieu/tu-5.js', './du-lieu/tu-6.js', './du-lieu/tu-7.js', './du-lieu/tu-8.js',
  './du-lieu/cau.js', './du-lieu/cong-thuc.js', './du-lieu/dong-tu.js',
  './anh/icon-180.png', './anh/icon-192.png', './anh/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(BAN).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' }))))
    // Bản 1 đến 3 chưa có nút cập nhật nên cho chuyển thẳng sang bản mới.
    .then(() => caches.keys())
    .then(ds => { if (ds.some(k => /^ghep-tu-[123]$/.test(k))) return self.skipWaiting(); }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ds => Promise.all(ds.filter(k => k.startsWith('ghep-tu-') && k !== BAN).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'dung-ban-moi') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(BAN).then(async c =>
    (await c.match(e.request.mode === 'navigate' ? './index.html' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});

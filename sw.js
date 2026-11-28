// Service worker: lưu trang và ảnh để xem offline. Ưu tiên bản đã lưu, có mạng thì cập nhật nền.
const CACHE = 'taxua-offline'; // v3: cẩm nang chuyển sang cam-nang.html, trang ảnh là index.html
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'index.html', 'cam-nang.html', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // ảnh gốc trên GitHub Releases (mỗi ảnh ~10–14 MB) và bản xem 1600px: không lưu vào máy, để trình duyệt tải thẳng
  if (/(^|\.)github\.com$|githubusercontent\.com$/.test(u.hostname) || u.pathname.includes('/drive-anh-xem/vua/')) return;
  const isPage = e.request.mode === 'navigate' || /index\.html$|cam-nang\.html$|\/$/.test(u.pathname);
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const get = () => fetch(e.request).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(e.request, r.clone()).catch(() => {}); return r; });
    // mạng chập chờn hoặc iPhone huỷ yêu cầu khi tải nhiều ảnh cùng lúc: thử lại 1 lần, rồi mới dùng bản lưu
    const net = get().catch(() => new Promise(ok => setTimeout(ok, 600)).then(get)).catch(() => hit || Response.error());
    // trang chính: lấy mạng trước để luôn có bản mới, mất mạng thì dùng bản lưu
    if (isPage) return net;
    return hit || net;
  }));
});

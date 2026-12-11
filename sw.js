// 画像と音をこの端末にしまっておく(2回目からは、増えた物・変わった物だけ読み込む)。
// 変わった物は main.js が assets/manifest.json の目印(h)を前回と比べて、ここの入れ物から消してから読み込む。
const BOX = 'hta-assets-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !/\/assets\/.+\.(png|jpg|webp|mp3)$/.test(u.pathname)) return; // 画像と音だけ
  const key = u.origin + u.pathname;
  e.respondWith((async () => {
    const box = await caches.open(BOX);
    if (r.cache !== 'reload') { const hit = await box.match(key); if (hit) return hit; }
    const res = await fetch(r.url, { cache: r.cache === 'reload' ? 'reload' : 'default' });
    if (res.ok) box.put(key, res.clone()).catch(() => {});
    return res;
  })());
});

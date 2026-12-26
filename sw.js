/* 離線功能：有網路時一律拿最新檔案並更新快取，斷線或逾時才用快取。
   新增程式檔時，記得加進 FILES。 */
importScripts('js/version.js');
const CACHE = 'zhutu-' + VERSION, FONTS = 'zhutu-fonts', WAIT = 4000;
const FILES = ['./', 'manifest.json', 'css/app.css', 'vendor/three.min.js', 'vendor/barlow-500.woff2', 'vendor/barlow-600.woff2',
  'js/version.js', 'js/flip.js', 'js/geo.js', 'js/catalog.js', 'js/rules.js', 'js/templates.js', 'js/plan.js', 'js/cine.js', 'js/scene.js', 'js/view3d.js', 'js/bot.js', 'js/show.js', 'js/store.js', 'js/app.js', 'js/pwa.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('zhutu-') && k !== CACHE && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), root = self.registration.scope; if (q.method !== 'GET') return;
  if (u.host === 'fonts.gstatic.com') return e.respondWith(font(q));
  if (u.host === 'fonts.googleapis.com') return e.respondWith(fontCss(e, q));
  const path = u.origin + u.pathname; if (!path.startsWith(root)) return;
  let key = decodeURI(path.slice(root.length)); if (key === '' || key === 'index.html') key = './';
  if (FILES.includes(key)) e.respondWith(fresh(e, u, key));
});

async function fresh(e, u, key) {
  const c = await caches.open(CACHE), old = await c.match(key);
  const net = fetch(u.href, { cache: 'no-cache' }).then(async r => {
    if (!r.ok) return old || r;
    if (r.redirected) r = new Response(await r.blob(), { headers: r.headers }); // 網頁瀏覽不接受轉址過的回應
    await c.put(key, r.clone()); return r;
  });
  e.waitUntil(net.catch(() => { }));
  if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(ok, WAIT, old))]);
}
async function font(q) {
  const c = await caches.open(FONTS), old = await c.match(q); if (old) return old;
  const r = await fetch(q); if (r.ok) c.put(q, r.clone()); return r;
}
async function fontCss(e, q) {
  const c = await caches.open(FONTS), old = await c.match(q), net = fetch(q).then(r => { if (r.ok) c.put(q, r.clone()); return r; });
  if (!old) return net.catch(() => new Response('', { headers: { 'Content-Type': 'text/css' } })); // 沒有字型時改用系統字型
  e.waitUntil(net.catch(() => { })); return old;
}

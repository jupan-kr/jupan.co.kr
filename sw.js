/* 온라인 주판 오프라인 지원
   - 페이지(HTML): 인터넷이 되면 항상 새로 받고, 안 되면 저장된 것을 보여줌
   - 그림·아이콘·3D 라이브러리: 저장된 것을 먼저 쓰고 뒤에서 새로 받아 둠
   - 광고와 통계는 저장하지 않음 */
const VERSION = 'jupan-v1';
const CORE = [
  '/', '/index.html', '/guide.html', '/learn.html', '/worksheet.html', '/flash.html',
  '/complements.html', '/multiplication.html', '/division.html', '/mental-math.html',
  '/faq.html', '/history.html', '/about.html', '/privacy.html', '/contact.html',
  '/favicon.svg', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest'
];
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await Promise.all(CORE.map(u => c.add(u).catch(() => {})));
    try { await c.add(new Request(THREE_URL, { mode: 'no-cors' })); } catch (_) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const cacheable = sameOrigin || url.href === THREE_URL || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com');
  if (!cacheable) return; // 광고 등은 건드리지 않음

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        const c = await caches.open(VERSION); c.put(req, res.clone());
        return res;
      } catch (_) {
        const c = await caches.open(VERSION);
        return (await c.match(req, { ignoreSearch: true })) || (await c.match('/')) || Response.error();
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req, { ignoreSearch: url.pathname.endsWith('.png') });
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || Response.error();
  })());
});

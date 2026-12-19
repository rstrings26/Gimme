// Opens the app without internet, and shows notifications while it is closed.
const CACHE = 'gimme-2';
const FILES = ['/', '/style.css', '/app.js', '/art.js', '/lines.js', '/i18n.js', '/money.js', '/manifest.webmanifest', '/icons/192.png', '/icons/badge.png',
  '/fonts/baloo-bhaijaan-2-arabic-wght-normal.woff2', '/fonts/baloo-bhaijaan-2-latin-wght-normal.woff2', '/fonts/noto-nastaliq-urdu-arabic-wght-normal.woff2', '/fonts/shrikhand-latin-400-normal.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (/^gimme-\d/.test(k) && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));

// Newest from the internet first, the saved copy when there is none. Friends' private links are never saved.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || /^\/(api|c)\//.test(url.pathname)) return;
  const key = e.request.mode === 'navigate' ? '/' : url.pathname; if (!FILES.includes(key)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (key.startsWith('/fonts/')) { const hit = await cache.match(key); if (hit) return hit; }
    try { const res = await fetch(e.request, { signal: AbortSignal.timeout(6000) }); if (res.ok) e.waitUntil(cache.put(key, res.clone())); return res; }
    catch (err) { const hit = await cache.match(key); if (hit) return hit; throw err; }
  })());
});

const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
self.addEventListener('push', e => e.waitUntil((async () => {
  let n; try { n = e.data.json(); } catch { n = { title: 'Gimme', body: '', url: '/' }; }
  for (const c of await windows()) c.postMessage({ refresh: true });
  await self.registration.showNotification(n.title, { body: n.body, tag: n.tag, renotify: !!n.tag, lang: n.lang === 'ro' ? 'ur-Latn' : n.lang, dir: n.lang === 'ur' ? 'rtl' : 'ltr', icon: '/icons/192.png', badge: '/icons/badge.png', data: { url: n.url }, vibrate: [60, 60, 60, 60, 160] });
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = e.notification.data?.url || '/', open = (await windows()).find(c => !new URL(c.url).pathname.startsWith('/c/'));
    if (open) { open.postMessage({ go: url }); return open.focus(); }
    return self.clients.openWindow(url);
  })());
});
self.addEventListener('pushsubscriptionchange', e => e.waitUntil((async () => {
  const token = await (await (await caches.open('gimme-key')).match('/key'))?.text(); if (!token) return;
  const { key } = await (await fetch('/api/key')).json(), sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await fetch('/api/push', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ sub: sub.toJSON() }) });
})()));

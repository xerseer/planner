// Offline support: keep the app's own files cached; always try the network first so updates show up.
const CACHE = 'planner-v18';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/store.js', 'js/seed.js', 'js/firebase-config.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const KEEP = [CACHE, 'planner-rem'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
});

// Reminders while the app is closed (Android Chrome, installed app; the phone decides how often this runs)
const pad = (n) => String(n).padStart(2, '0');
const ds = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
async function checkNight() {
  const c = await caches.open('planner-rem');
  const r = await c.match('/rem.json'); if (!r) return;
  const j = await r.json(); if (!j.night) return;
  const now = new Date(), hm = pad(now.getHours()) + ':' + pad(now.getMinutes());
  if (hm < j.nightAt) return;
  const t = ds(now), tm = new Date(now); tm.setDate(tm.getDate() + 1);
  const key = j.user + ':night:' + t;
  const sr = await c.match('/rem-sent.json'); const sent = sr ? await sr.json() : {};
  if (sent[key]) return;
  sent[key] = Date.now(); await c.put('/rem-sent.json', new Response(JSON.stringify(sent)));
  const items = j.items.filter((x) => x.d === ds(tm));
  if (!items.length) return;
  await self.registration.showNotification(items.length === 1 ? 'Due tomorrow' : items.length + ' things due tomorrow', { body: items.slice(0, 5).map((x) => x.title).join('\n'), tag: 'night-' + t, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' });
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'planner-rem') e.waitUntil(checkNight()); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { for (const c of cs) { if ('focus' in c) return c.focus(); } return self.clients.openWindow('./#/dashboard'); }));
});

/* Fuely offline helper. Upload this once, in the same folder as index.html.
   It keeps a copy of the app on the phone so it opens with no signal.
   It never sees your fills and sends nothing anywhere. It doesn't need changing for new versions. */
const CACHE = 'fuely-app', APP = new URL('./', self.location).href;

// fetch the newest app; only keep it if it really is Fuely (not an error or a Wi-Fi sign-in page)
async function refresh() {
  const res = await fetch(APP, { cache: 'no-cache' });
  if (!res.ok || res.redirected) throw new Error('not available');
  const text = await res.clone().text();
  if (!text.includes("KEY='fuellog.v1'") || !text.trimEnd().endsWith('</html>')) throw new Error('not Fuely');
  await (await caches.open(CACHE)).put(APP, res);
}
self.addEventListener('install', e => e.waitUntil(refresh().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), page = u.origin + u.pathname;
  if (e.request.mode !== 'navigate' || (page !== APP && page !== APP + 'index.html')) return;
  const update = refresh().catch(() => {});
  e.waitUntil(update);
  e.respondWith(caches.open(CACHE).then(c => c.match(APP)).then(hit => hit || fetch(e.request)));
});

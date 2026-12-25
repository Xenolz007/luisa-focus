// Offline-Betrieb: Netz zuerst, sonst die zuletzt geladene Fassung. Gartenbilder kommen aus dem Speicher.
const KERN = 'luisa-focus-' + (self.__V__ || 'x'), BILD = 'luisa-focus-bild-' + (self.__VB__ || 'x');
async function hole(name, liste, pflicht) {
  const c = await caches.open(name);
  for (let i = 0; i < liste.length; i += 6) await Promise.all(liste.slice(i, i + 6).map(async (f) => {
    if (await c.match(f)) return;
    for (let n = 0; ; n++) try { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f + ' ' + r.status); return await c.put(f, r); } catch (e) { if (n >= 2) { if (pflicht) throw e; return; } await new Promise((r) => setTimeout(r, 600 * (n + 1))); }
  }));
}
self.addEventListener('install', (e) => e.waitUntil(hole(KERN, self.__FILES__ || ['./'], true).then(() => hole(BILD, self.__BILDER__ || [], false)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('luisa-focus') && x !== KERN && x !== BILD).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const merke = (name) => (r) => { if (r.ok) { const copy = r.clone(); caches.open(name).then((c) => c.put(e.request, copy)); } return r; };
  if (u.pathname.includes('/lerngarten/bild/')) return e.respondWith(caches.open(BILD).then((c) => c.match(e.request)).then((r) => r || fetch(e.request).then(merke(BILD))));
  e.respondWith(fetch(e.request).then(merke(KERN)).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});

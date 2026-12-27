// Offline-Betrieb: Dateien mit Prüfsumme im Namen und Gartenbilder kommen aus dem Speicher, alles andere aus dem Netz.
// Antwortet das Netz nicht oder hängt es, hilft die zuletzt geladene Fassung.
const WARTEN = 3000, fest = (f) => /\/_expo\/static\/|\/assets\//.test(f);
const passt = (f, r) => r.status === 200 && !(/\.(webp|png|js|ttf|json)$/.test(new URL(f, location.href).pathname) && (r.headers.get('content-type') || '').includes('text/html')); // Anmeldeseite eines fremden WLANs
const KERN = 'luisa-focus-' + (self.__V__ || 'x'), BILD = 'luisa-focus-bild-' + (self.__VB__ || 'x');
async function hole(name, liste, pflicht) {
  const c = await caches.open(name);
  for (let i = 0; i < liste.length; i += 6) await Promise.all(liste.slice(i, i + 6).map(async (f) => {
    if (await c.match(f)) return;
    const alt = fest(f) && await caches.match(f); if (alt) return c.put(f, alt); // unverändert: nicht noch einmal laden
    for (let n = 0; ; n++) try { const r = await fetch(f, { cache: 'no-cache' }); if (!passt(f, r)) throw new Error(f + ' ' + r.status); return await c.put(f, r); } catch (e) { if (n >= 2) { if (pflicht) throw e; return; } await new Promise((r) => setTimeout(r, 600 * (n + 1))); }
  }));
}
self.addEventListener('install', (e) => e.waitUntil(hole(KERN, self.__FILES__ || ['./'], true).then(() => hole(BILD, self.__BILDER__ || [], false)).then(() => self.skipWaiting())));
// Die vorige Fassung bleibt liegen: Eine noch offene App lädt daraus Seiten nach, die es online nicht mehr gibt.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => { const alt = k.filter((x) => x.startsWith('luisa-focus-') && !x.startsWith('luisa-focus-bild-') && x !== KERN).slice(0, -1), bild = k.filter((x) => x.startsWith('luisa-focus-bild-') && x !== BILD); return Promise.all([...alt, ...bild].map((x) => caches.delete(x))); }).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const merke = (name) => (r) => { if (passt(e.request.url, r)) { const copy = r.clone(); caches.open(name).then((c) => c.put(e.request, copy)).catch(() => {}); } return r; };
  if (u.pathname.includes('/lerngarten/bild/')) return e.respondWith(caches.open(BILD).then((c) => c.match(e.request)).then((r) => r || fetch(e.request).then(merke(BILD))));
  if (fest(u.pathname)) return e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then(merke(KERN))));
  const gemerkt = () => caches.open(KERN).then((c) => c.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? c.match('./') : undefined)));
  const netz = fetch(e.request).then(merke(KERN)), zeit = new Promise((r) => setTimeout(r, WARTEN)).then(gemerkt).then((r) => r || netz);
  e.respondWith(Promise.race([netz, zeit]).catch(() => gemerkt().then((r) => r || Response.error())));
});

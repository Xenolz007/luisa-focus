// Ablauf-Test der Web-Fassung in WebKit: node scripts/test-app.mjs [Ordner für Bilder]
import { chromium, webkit, devices } from 'playwright';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, join } from 'node:path';
const site = process.env.SITE ?? fileURLToPath(new URL('../../site', import.meta.url)), shots = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ttf': 'font/ttf', '.webp': 'image/webp' };
const srv = createServer((q, r) => { let f = join(site, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace('/luisa-focus', '')); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { r.writeHead(404, { 'content-type': 'text/html' }); return r.end(readFileSync(join(site, '404.html'))); } r.writeHead(200, { 'content-type': mime[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const U = `http://127.0.0.1:${srv.address().port}/luisa-focus/app/`;
let bad = 0; const ok = (n, c, x = '') => { console.log(c ? 'OK  ' : 'FEHL', n, x); if (!c) bad++; };
const wk = await webkit.launch();
async function open(o = {}, url = U, init) { const c = await wk.newContext({ ...devices['iPhone 15'], locale: 'de-DE', ...o }); const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); if (init) await p.addInitScript(init); await p.goto(url); if (!url.endsWith('garten')) await p.locator('#root :text-matches("Isi|Social|Pomodoro|Planer|Erfolge|Geschafft"):visible').first().waitFor({ timeout: 15000 }); return p; }
const shot = (p, n) => shots ? p.screenshot({ path: join(shots, n + '.png') }) : null;
const body = (p) => p.innerText('body');
const seed = (o) => `if(!localStorage.getItem('luisa-focus-v1'))localStorage.setItem('luisa-focus-v1',JSON.stringify(${JSON.stringify(o)}))`;
const now = Date.now(), M = 60000, D = 864e5;
const sess = [0, 1, 2, 4, 5].map((d, i) => ({ id: 's' + i, start: now - d * D - 2 * 36e5 * (d ? 1 : 0) - 50 * M, plannedMin: [45, 60, 25, 90, 45][i], actualMin: [45, 60, 25, 90, 45][i], completed: true, category: ['Pädagogik', 'Didaktik', 'Psychologie', 'Didaktik', 'Pädagogik'][i], strict: false, pomodoro: false, endedAt: now - d * D }));
const T = {
  async ablauf() {
    const p = await open(); await p.getByRole('button', { name: 'Lernzeit starten' }).waitFor(); await p.waitForTimeout(800); await shot(p, 'start');
    await p.getByRole('button', { name: '45 Min.' }).click(); await p.getByRole('button', { name: 'Lernzeit starten' }).click();
    await p.getByRole('button', { name: 'Beenden' }).waitFor(); ok('Timer läuft', /4[45]:\d\d/.test(await body(p))); await p.waitForTimeout(900); await shot(p, 'timer');
    await p.waitForTimeout(2500); await p.reload(); await p.getByRole('button', { name: 'Beenden' }).waitFor(); ok('Timer überlebt Neustart', /4[34]:\d\d/.test(await body(p)));
    await p.getByRole('button', { name: 'Beenden' }).click(); await p.getByText('Jetzt beenden?').waitFor(); await p.getByRole('button', { name: 'Beenden', exact: true }).last().click();
    await p.getByRole('button', { name: 'Lernzeit starten' }).waitFor(); ok('Beenden führt zurück', true); ok('keine Fehler', !p.errs.length, p.errs[0]);
  },
  async streng() {
    const p = await open(); await p.getByText('Ohne Fach').click(); await p.getByRole('switch', { name: 'Strenger Fokus' }).click(); await p.getByRole('button', { name: 'Lernzeit starten' }).click(); await p.getByRole('button', { name: 'Beenden' }).click();
    ok('Streng: Wartezeit gesperrt', await p.getByRole('button', { name: /Beenden in \d+ Sek/ }).isDisabled()); await p.getByRole('button', { name: /Notfall/ }).click(); await p.getByRole('button', { name: 'Lernzeit starten' }).waitFor(); ok('Notfall beendet sofort', true);
  },
  async abgelaufen() {
    const p = await open({}, U, seed({ activeRun: { id: 'r', start: now - 50 * M, endAt: now - 5 * M, plannedMin: 45, category: 'Didaktik', strict: false, pomodoro: null } }));
    await p.getByText('Geschafft!').waitFor(); ok('Abgelaufene Lernzeit wird voll gezählt', (await body(p)).includes('45 Min. gelernt: Didaktik'));
  },
  async fortschritt() { const p = await open({}, U + 'progress', seed({ sessions: sess, unlocked: ['first'], blockedCount: 7 })); await p.getByText('Dein Garten').waitFor(); const t = await body(p); ok('Direktaufruf und Statistik', t.includes('4 Std. 25 Min.') && t.includes('Didaktik')); ok('Fortschritt ohne Fehler', !p.errs.length, p.errs[0]); await shot(p, 'fortschritt'); },
  async garten() {
    const p = await open({}, U + 'garten', seed({ sessions: sess, unlocked: [] })).catch(() => null) ?? null; if (!p) return ok('Garten öffnet', false);
    const f = p.frameLocator('iframe[title="Dein Garten"]'); await f.getByText('13 Blumen im Garten').waitFor({ timeout: 10000 }); ok('Garten kennt die Lernzeit (265 Min. = 13 Blumen)', true); await p.waitForTimeout(2500); await shot(p, 'garten');
    const fr = p.frames().find((x) => x.url().includes('/lerngarten/index.html')); const [x, y] = await fr.evaluate(() => { for (const t of __garten.tauben()) Object.assign(t, { zustand: 'steh', x: 21, y: -21, z: 0, bis: 1e9 }); __garten.flug(-3, 3, 60); return new Promise((r) => { const f = () => (__garten.steht() ? setTimeout(() => r(__garten.bild(-3, 3, 1.4)), 150) : setTimeout(f, 50)); f(); }); }); await p.mouse.click(x, y); await p.waitForTimeout(500);
    ok('Geheimnis landet im Speicher', await p.waitForFunction(() => JSON.parse(localStorage.getItem('luisa-focus-v1')).garten?.funde.includes('laterne'), null, { timeout: 5000 }).then(() => true, () => false));
    await f.getByRole('button', { name: 'Vorschau: alles blüht' }).click(); ok('Vorschau ist beschriftet', await f.getByText('Vorschau: So blüht alles').isVisible());
    ok('Vorschau zählt nicht', await p.evaluate(() => JSON.parse(localStorage.getItem('luisa-focus-v1')).sessions.length === 5)); const g = await fr.evaluate(async () => { const b = await __garten.foto(3840, 2160); const i = await createImageBitmap(b); return [i.width, i.height, b.size]; }); ok('Foto ist 3840 × 2160', g[0] === 3840 && g[1] === 2160 && g[2] > 2e5, (g[2] / 1e6).toFixed(1) + ' MB'); ok('Garten ohne Fehler', !p.errs.length, p.errs[0]);
  },
  async geheimnisse() {
    const viel = Array.from({ length: 52 }, (_, i) => ({ id: 'v' + i, start: now - (i + 2) * D, plannedMin: 60, actualMin: 60, completed: true, category: null, strict: false, pomodoro: false, endedAt: now - (i + 2) * D }));
    const p = await open({}, U + 'garten', seed({ sessions: viel, unlocked: [] })); // Gleich mit Canvas 2D: Auf langsamen Rechnern wechselt der Garten sonst mitten im Klicken dorthin und lädt neu. Den Wechsel selbst prüft test-garten.mjs.
    await p.evaluate(() => localStorage.setItem('garten-2d', new Date().toDateString())); await p.reload(); await p.frameLocator('iframe').getByText('156 Blumen im Garten').waitFor({ timeout: 10000 }); await p.waitForTimeout(1500); const fr = p.frames().find((x) => x.url().includes('/lerngarten/index.html'));
    const tippe = async (f) => { const [x, y] = await fr.evaluate(f); await p.mouse.click(x, y); await p.waitForTimeout(120); }, hin = (x, y) => fr.evaluate(([x, y]) => { __garten.flug(x, y, 60); return new Promise((r) => { const f = () => (__garten.steht() ? setTimeout(r, 150) : setTimeout(f, 50)); f(); }); }, [x, y]), zu = () => fr.evaluate(() => document.querySelector('#brief.an button:last-child')?.click());
    await fr.evaluate(() => { for (const k of __garten.katzen()) { k.zustand = 'sitz'; k.bis = 1e9; } const k = __garten.katzen()[0]; k.x = -1.5; k.y = -4.6; }); await hin(0, -4); await shot(p, 'katze'); for (let i = 0; i < 5; i++) await tippe(() => { const k = __garten.katzen()[0]; return __garten.bild(k.x, k.y, .5); });
    await fr.evaluate(() => { const t = __garten.tauben()[0]; t.zustand = 'steh'; t.x = 1; t.y = -4.8; t.z = 0; t.bis = 1e9; }); await tippe(() => __garten.bild(1, -4.8, .3)); await shot(p, 'taubenpost'); await zu();
    const weg = () => fr.evaluate(() => { document.querySelector('#brief.an button:last-child')?.click(); for (const t of __garten.tauben()) Object.assign(t, { zustand: 'steh', x: 21, y: -21, z: 0, bis: 1e9 }); __garten.katzen().forEach((k, i) => Object.assign(k, { x: -21, y: -21 + i, zustand: 'sitz', bis: 1e9 })); }); await weg();
    await hin(0, 0); await tippe(() => __garten.bild(0, 0, 1.2));
    // Hängt die Seite beim Tippen kurz (langsames Gerät), darf der Tipp nicht verloren gehen.
    await fr.evaluate(() => document.querySelector('canvas').addEventListener('pointerdown', () => { const t = performance.now(); while (performance.now() - t < 700); }, { once: true })); await tippe(() => __garten.bild(-3, 3, 1.7)); await hin(0, 18); await tippe(() => __garten.bild(0, 18.6, 2.2)); await hin(13.9, 13.2); await tippe(() => __garten.bild(13.9, 13.6)); await hin(-11.9, 3.7); await tippe(() => __garten.bild(-11.9, 3.7, 3));
    await hin(-14.6, -7.4); const s = await fr.evaluate(() => { const q = DATEN.plan.plaetze.findIndex((b) => /sonnen/.test(b[0]) && Math.hypot(b[1] + 14.6, b[2] + 7.4) < 1.2); return DATEN.plan.plaetze[q]; }); for (let i = 0; i < 3; i++) await tippe(new Function(`return __garten.bild(${s[1]}, ${s[2]}, 1.9)`));
    await weg(); const fd = await fr.evaluate(() => __garten.feder()); await hin(fd.x, fd.y); await tippe(new Function(`return __garten.bild(${fd.x}, ${fd.y}, .15)`)); await p.waitForTimeout(400);
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('luisa-focus-v1'))); ok('Alle 9 Geheimnisse auslösbar', g.garten.funde.length === 9 && g.garten.federn.length === 1, g.garten.funde.join(' ')); ok('Erfolg dafür vergeben', g.unlocked.includes('geheim9')); ok('Geheimnisse ohne Fehler', !p.errs.length, p.errs[0]);
  },
  async planer() {
    const p = await open({}, U + 'plan'); const add = p.getByRole('button', { name: 'Hinzufügen' });
    await p.getByPlaceholder('Was steht an?').fill('<b>Kapitel 3</b>'); await add.click(); ok('Aufgabe als Text', (await body(p)).includes('<b>Kapitel 3</b>'));
    await p.getByRole('button', { name: 'Prüfung' }).click(); await p.getByPlaceholder('Welche Prüfung?').fill('Pädagogik'); await p.getByPlaceholder(/Tag/).fill('31.2.'); ok('Falsches Datum abgelehnt', await add.isDisabled()); await p.getByPlaceholder(/Tag/).fill('24.1.'); await add.click(); ok('Prüfung mit Countdown', /\d+ Tage|morgen|heute/.test(await body(p))); await shot(p, 'planer');
  },
  async einstellungen() { const p = await open({}, U + 'settings'); await p.getByPlaceholder('YouTube-Link einfügen').fill('https://youtu.be/jNQXAC9IVRw'); await p.getByRole('button', { name: 'Video freigeben' }).click(); ok('Lernvideo freigegeben', (await body(p)).includes('youtu.be/jNQXAC9IVRw')); },
  async social() { const p = await open({ colorScheme: 'dark' }, U + 'social'); await p.getByText(/nicht selbst öffnen/).waitFor(); ok('Web sagt ehrlich, was fehlt', true); await shot(p, 'dunkel'); },
  async klein() { const p = await open({ viewport: { width: 320, height: 568 } }); ok('Kein Querscrollen bei 320 px', await p.evaluate(() => document.documentElement.scrollWidth <= 320)); },
  async offline() { const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 15'], defaultBrowserType: undefined }); const p = await c.newPage(); await p.goto(U); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); await c.setOffline(true); await p.reload(); await p.getByRole('button', { name: 'Lernzeit starten' }).waitFor({ timeout: 10000 }); ok('Offline nutzbar (Chromium)', true); await p.goto(U + 'garten'); await p.frameLocator('iframe[title="Dein Garten"]').getByText('Hier wächst deine Lernzeit').waitFor({ timeout: 10000 }); await p.waitForTimeout(1500); const n = await p.frames().find((x) => x.url().includes('lerngarten')).evaluate(async () => (await Promise.all(['karte', 'k3_2', 'rose1', 'katze_rot'].map((f) => fetch('bild/' + f + '.webp').then((r) => r.ok).catch(() => false)))).every(Boolean)); ok('Garten offline mit Bildern', n); await b.close(); },
};
const run = ([n, f]) => f().catch((e) => ok(n, false, e.message.slice(0, 300)));
const list = Object.entries(T); // drei gleichzeitig, damit der Rechner nicht ausbremst
await Promise.all([0, 1, 2].map(async (k) => { for (let i = k; i < list.length; i += 3) await run(list[i]); }));
await wk.close(); srv.close(); console.log(bad ? `${bad} Fehler` : 'Alles in Ordnung'); process.exit(bad ? 1 : 0);

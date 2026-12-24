// Ablauf-Test der Web-Fassung in WebKit: node scripts/test-app.mjs [Ordner für Bilder]
import { chromium, webkit, devices } from 'playwright';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, join } from 'node:path';
const site = fileURLToPath(new URL('../../site', import.meta.url)), shots = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = createServer((q, r) => { let f = join(site, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace('/luisa-focus', '')); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { r.writeHead(404, { 'content-type': 'text/html' }); return r.end(readFileSync(join(site, '404.html'))); } r.writeHead(200, { 'content-type': mime[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const U = `http://127.0.0.1:${srv.address().port}/luisa-focus/app/`;
let bad = 0; const ok = (n, c, x = '') => { console.log(c ? 'OK  ' : 'FEHL', n, x); if (!c) bad++; };
const wk = await webkit.launch();
async function open(o = {}, url = U, init) { const c = await wk.newContext({ ...devices['iPhone 15'], locale: 'de-DE', ...o }); const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); if (init) await p.addInitScript(init); await p.goto(url); await p.locator('#root :text-matches("Luisa|Social|Pomodoro|Planer|Fortschritt|Geschafft"):visible').first().waitFor({ timeout: 15000 }); return p; }
const shot = (p, n) => shots ? p.screenshot({ path: join(shots, n + '.png') }) : null;
const body = (p) => p.innerText('body');
const seed = (o) => `if(!localStorage.getItem('luisa-focus-v1'))localStorage.setItem('luisa-focus-v1',JSON.stringify(${JSON.stringify(o)}))`;
const now = Date.now(), M = 60000, D = 864e5;
const sess = [0, 1, 2, 4, 5].map((d, i) => ({ id: 's' + i, start: now - d * D - 2 * 36e5 * (d ? 1 : 0) - 50 * M, plannedMin: [45, 60, 25, 90, 45][i], actualMin: [45, 60, 25, 90, 45][i], completed: true, category: ['Pädagogik', 'Didaktik', 'Psychologie', 'Didaktik', 'Pädagogik'][i], strict: false, pomodoro: false, endedAt: now - d * D }));
const T = {
  async ablauf() {
    const p = await open(); await p.getByRole('button', { name: 'Lernzeit starten' }).waitFor(); await p.waitForTimeout(800); await shot(p, 'start');
    await p.getByRole('button', { name: '45 Min.' }).click(); await p.getByRole('button', { name: 'Lernzeit starten' }).click();
    await p.getByRole('button', { name: 'Beenden' }).waitFor(); ok('Timer läuft', /4[45]:\d\d/.test(await body(p))); await shot(p, 'timer');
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
  async planer() {
    const p = await open({}, U + 'plan'); const add = p.getByRole('button', { name: 'Hinzufügen' });
    await p.getByPlaceholder('Was steht an?').fill('<b>Kapitel 3</b>'); await add.click(); ok('Aufgabe als Text', (await body(p)).includes('<b>Kapitel 3</b>'));
    await p.getByRole('button', { name: 'Prüfung' }).click(); await p.getByPlaceholder('Welche Prüfung?').fill('Pädagogik'); await p.getByPlaceholder(/Tag/).fill('31.2.'); ok('Falsches Datum abgelehnt', await add.isDisabled()); await p.getByPlaceholder(/Tag/).fill('24.1.'); await add.click(); ok('Prüfung mit Countdown', /\d+ Tage|morgen|heute/.test(await body(p))); await shot(p, 'planer');
  },
  async einstellungen() { const p = await open({}, U + 'settings'); await p.getByPlaceholder('YouTube-Link einfügen').fill('https://youtu.be/jNQXAC9IVRw'); await p.getByRole('button', { name: 'Video freigeben' }).click(); ok('Lernvideo freigegeben', (await body(p)).includes('youtu.be/jNQXAC9IVRw')); },
  async social() { const p = await open({ colorScheme: 'dark' }, U + 'social'); await p.getByText(/nicht selbst öffnen/).waitFor(); ok('Web sagt ehrlich, was fehlt', true); await shot(p, 'dunkel'); },
  async klein() { const p = await open({ viewport: { width: 320, height: 568 } }); ok('Kein Querscrollen bei 320 px', await p.evaluate(() => document.documentElement.scrollWidth <= 320)); },
  async offline() { const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 15'], defaultBrowserType: undefined }); const p = await c.newPage(); await p.goto(U); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); await c.setOffline(true); await p.reload(); await p.getByRole('button', { name: 'Lernzeit starten' }).waitFor({ timeout: 10000 }); ok('Offline nutzbar (Chromium)', true); await b.close(); },
};
const run = ([n, f]) => f().catch((e) => ok(n, false, e.message.slice(0, 300)));
const list = Object.entries(T); // drei gleichzeitig, damit der Rechner nicht ausbremst
await Promise.all([0, 1, 2].map(async (k) => { for (let i = k; i < list.length; i += 3) await run(list[i]); }));
await wk.close(); srv.close(); console.log(bad ? `${bad} Fehler` : 'Alles in Ordnung'); process.exit(bad ? 1 : 0);

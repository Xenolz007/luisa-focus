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
  // Planer: Einträge ändern. Kennung, Häkchen, Platz und Erfolge bleiben, nichts zählt doppelt.
  async aendern() {
    const t = (i, x = {}) => ({ id: 't' + i, text: 'Aufgabe ' + i, day: null, done: true, ...x }), ts = new Date(2027, 0, 24, 9, 30).getTime();
    const p = await open({}, U + 'plan', seed({ version: 2, unlocked: ['todo'], tasks: [t(1), t(2), t(3), t(4), t(5), t(6, { done: false, day: '2027-02-03' })], exams: [{ id: 'e', text: 'Didaktik', ts }] }));
    const s = () => p.evaluate(() => JSON.parse(localStorage.getItem('luisa-focus-v1'))), auf = (n) => p.getByRole('button', { name: n + ' bearbeiten' }).click(), text = p.getByLabel('Text ändern'), tag = p.getByLabel('Tag ändern'), sichern = p.getByRole('button', { name: 'Speichern' }), art = (n) => p.getByRole('button', { name: n, exact: true }).last();
    await auf('Aufgabe 6'); ok('Ändern: Felder sind gefüllt, Fokus im Text', await text.inputValue() === 'Aufgabe 6' && await tag.inputValue() === '3.2.2027' && await text.evaluate((e) => e === document.activeElement));
    await text.fill('  '); ok('Ändern: leerer Text gesperrt', await sichern.isDisabled()); await text.fill('Kapitel 7'); await tag.fill('31.2.'); ok('Ändern: falscher Tag gesperrt', await sichern.isDisabled()); await tag.fill('5.3.2027'); await sichern.click();
    let z = await s(); ok('Aufgabe geändert, gleiche Kennung, gleicher Platz', z.tasks.length === 6 && z.tasks[5].id === 't6' && z.tasks[5].text === 'Kapitel 7' && z.tasks[5].day === '2027-03-05' && z.tasks[5].done === false && !(await text.count()), JSON.stringify(z.tasks[5]));
    await auf('Aufgabe 2'); await text.fill('Verworfen'); await p.getByRole('button', { name: 'Abbrechen' }).click(); await auf('Aufgabe 2'); await text.fill('Verworfen'); await text.press('Escape'); z = await s(); ok('Abbrechen und Escape verwerfen', z.tasks[1].text === 'Aufgabe 2' && !(await text.count()));
    await auf('Aufgabe 1'); await text.fill('Aufgabe eins'); await text.press('Enter'); z = await s(); ok('Erledigte bleibt erledigt, Eingabetaste speichert, Erfolg nur einmal', z.tasks[0].text === 'Aufgabe eins' && z.tasks[0].done === true && z.tasks.filter((x) => x.done).length === 5 && z.unlocked.filter((x) => x === 'todo').length === 1);
    await auf('Didaktik'); await text.fill('Didaktik II'); await sichern.click(); z = await s(); ok('Prüfung umbenannt, Zeit unverändert', z.exams.length === 1 && z.exams[0].text === 'Didaktik II' && z.exams[0].ts === ts, JSON.stringify(z.exams));
    await auf('Aufgabe 3'); await art('Abgabe').click(); ok('Abgabe ohne Tag gesperrt und erklärt', await sichern.isDisabled() && await p.getByText('Hier braucht es einen Tag.').isVisible()); await text.press('Enter'); ok('Eingabetaste springt zum fehlenden Tag', await tag.evaluate((e) => e === document.activeElement)); await tag.fill('1.4.2027'); await tag.press('Enter'); z = await s();
    ok('Art gewechselt: nur noch einmal vorhanden', z.tasks.length === 5 && !z.tasks.some((x) => x.id === 't3') && z.deadlines.length === 1 && z.deadlines[0].id === 't3' && new Date(z.deadlines[0].ts).getDate() === 1);
    await auf('Aufgabe 3'); await art('Aufgabe').click(); await tag.fill(''); await sichern.click(); z = await s(); ok('Und zurück: Häkchen noch da, Erfolg nur einmal', z.deadlines.length === 0 && z.tasks.length === 6 && z.tasks.find((x) => x.id === 't3').done === true && z.unlocked.filter((x) => x === 'todo').length === 1);
    await p.reload(); await p.getByText('Kapitel 7').waitFor(); ok('Änderungen überstehen den Neustart', (await body(p)).includes('Didaktik II')); ok('Ändern ohne Fehler', !p.errs.length, p.errs[0]);
  },
  async rueckgaengigUnten() {
    const p = await open({}, U + 'plan', seed({ version: 2, tasks: Array.from({ length: 60 }, (_, i) => ({ id: 't' + i, text: 'Punkt ' + i, day: null, done: false })) })); await p.getByRole('button', { name: 'Punkt 50 löschen' }).click(); const r = p.getByRole('button', { name: 'Rückgängig' }), b = await r.boundingBox(), h = p.viewportSize().height;
    ok('Rückgängig steht in langen Listen dort, wo gelöscht wurde', b.y > 0 && b.y + b.height < h, JSON.stringify(b)); await r.click(); ok('Zurückgeholt an alter Stelle', await p.evaluate(() => { const t = JSON.parse(localStorage.getItem('luisa-focus-v1')).tasks; return t.length === 60 && t[50].id === 't50'; }));
  },
  // Tage: Jahreswechsel, Zeitumstellung, Schaltjahr, Mitternacht bei offener App
  async tage() {
    const lauf = async (uhr, faelle) => { const c = await wk.newContext({ ...devices['iPhone 15'], locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' }), p = await c.newPage(); await p.clock.install({ time: uhr }); await p.goto(U + 'plan'); await p.getByRole('button', { name: 'Prüfung' }).click(); const aus = [];
      for (const [ein, soll, rest] of faelle) { const n = 'P' + aus.length; await p.getByPlaceholder('Welche Prüfung?').fill(n); await p.getByPlaceholder(/Tag/).fill(ein); if (soll === null) { aus.push(await p.getByRole('button', { name: 'Hinzufügen' }).isDisabled() ? '' : ein + ' angenommen'); continue; } await p.getByRole('button', { name: 'Hinzufügen' }).click(); const z = await p.getByText(n, { exact: true }).locator('..').locator('..').innerText(); aus.push(z.includes(soll) && z.includes(rest) ? '' : `${ein}: ${z.replace(/\s+/g, ' ')}`); await p.getByRole('button', { name: n + ' löschen' }).click(); }
      return [p, aus.filter(Boolean).join(' | ')]; };
    let [p, x] = await lauf(new Date('2026-12-31T23:30:00+01:00'), [['31.12.', '31.12.2026', 'heute'], ['1.1.', '1.1.2027', 'morgen'], ['30.12.', '30.12.2027', '364 Tage'], ['30.12.2026', '30.12.2026', 'vorbei'], ['1.1.27', '1.1.2027', 'morgen'], ['29.2.', '29.2.2028', '425 Tage'], ['29.2.2027', null], ['0.1.', null], ['1.13.', null], ['1.1.0027', null]]); ok('Tage am Jahreswechsel und im Schaltjahr', !x, x);
    await p.getByPlaceholder('Welche Prüfung?').fill('Früh'); await p.getByPlaceholder(/Tag/).fill('1.1.'); await p.getByRole('button', { name: 'Hinzufügen' }).click(); const z = p.getByText('Früh', { exact: true }).locator('..').locator('..'), vor = await z.innerText(); await p.clock.runFor(31 * M); const nach = await z.innerText(); ok('Mitternacht bei offener App: aus morgen wird heute', vor.includes('morgen') && nach.includes('heute'), nach);
    [p, x] = await lauf(new Date('2027-03-27T00:10:00+01:00'), [['28.3.', '28.3.2027', 'morgen'], ['29.3.', '29.3.2027', '2 Tage'], ['31.10.', '31.10.2027', '218 Tage'], ['1.11.', '1.11.2027', '219 Tage']]); ok('Tage über die Zeitumstellung', !x, x);
  },
  async kleinAendern() {
    const lang = 'Donaudampfschifffahrt'.repeat(7), p = await open({ viewport: { width: 320, height: 568 } }, U + 'plan', seed({ version: 2, tasks: [{ id: 'a', text: lang, day: null, done: false }, { id: 'b', text: 'Zusammenfassung', day: null, done: false }], exams: [{ id: 'e', text: 'Erziehungswissenschaft', ts: now + 128 * D }] }));
    for (const w of ['Erziehungswissenschaft', 'Zusammenfassung']) { const h = await p.getByText(w, { exact: true }).evaluate((e) => e.getBoundingClientRect().height); ok(`Bei 320 px bricht „${w}“ nicht mitten im Wort`, h < 30, h + ' px'); }
    await p.getByRole('button', { name: lang + ' bearbeiten' }).click(); const eng = await p.evaluate(() => [...document.querySelectorAll('[role=button],input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > 321 || r.left < 0 || r.height < 43.5 || r.width < 43.5); }).map((e) => e.getAttribute('aria-label') ?? e.textContent)); ok('Ändern bei 320 px: alles im Bild, Tippflächen ab 44', !eng.length, eng.join(' | '));
  },
  async einstellungenEingabe() {
    const p = await open({}, U + 'settings'), s = () => p.evaluate(() => JSON.parse(localStorage.getItem('luisa-focus-v1')).settings), f = p.getByPlaceholder('Neues Fach'); await f.fill('Statistik'); await f.press('Enter'); ok('Fach mit Eingabetaste', (await s()).categories.includes('Statistik')); await f.fill('Statistik'); ok('Doppeltes Fach wird erklärt', await p.getByText('Dieses Fach gibt es schon.').isVisible());
    const v = p.getByPlaceholder('YouTube-Link einfügen'); await v.fill('https://youtu.be/jNQXAC9IVRw'); await v.press('Enter'); ok('Lernvideo mit Eingabetaste', (await s()).allowedVideos.length === 1); await p.getByLabel('Name', { exact: true }).fill(''); ok('Leerer Name wird erklärt, alter bleibt', await p.getByText('Bitte einen Namen eingeben').isVisible() && !!(await s()).name);
    ok('Fassung steht unten', (await body(p)).includes(`Isi Focus ${JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo.version.split('.').slice(0, 2).join('.')} ·`));
    const q = await open({}, U + 'settings', seed({ version: 2, activeRun: { id: 'r', start: now, endAt: now + 90 * M, plannedMin: 90, category: null, strict: true, pomodoro: null } })); await q.getByPlaceholder('YouTube-Link einfügen').fill('https://youtu.be/jNQXAC9IVRw'); ok('Während der Lernzeit kein neues Video', await q.getByRole('button', { name: 'Video freigeben' }).isDisabled());
  },
  async zahlenEng() {
    const p = await open({ viewport: { width: 320, height: 568 } }, U + 'progress', seed({ version: 2, sessions: Array.from({ length: 20 }, (_, i) => ({ id: 'z' + i, start: now - (i + 1) * D, plannedMin: 68, actualMin: 68, completed: true, category: null, strict: false, pomodoro: false, endedAt: now - (i + 1) * D })) })); for (const width of [320, 375]) { await p.setViewportSize({ width, height: 568 }); await p.waitForTimeout(150); const h = await p.getByText('22 Std. 40 Min.', { exact: true }).first().evaluate((e) => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).fontSize)]); ok(`Statistik bei ${width} px in einer Zeile`, h[0] < h[1] * 1.7, h.join(' / ')); }
  },
};
const run = ([n, f]) => f().catch((e) => ok(n, false, e.message.slice(0, 300)));
const list = Object.entries(T); // drei gleichzeitig, damit der Rechner nicht ausbremst
await Promise.all([0, 1, 2].map(async (k) => { for (let i = k; i < list.length; i += 3) await run(list[i]); }));
await wk.close(); srv.close(); console.log(bad ? `${bad} Fehler` : 'Alles in Ordnung'); process.exit(bad ? 1 : 0);

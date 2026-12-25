// Sonderfälle, Barrierefreiheit und Bildschirmbreiten: node scripts/test-rand.mjs [Filter] ; SITE=Ordner prüft eine andere Fassung
import { chromium, firefox, webkit, devices } from 'playwright';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { extname, join } from 'node:path';
const site = process.env.SITE ?? fileURLToPath(new URL('../../site', import.meta.url)), axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ttf': 'font/ttf', '.webp': 'image/webp' };
const K = 'luisa-focus-v1', M = 60000, D = 864e5, now = Date.now();
// Eigener Server je Test, damit „neue Fassung online“ und „Netz hängt“ nachgestellt werden können.
async function server(eingriff = () => null) {
  const s = createServer((q, r) => {
    const pfad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace('/luisa-focus', ''), e = eingriff(pfad); if (e === 'haengt') return; if (e === 404) { r.writeHead(404); return r.end(); }
    let f = join(site, pfad); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { r.writeHead(404, { 'content-type': 'text/html' }); return r.end(readFileSync(join(site, '404.html'))); }
    r.writeHead(200, { 'content-type': mime[extname(f)] ?? 'application/octet-stream' }); r.end(typeof e === 'string' ? e : readFileSync(f));
  });
  await new Promise((r) => s.listen(0, '127.0.0.1', r)); return { url: `http://127.0.0.1:${s.address().port}/luisa-focus/app/`, zu: () => { s.closeAllConnections(); s.close(); } };
}
const haupt = await server(), U = haupt.url; let bad = 0;
const ok = (n, c, x = '') => { console.log(c ? 'OK  ' : 'FEHL', n, x); if (!c) bad++; };
const browser = {}; const start = (t) => (browser[t.name()] ??= t.launch());
async function open({ t = webkit, pfad = '', stand, roh, url = U, ...o } = {}) {
  const c = await (await start(t)).newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: url === U ? 'block' : 'allow', ...o }), p = await c.newPage();
  p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('dialog', (d) => d.accept());
  const v = roh ?? (stand && JSON.stringify(stand)); if (v) await p.addInitScript(([k, v]) => { if (location.protocol.startsWith('http') && !localStorage.getItem(k)) localStorage.setItem(k, v); }, [K, v]);
  await p.goto(url + pfad); return p;
}
const stand = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), K), knopf = (p, name, exact = true) => p.getByRole('button', { name, exact }), tab = (p, n) => p.getByRole('tab', { name: n }).or(p.getByRole('link', { name: n, exact: true })).first();
const bereit = (p) => knopf(p, 'Lernzeit starten').waitFor({ timeout: 15000 });
const sitz = (n, min = 45) => Array.from({ length: n }, (_, i) => ({ id: 's' + i, start: now - (i + 1) * D / 3, plannedMin: min, actualMin: min, completed: true, category: 'Didaktik', strict: false, pomodoro: false, endedAt: now - (i + 1) * D / 3 + min * M }));
const voll = { version: 2, settings: { name: 'Isi' }, sessions: sitz(20), unlocked: ['first', 'ten'], tasks: [{ id: 'a', text: 'Kapitel 3 lesen', day: '2026-12-29' }, { id: 'b', text: 'Fertig', done: true }], exams: [{ id: 'e', text: 'Pädagogik', ts: now + 9 * D }], notes: 'Notiz' };
const T = {
  async kurz() {
    const p = await open({ stand: { version: 2, activeRun: { id: 'r', start: now - 40000, endAt: now + 90 * M, plannedMin: 90, category: null, strict: false, pomodoro: null } } }); await knopf(p, 'Beenden').click(); const t = await p.getByText('Unter einer Minute wird nichts gespeichert').isVisible(); await knopf(p, 'Beenden').last().click(); await p.waitForTimeout(300);
    ok('Unter einer Minute wird wirklich nichts gespeichert', t && (await stand(p)).sessions.length === 0, `gespeichert: ${(await stand(p)).sessions.length}`);
  },
  async pomodoro() {
    const p = await open({ stand: { version: 2, activeRun: { id: 'r', start: now - 30 * M, endAt: now + 90 * M, plannedMin: 120, category: null, strict: false, pomodoro: { focusMin: 25, breakMin: 5 } } } });
    await knopf(p, 'Beenden').click(); const t = await p.getByText(/zählen trotzdem/).innerText(); await knopf(p, 'Beenden').last().click(); await knopf(p, 'Fertig').waitFor(); const m = (await stand(p)).sessions[0].actualMin; ok('Pomodoro: angekündigte und gespeicherte Minuten gleich', t.includes(`Deine ${m} Min.`), `${t} gespeichert: ${m}`);
  },
  async loeschen() {
    const p = await open({ stand: voll }); await bereit(p); await tab(p, 'Planer').click(); await p.getByPlaceholder('Nur auf diesem Gerät').fill('Geheim'); await tab(p, 'Lernen').click(); await knopf(p, 'Einstellungen').click(); await knopf(p, 'Alles löschen').click(); await p.waitForTimeout(300); ok('Nach „Alles löschen“ ist der Speicher leer', (await stand(p)).notes === '' && (await stand(p)).sessions.length === 0);
    await p.goBack(); await tab(p, 'Planer').click(); await p.waitForTimeout(300); ok('Alte Notiz steht danach nicht mehr im Feld', (await p.getByPlaceholder('Nur auf diesem Gerät').inputValue()) === '');
  },
  async kaputt() {
    for (const [n, roh] of [['abgeschnitten', '{"sessions":[{"id"'], ['falsche Typen', '{"sessions":null,"tasks":5,"settings":{"categories":"x","pomodoro":null},"garten":7,"unlocked":null,"activeRun":{}}'], ['kaputte Einträge', '{"sessions":[null,{"id":"x"},{"id":"g","start":1767000000000,"actualMin":30,"endedAt":1767001800000}],"tasks":[null,{"text":4}],"exams":[{}]}']]) {
      const p = await open({ roh }); const da = await bereit(p).then(() => true, () => false); let alle = da; if (da) for (const t of ['Planer', 'Erfolge', 'Lernen']) { await tab(p, t).click(); await p.waitForTimeout(150); } alle &&= !p.errs.length; ok(`Start trotz defekter Daten (${n})`, alle, p.errs[0]?.slice(0, 90));
      if (da) { await knopf(p, '15 Min.').click(); await knopf(p, 'Lernzeit starten').click(); await p.waitForTimeout(200); ok(`Defekte Daten bleiben als Kopie erhalten (${n})`, await p.evaluate((r) => Object.keys(localStorage).some((k) => localStorage.getItem(k) === r), roh)); } await p.context().close();
    }
  },
  async zweiFenster() {
    const a = await open({ pfad: 'plan' }), b = await a.context().newPage(); await b.goto(U + 'plan'); const dazu = async (p, t) => { await p.getByPlaceholder('Was steht an?').fill(t); await knopf(p, 'Hinzufügen').click(); await p.waitForTimeout(300); };
    await dazu(b, 'aus Fenster B'); await dazu(a, 'aus Fenster A'); const t = (await stand(a)).tasks.map((x) => x.text); ok('Zwei offene Fenster überschreiben sich nicht', t.length === 2, t.join(', '));
  },
  async fach() {
    const p = await open(); await bereit(p); await p.getByText('Ohne Fach').click(); await knopf(p, 'Didaktik').click(); await knopf(p, 'Einstellungen').click(); await knopf(p, 'Didaktik entfernen').click(); await p.goBack(); await bereit(p); await knopf(p, 'Lernzeit starten').click(); await p.waitForTimeout(200); ok('Gelöschtes Fach wird nicht mehr verwendet', (await stand(p)).activeRun.category === null, String((await stand(p)).activeRun.category));
  },
  async doppelt() {
    const p = await open(); await bereit(p); await p.evaluate(() => { const b = [...document.querySelectorAll('[role=button]')].find((e) => e.textContent === 'Lernzeit starten'); b.click(); b.click(); b.click(); }); await p.waitForTimeout(300); ok('Dreifachtipp startet nur eine Lernzeit', (await stand(p)).messageIndex === 1, 'Starts: ' + (await stand(p)).messageIndex);
    await p.goto(U + 'plan'); await p.getByPlaceholder('Was steht an?').fill('x'); await p.evaluate(() => { const b = [...document.querySelectorAll('[role=button]')].find((e) => e.textContent === 'Hinzufügen'); b.click(); b.click(); }); await p.waitForTimeout(300); const t = (await stand(p)).tasks; ok('Doppeltipp legt nur eine Aufgabe an', t.length === 1, String(t.length));
  },
  async eingaben() {
    const p = await open({ pfad: 'plan', viewport: { width: 320, height: 568 } }), f = p.getByPlaceholder('Was steht an?'); await f.fill('   '); ok('Leere Aufgabe gesperrt', await knopf(p, 'Hinzufügen').isDisabled());
    await f.fill('Donaudampfschifffahrt'.repeat(8)); await knopf(p, 'Hinzufügen').click(); await f.fill('🌹 "Größe" & <img src=x onerror=alert(1)> \' \\'); await f.press('Enter'); await p.waitForTimeout(300); const s = await stand(p); ok('Sonderzeichen unverändert, Eingabetaste fügt hinzu', s.tasks.length === 2 && s.tasks[1].text.includes('<img src=x'), String(s.tasks.length)); ok('Sehr langes Wort sprengt 320 px nicht', await p.evaluate(() => ![...document.querySelectorAll('#root *')].some((e) => e.getBoundingClientRect().right > innerWidth + 1 && e.getBoundingClientRect().left < innerWidth && e.textContent.includes('Donau'))));
    await p.goto(U + 'settings'); const z = p.getByLabel('Tagesziel in Minuten'); await z.fill('9999'); ok('Ungültiges Tagesziel wird erklärt', await p.getByText(/5 bis 900/).isVisible().catch(() => false)); await z.fill('90'); await p.waitForTimeout(200); ok('Gültiges Tagesziel wird gespeichert', (await stand(p)).settings.dailyGoalMin === 90);
  },
  async sicherung() {
    const p = await open({ pfad: 'settings', stand: voll }), [d] = await Promise.all([p.waitForEvent('download'), knopf(p, 'Daten exportieren').click()]), datei = readFileSync(await d.path()), q = await open({ pfad: 'settings' }); const [w] = await Promise.all([q.waitForEvent('filechooser', { timeout: 4000 }).catch(() => null), knopf(q, 'Sicherung einspielen').click({ timeout: 4000 }).catch(() => {})]); if (!w) return ok('Export lässt sich wieder einspielen', false, 'keine Möglichkeit vorhanden');
    await w.setFiles({ name: 's.json', mimeType: 'application/json', buffer: datei }); await q.waitForTimeout(500); const s = await stand(q); ok('Export lässt sich wieder einspielen', s.sessions.length === 20 && s.notes === 'Notiz' && s.tasks.length === 2);
    const [x] = await Promise.all([q.waitForEvent('filechooser'), knopf(q, 'Sicherung einspielen').click()]); await x.setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"foo":1}') }); await q.getByText(/keine Sicherung/).waitFor({ timeout: 3000 }); ok('Fremde Datei wird abgelehnt, Daten bleiben', (await stand(q)).sessions.length === 20);
  },
  async wechseln() {
    const p = await open({ stand: voll }); await bereit(p); for (let i = 0; i < 4; i++) for (const n of ['Garten', 'Planer', 'Erfolge', 'Social', 'Lernen']) await tab(p, n).click(); await knopf(p, 'Einstellungen').click(); for (let i = 0; i < 3; i++) await p.goBack().catch(() => {}); await p.goForward().catch(() => {}); await p.waitForTimeout(500); ok('Schnelles Wechseln, Zurück und Vor ohne Fehler', !p.errs.length, p.errs[0]);
    await p.goto(U + 'gibt/es/nicht'); await p.waitForTimeout(1200); ok('Unbekannte Adresse: deutsche Seite mit Rückweg', await knopf(p, 'Zur Startseite').isVisible().catch(() => false), (await p.innerText('body')).slice(0, 60).replace(/\s+/g, ' '));
  },
  async viel() {
    const p = await open({ stand: { ...voll, sessions: sitz(5000, 25), tasks: Array.from({ length: 300 }, (_, i) => ({ id: 't' + i, text: 'Aufgabe ' + i })) } }); await bereit(p); const z = {};
    // In der Seite gemessen, vom Tipp bis der Inhalt steht. So zählt die Wartezeit des Testwerkzeugs nicht mit.
    for (const [n, w] of [['Erfolge', 'Letzte 7 Tage'], ['Planer', 'Aufgabe 299']]) z[n] = Math.round(await p.evaluate(([n, w]) => new Promise((ok) => { const t = performance.now(); [...document.querySelectorAll('[role=tablist] *')].find((e) => e.textContent === n && e.closest('a,[role=tab]')).closest('a,[role=tab]').click(); const f = () => ([...document.querySelectorAll('#root *')].some((e) => !e.children.length && e.textContent === w && e.getBoundingClientRect().width) ? ok(performance.now() - t) : setTimeout(f, 10)); f(); }), [n, w]));
    ok('5000 Lernzeiten und 300 Aufgaben: jede Seite unter 2 s', Object.values(z).every((v) => v < 2000), JSON.stringify(z));
  },
  async barriere() {
    for (const colorScheme of ['light', 'dark']) await Promise.all(['', 'social', 'plan', 'progress', 'settings', 'setup', 'lerngarten/index.html'].map(async (pfad) => { const p = await open({ t: chromium, pfad, stand: voll, colorScheme }); await p.waitForTimeout(1500); if (!pfad) await p.getByText('Ohne Fach').click(); await p.evaluate(axe); const r = await p.evaluate(() => axe.run({ resultTypes: ['violations'], iframes: false, rules: { 'meta-viewport': { enabled: false } } })); const s = r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)); ok(`Barrierefreiheit ${pfad || 'start'} (${colorScheme})`, !s.length, s.map((v) => `${v.id}×${v.nodes.length}: ${v.nodes[0].failureSummary.replace(/\s+/g, ' ').slice(0, 170)} ${v.nodes[0].html.slice(0, 90)}`).join('\n     ')); await p.context().close(); }));
  },
  async breiten() {
    await Promise.all([[webkit, [320, 375, 390, 430, 768]], [chromium, [320, 430, 1024, 1280, 1920]], [firefox, [320, 390, 768, 1440]]].map(async ([t, bs]) => {
      if (t === firefox && process.platform === 'win32' && !(await start(t).catch(() => null))) return console.log('-- NICHT GEPRÜFT: Firefox startet auf diesem Windows nicht (läuft auf GitHub)');
      const p = await open({ t, stand: voll }), schlecht = []; await bereit(p);
      for (const pfad of ['', 'social', 'garten', 'plan', 'progress', 'settings', 'setup']) { await p.goto(U + pfad); await p.waitForTimeout(500); for (const b of bs) { await p.setViewportSize({ width: b, height: b < 400 ? 667 : 900 }); await p.waitForTimeout(80); const q = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('#root *')].some((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden' && e.children.length === 0 && e.textContent && (r.right > innerWidth + 1 || r.left < -1) && r.top < innerHeight && r.bottom > 0 && !e.closest('[aria-hidden=true]'); })); if (q) schlecht.push(`${pfad || 'start'}@${b}`); } }
      ok(`Nichts ragt heraus (${t.name()} ${bs.join(', ')})`, !schlecht.length && !p.errs.length, schlecht.join(' ') + (p.errs[0] ?? ''));
    }));
    const p = await open({ viewport: { width: 375, height: 667 } }); await bereit(p); await p.waitForTimeout(400); const [k, l] = await p.evaluate(() => { const b = [...document.querySelectorAll('[role=button]')].find((e) => e.textContent === 'Lernzeit starten').getBoundingClientRect(), t = document.querySelector('[role=tablist]').getBoundingClientRect(); return [Math.round(b.bottom), Math.round(t.top)]; }); ok('Kleines iPhone (375 × 667): Startknopf ohne Scrollen sichtbar', k <= l, `Unterkante ${k}, Tab-Leiste ab ${l}`);
    await knopf(p, 'Lernzeit starten').click(); await knopf(p, 'Beenden').waitFor(); if (process.env.BILD) await p.waitForTimeout(1200), await p.screenshot({ path: process.env.BILD }); const u = await p.evaluate(() => Math.round([...document.querySelectorAll('[role=button]')].find((e) => e.textContent === 'Beenden').getBoundingClientRect().bottom)); ok('Kleines iPhone: „Beenden“ ohne Scrollen sichtbar, auch mit Statusleiste', u + 20 <= l, `Unterkante ${u}, Tab-Leiste ab ${l}`);
  },
  async haengt() {
    let an = false; const s = await server(() => (an ? 'haengt' : null)), p = await open({ t: chromium, url: s.url }); await bereit(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); an = true; const t = Date.now(); const da = await p.reload({ timeout: 9000 }).then(() => knopf(p, 'Lernzeit starten').waitFor({ timeout: 6000 })).then(() => true, () => false); ok('Netz hängt: App startet trotzdem in unter 8 s', da, da ? Date.now() - t + ' ms' : 'gar nicht'); await p.context().close(); s.zu();
  },
  async neueFassung() {
    let neu = false; const sw = readFileSync(join(site, 'app/sw.js'), 'utf8'), s = await server((f) => (!neu ? null : f.endsWith('/sw.js') ? sw.replace(/self\.__V__='\w+'/, "self.__V__='neuneuneu1'").replace(/"[^"]*plan-[^"]*\.js",/, '') : /plan-\w+\.js/.test(f) ? 404 : null)), p = await open({ t: chromium, url: s.url });
    await bereit(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); neu = true; await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); await new Promise((ok) => { const f = () => caches.keys().then((k) => (k.some((x) => x.includes('neuneuneu1')) && r.active && !r.installing && !r.waiting ? setTimeout(ok, 800) : setTimeout(f, 200))); f(); }); });
    await tab(p, 'Planer').click(); const da = await p.getByPlaceholder('Was steht an?').waitFor({ timeout: 5000 }).then(() => true, () => false); ok('Neue Fassung während die App offen ist: Seiten öffnen weiter', da && !p.errs.length, p.errs[0]?.slice(0, 120)); await p.context().close(); s.zu();
  },
};
const wahl = process.argv.slice(2), list = Object.entries(T).filter(([n]) => !wahl.length || wahl.includes(n));
await Promise.all([0, 1, 2, 3].map(async () => { for (let e; (e = list.shift());) await e[1]().catch((x) => ok(e[0], false, x.message.slice(0, 250))); }));
for (const b of Object.values(browser)) await (await b.catch(() => null))?.close(); haupt.zu(); console.log(bad ? `${bad} Fehler` : 'Alles in Ordnung'); process.exit(bad ? 1 : 0);

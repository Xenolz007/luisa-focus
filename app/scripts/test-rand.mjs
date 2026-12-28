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
async function open({ t = webkit, pfad = '', stand, roh, url = U, stunde, ...o } = {}) {
  const c = await (await start(t)).newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: url === U ? 'block' : 'allow', ...o }), p = await c.newPage();
  p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('dialog', (d) => d.accept());
  const v = roh ?? (stand && JSON.stringify(stand)); if (v) await p.addInitScript(([k, v]) => { if (location.protocol.startsWith('http') && !localStorage.getItem(k)) localStorage.setItem(k, v); }, [K, v]);
  if (stunde !== undefined) await p.addInitScript((h) => { Date.prototype.getHours = () => h; Date.prototype.getMinutes = () => 0; }, stunde); // gilt auch im Garten
  await p.goto(url + pfad); return p;
}
const stand = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), K), knopf = (p, name, exact = true) => p.getByRole('button', { name, exact }), tab = (p, n) => p.getByRole('tab', { name: n }).or(p.getByRole('link', { name: n, exact: true })).first();
const bereit = (p) => knopf(p, 'Lernzeit starten').waitFor({ timeout: 15000 });
const sitz = (n, min = 45) => Array.from({ length: n }, (_, i) => ({ id: 's' + i, start: now - (i + 1) * D / 3, plannedMin: min, actualMin: min, completed: true, category: 'Didaktik', strict: false, pomodoro: false, endedAt: now - (i + 1) * D / 3 + min * M }));
const voll = { version: 2, settings: { name: 'Isi' }, sessions: sitz(20), unlocked: ['first', 'ten'], tasks: [{ id: 'a', text: 'Kapitel 3 lesen', day: '2026-12-29' }, { id: 'b', text: 'Fertig', done: true }], exams: [{ id: 'e', text: 'Pädagogik', ts: now + 9 * D }], notes: 'Notiz' };
const T = {
  // Start vom Homescreen-Symbol: mit der Adresse aus dem Manifest, mit und ohne Internet, Daten bleiben
  async symbolstart() {
    const m = JSON.parse(readFileSync(join(site, 'app/manifest.webmanifest'), 'utf8')), s = await server();
    for (const [n, pfad] of [['Startadresse aus dem Manifest', m.start_url], ['alte Symbole mit index.html', 'index.html'], ['Ordner', '']]) {
      const p = await open({ stand: voll, pfad }); await bereit(p).catch(() => {}); const t = await p.locator('body').innerText();
      ok(`Symbol öffnet die Startseite: ${n}`, /Lernzeit starten/.test(t) && !/Nicht gefunden/.test(t) && !p.errs.length && (await stand(p)).sessions.length === 20, p.url()); await p.context().close();
    }
    const p = await open({ t: chromium, url: s.url, stand: voll, pfad: 'index.html' }); await bereit(p); await p.evaluate(() => navigator.serviceWorker.ready); s.zu();
    await p.goto(s.url + 'index.html'); await bereit(p).catch(() => {}); ok('Symbol öffnet die Startseite ohne Internet', await knopf(p, 'Lernzeit starten').isVisible() && (await stand(p)).tasks.length === 2); await p.context().close();
  },
  // Homescreen-App: Statusleiste und Ränder tragen überall die Farbe der Seite. Welche Regeln iOS anwendet, steht in src/lib/rand.web.tsx.
  async nahtlos() {
    const rgb = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`, FARBE = { light: '#FFF6F1', dark: '#221823' }, GRUEN = '#5fa443';
    const html = readFileSync(join(site, 'app/index.html'), 'utf8'); ok('Kein veralteter Stil für die Statusleiste, Ränder nutzbar', !/status-bar-style/.test(html) && /viewport-fit=cover/.test(html) && /apple-mobile-web-app-capable/.test(html));
    // Oberstes festes Element in der Mitte, 4 Pixel unter dem Rand: Daran liest iOS ab 26 die Farbe ab.
    const lies = (p) => p.evaluate(() => { const fest = [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.position === 'fixed' && r.top <= 4 && r.bottom > 4 && r.left <= innerWidth / 2 && r.right > innerWidth / 2; }).sort((a, b) => (+getComputedStyle(b).zIndex || 0) - (+getComputedStyle(a).zIndex || 0))[0], r = fest?.getBoundingClientRect(); return { kante: fest && getComputedStyle(fest).backgroundColor, gross: !!r && r.width >= innerWidth * .9 && r.height > 10, html: getComputedStyle(document.documentElement).backgroundColor, body: getComputedStyle(document.body).backgroundColor, meta: [...document.querySelectorAll('meta[name=theme-color]')].filter((m) => !m.media || matchMedia(m.media).matches)[0]?.content }; });
    const passt = (x, f, seite = f) => x.gross && x.kante === rgb(f) && x.meta === f && x.html === rgb(seite) && x.body === rgb(seite);
    for (const art of ['dark', 'light']) {
      const o = await open({ colorScheme: art, javaScriptEnabled: false }), v = await lies(o); ok(`${art}: Farbe steht schon vor dem Programmstart`, passt(v, FARBE[art]), JSON.stringify(v)); await o.context().close();
      const p = await open({ stand: { ...voll, activeRun: { id: 'r', start: now - 5 * M, endAt: now + 40 * M, plannedMin: 45, category: null, strict: false, pomodoro: null } }, colorScheme: art, stunde: 12 }); await knopf(p, 'Beenden').waitFor();
      const f = FARBE[art], aus = []; for (const n of ['Lernen', 'Social', 'Garten', 'Planer', 'Erfolge']) { await tab(p, n).click(); await p.waitForTimeout(250); const x = await lies(p); if (!passt(x, n === 'Garten' ? GRUEN : f, f)) aus.push(n + JSON.stringify(x)); }
      for (const n of ['settings', 'setup', 'gibtsnicht']) { await p.goto(U + n); await p.waitForTimeout(600); const x = await lies(p); if (!passt(x, f)) aus.push(n + JSON.stringify(x)); }
      ok(`${art}: Statusleiste passt auf jeder Seite`, !aus.length, aus.join(' ').slice(0, 400));
      await p.goto(U); await knopf(p, 'Beenden').click(); await p.waitForTimeout(500); const d = await lies(p), soll = '#' + [1, 3, 5].map((i) => Math.round(parseInt(f.slice(i, i + 2), 16) * .55).toString(16).padStart(2, '0')).join('');
      await knopf(p, 'Weiterlernen').click(); await p.waitForTimeout(600); const z = await lies(p); ok(`${art}: Dialog dunkelt die Leiste mit ab und gibt sie zurück`, d.gross && d.kante === rgb(soll) && passt(z, f), JSON.stringify([d, z]).slice(0, 300));
      const g = art === 'dark' ? 'light' : 'dark'; await p.emulateMedia({ colorScheme: g }); await p.waitForTimeout(400); ok(`${art} → ${g}: Leiste folgt bei offener App`, passt(await lies(p), FARBE[g])); await p.context().close();
    }
  },
  // Abends wird der Garten dunkel: Die Leiste geht mit, auch beim Lichtschalter, und hat dieselbe Farbe wie der Rasen darunter.
  async abendgarten() {
    const leiste = (p) => p.evaluate(() => [getComputedStyle([...document.querySelectorAll('.rand')].at(-1)).backgroundColor.match(/\d+/g).map(Number), document.querySelector('meta[name=theme-color]').content]);
    for (const [n, stunde, soll] of [['Tag', 12, [95, 164, 67]], ['Dämmerung', 20, [67, 123, 59]], ['Nacht', 23, [39, 82, 51]]]) {
      const p = await open({ stand: voll, stunde, pfad: 'garten' }); let f; for (let q = 0; q < 200 && !(f = p.frames().find((x) => /lerngarten/.test(x.url()))); q++) await p.waitForTimeout(50); await f.waitForFunction(() => window.__garten?.gezeigt(), null, { timeout: 30000 }); await p.waitForTimeout(300);
      const passt = ([k, m], s) => k.every((x, i) => Math.abs(x - s[i]) <= 1) && m === '#' + k.map((x) => x.toString(16).padStart(2, '0')).join(''), l = await leiste(p); ok(`Statusleiste im Garten: ${n}`, passt(l, soll), JSON.stringify(l));
      const hell = stunde <= 20; await f.getByRole('button', { name: hell ? 'Nacht machen' : 'Tag machen' }).click(); await p.waitForTimeout(400); const s = await leiste(p); ok(`Lichtschalter nimmt die Leiste mit: ${n}`, passt(s, hell ? [39, 82, 51] : [95, 164, 67]), JSON.stringify(s));
      await tab(p, 'Planer').click(); await p.waitForTimeout(300); const w = await leiste(p); await tab(p, 'Garten').click(); await p.waitForTimeout(500); const z = await leiste(p); ok(`Andere Seite in Seitenfarbe, zurück im Garten wieder nach der Uhr: ${n}`, w[1].toLowerCase() === '#fff6f1' && passt(z, soll) && !p.errs.length, JSON.stringify([w, z])); await p.context().close();
    }
  },
  // Abstände zu Uhr, Dynamic Island und Home-Balken: genau einmal, im Hoch- und Querformat
  async raender() {
    for (const [n, w, h, i] of [['iPhone SE', 375, 667, { top: 20, bottom: 0, left: 0, right: 0 }], ['Dynamic Island', 393, 852, { top: 59, bottom: 34, left: 0, right: 0 }], ['Homescreen iOS 26', 402, 812, { top: 0, bottom: 34, left: 0, right: 0 }], ['Querformat', 852, 393, { top: 0, bottom: 21, left: 59, right: 59 }]]) {
      const p = await open({ t: chromium, stand: voll, viewport: { width: w, height: h }, pfad: 'plan' }), k = await p.context().newCDPSession(p); await k.send('Emulation.setSafeAreaInsetsOverride', { insets: i }); await p.reload(); await p.getByText('Aufgaben, Prüfungen und Abgaben').waitFor(); const aus = [];
      const kopf = await p.getByText('Aufgaben, Prüfungen und Abgaben').evaluate((e) => { while (e && getComputedStyle(e).borderRadius !== '26px') e = e.parentElement; return e.getBoundingClientRect().top; }); if (Math.abs(kopf - i.top - 12) > 1) aus.push(`oben ${kopf}`);
      const leiste = await tab(p, 'Planer').evaluate((e) => { const r = e.getBoundingClientRect(), l = e.querySelector('div[dir]')?.getBoundingClientRect() ?? r; return { unten: innerHeight - l.bottom, breit: document.documentElement.scrollWidth <= innerWidth }; }); if (leiste.unten < i.bottom || leiste.unten > i.bottom + 24 || !leiste.breit) aus.push('Reiter ' + JSON.stringify(leiste));
      await p.goto(U + 'garten'); let f; for (let q = 0; q < 200 && !(f = p.frames().find((x) => /lerngarten/.test(x.url()))); q++) await p.waitForTimeout(50); await f.waitForFunction(() => document.querySelector('#orte button'), null, { timeout: 30000 }); await p.waitForTimeout(400);
      const g = await f.evaluate(() => ({ banner: document.getElementById('banner').getBoundingClientRect().toJSON(), knopf: document.querySelector('#orte button').getBoundingClientRect().left })); if (g.banner.top < i.top + 8 || g.banner.top > i.top + 16 || g.banner.left < i.left + 8 || g.knopf < i.left + 8) aus.push('Garten ' + JSON.stringify([g.banner.top, g.banner.left, g.knopf]));
      await p.goto(U + 'settings'); await p.getByText(/Erfolge zu entdecken/).waitFor(); await p.getByText(/Erfolge zu entdecken/).scrollIntoViewIfNeeded(); const s = await p.evaluate(() => { const l = [...document.querySelectorAll('div')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight).sort((a, b) => b.clientHeight - a.clientHeight)[0]; l.scrollTop = 1e6; const t = [...document.querySelectorAll('div[dir]')].find((e) => /zu entdecken/.test(e.textContent) && !e.children.length); return { bisUnten: Math.round(innerHeight - l.getBoundingClientRect().bottom), ende: Math.round(innerHeight - t.getBoundingClientRect().bottom) }; }); if (s.bisUnten !== 0 || s.ende < i.bottom + 16) aus.push('Einstellungen ' + JSON.stringify(s));
      ok(`Ränder ${n}: nichts verdeckt, kein doppelter Abstand`, !aus.length, aus.join(' ')); await p.context().close();
    }
  },
  async kurz() {
    const p = await open({ stand: { version: 2, activeRun: { id: 'r', start: Date.now() - 15000, endAt: now + 90 * M, plannedMin: 90, category: null, strict: false, pomodoro: null } } }); await knopf(p, 'Beenden').click(); const t = await p.getByText('Unter einer Minute wird nichts gespeichert').isVisible(); await knopf(p, 'Beenden').last().click(); await p.waitForTimeout(300);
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
  async sicherungVoll() {
    // Umfangreiche Daten sichern, in ein leeres Gerät einspielen, Feld für Feld vergleichen, neu starten, wieder vergleichen.
    const { defaultState, unlockedAchievements } = await import('../src/lib/core.js'), g = defaultState(), alt = { ...g, sessions: sitz(400, 45).map((x, i) => ({ ...x, category: ['Didaktik', 'Größe & „Maß“', null][i % 3], pomodoro: i % 4 === 0, strict: i % 5 === 0, completed: i % 7 !== 0 })), tasks: Array.from({ length: 40 }, (_, i) => ({ id: 't' + i, text: `Aufgabe ${i} 🌹 <b>`, day: i % 2 ? '2027-01-0' + (1 + (i % 9)) : null, done: i % 3 === 0 })), exams: [{ id: 'e', text: 'Pädagogik', ts: now + 9 * D }], deadlines: [{ id: 'd', text: 'Hausarbeit', ts: now + 30 * D }], notes: 'Zeile 1\nZeile 2 "Zitat" \\ 🌻', breaksTaken: 12, messageIndex: 77, blockedCount: 31, garten: { funde: ['katze', 'teich'], federn: ['2026-12-01', '2026-12-02'] }, settings: { ...g.settings, name: 'Änne', dailyGoalMin: 95, pomodoro: { focusMin: 30, breakMin: 7 }, categories: ['Didaktik', 'Größe & „Maß“'], allowedVideos: ['jNQXAC9IVRw'], blockWhen: 'focus', allowLearningVideos: true } }; alt.unlocked = unlockedAchievements(alt, now);
    const gleich = (a, b) => { const f = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, f(v[k])])) : Array.isArray(v) ? v.map(f) : v); return JSON.stringify(f(a)) === JSON.stringify(f(b)); };
    const p = await open({ pfad: 'settings', stand: alt }), [d] = await Promise.all([p.waitForEvent('download'), knopf(p, 'Daten exportieren').click()]), datei = readFileSync(await d.path()); ok('Sicherung enthält alles', gleich(JSON.parse(datei), alt), (datei.length / 1024).toFixed(0) + ' KB');
    const q = await open({ pfad: 'settings' }), spiele = async (buffer) => { const [w] = await Promise.all([q.waitForEvent('filechooser'), knopf(q, 'Sicherung einspielen').click()]); await w.setFiles({ name: 's.json', mimeType: 'application/json', buffer }); await q.waitForTimeout(500); };
    await spiele(datei); ok('Einspielen: Feld für Feld gleich', gleich(await stand(q), alt)); await q.goto(U); await bereit(q); await q.reload(); await bereit(q); await tab(q, 'Erfolge').click(); await q.getByText('900 Blumen').or(q.getByText(/\d+ Blumen/)).first().waitFor(); ok('Nach Neustart immer noch gleich', gleich(await stand(q), alt)); await q.goto(U + 'settings');
    for (const [n, b] of [['leer', ''], ['abgeschnitten', datei.subarray(0, 900)], ['Liste statt Objekt', '[1,2]'], ['ohne Lernzeiten', '{"settings":{}}'], ['Bild', Buffer.from([137, 80, 78, 71, 0, 1, 2])]]) { await spiele(Buffer.from(b)); ok(`Ungültige Sicherung (${n}) lässt Daten unberührt`, gleich(await stand(q), alt) && await q.getByText(/keine Sicherung/).isVisible()); }
    await spiele(Buffer.from(JSON.stringify({ version: 1, settings: { name: 'Luisa' }, sessions: sitz(3) }))); const s = await stand(q); ok('Ältere Sicherung (Version 1) wird ergänzt', s.version === 2 && s.settings.name === 'Isi' && s.sessions.length === 3 && s.settings.dailyGoalMin === 120 && !q.errs.length, q.errs[0]);
  },
  async speicherVoll() {
    const p = await open({ stand: voll }); await bereit(p); await p.evaluate(() => { window.voll = true; const o = Storage.prototype.setItem; Storage.prototype.setItem = function (...a) { if (window.voll) throw new DOMException('voll', 'QuotaExceededError'); return o.apply(this, a); }; });
    await knopf(p, '15 Min.').click(); await knopf(p, 'Lernzeit starten').click(); await knopf(p, 'Beenden').waitFor(); await knopf(p, 'Beenden').click(); await knopf(p, 'Beenden').last().click(); await bereit(p); const w = await p.getByText(/lässt sich nichts speichern/).first().isVisible().catch(() => false); ok('Voller Speicher: App läuft weiter und sagt es', w && !p.errs.length, p.errs[0]);
    await p.evaluate(() => { window.voll = false; }); await tab(p, 'Planer').click(); await p.getByPlaceholder('Nur auf diesem Gerät').fill('neu'); await tab(p, 'Lernen').click(); await p.waitForTimeout(300); ok('Hinweis verschwindet, sobald Speichern klappt', !(await p.getByText(/lässt sich nichts speichern/).count()) && (await stand(p)).notes === 'neu' && (await stand(p)).sessions.length === 20);
  },
  async instagramSuche() {
    // Nachgebaute Seite unter Instagram-Adressen, kein Aufruf bei Instagram: Empfehlungen bleiben weg, gesuchte Beiträge sichtbar, Reels überall weg.
    const c = await (await start(chromium)).newContext({ serviceWorkers: 'block' }), p = await c.newPage(), skript = readFileSync(new URL('../public/luisa-filter.user.js', import.meta.url), 'utf8'); await p.route('**/*', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><body><script>${skript.replace(/<\/script/gi, '<\\/script')}</script><a id="post" href="/p/abc/">Beitrag</a><a id="reel" href="/reel/abc/">Reel</a><video id="video">x</video></body>` }));
    const zeigt = async (pfad) => { await p.goto('https://www.instagram.com' + pfad); await p.waitForTimeout(400); return p.evaluate(() => ['post', 'reel', 'video'].filter((i) => getComputedStyle(document.getElementById(i)).display !== 'none').join()); }, soll = { '/explore/': '', '/explore/search/': '', '/explore/tags/didaktik/': 'post', '/explore/locations/1/berlin/': 'post', '/explore/search/keyword/?q=didaktik': 'post' }, ist = {}; for (const k in soll) ist[k] = await zeigt(k); ok('Instagram: gesuchte Beiträge sichtbar, Empfehlungen und Reels nicht', JSON.stringify(ist) === JSON.stringify(soll), JSON.stringify(ist)); await c.close();
  },
  async nachholen() {
    // Speicher voll, danach wieder frei, niemand tippt mehr etwas: Die App holt das Speichern von selbst nach.
    const c = await (await start(chromium)).newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' }), p = await c.newPage(); await p.clock.install({ time: now }); await p.goto(U); await bereit(p); await tab(p, 'Planer').click(); await p.evaluate(() => { const o = Storage.prototype.setItem; window.voll = true; Storage.prototype.setItem = function (...a) { if (window.voll) throw new DOMException('voll', 'QuotaExceededError'); return o.apply(this, a); }; });
    await p.getByPlaceholder('Was steht an?').fill('kommt nach'); await knopf(p, 'Hinzufügen').click(); await p.clock.runFor(31000); const hinweis = await p.getByText(/versucht es weiter/).last().isVisible(); await p.evaluate(() => { window.voll = false; }); await p.clock.runFor(31000); const s = await stand(p); ok('Speichern wird von selbst nachgeholt', hinweis && s?.tasks?.[0]?.text === 'kommt nach' && !(await p.getByText(/versucht es weiter/).count())); await c.close();
  },
  async kopie() {
    // Beschädigte Daten, und die Kopie lässt sich nicht anlegen: Das Original bleibt unangetastet. Danach: „Alles löschen“ entfernt auch Kopien.
    const roh = JSON.stringify({ ...voll, tasks: [...voll.tasks, { text: 5 }] }), c = await (await start(chromium)).newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage(); await p.goto(U + 'manifest.webmanifest'); await p.evaluate(([k, r]) => localStorage.setItem(k, r), [K, roh]); await p.addInitScript(() => { const o = Storage.prototype.setItem; window.zu = !sessionStorage.getItem('frei'); Storage.prototype.setItem = function (k, v) { if (window.zu && String(k).includes('-defekt')) throw new DOMException('voll', 'QuotaExceededError'); return o.call(this, k, v); }; });
    await p.goto(U); await bereit(p); await tab(p, 'Planer').click(); await p.getByPlaceholder('Nur auf diesem Gerät').last().fill('neu'); await p.waitForTimeout(300); ok('Kopie scheitert: Original wird nicht überschrieben, Hinweis erscheint', await p.evaluate((k) => localStorage.getItem(k), K) === roh && await p.getByText(/nichts überschrieben/).last().isVisible());
    // „Alles löschen“ löscht auch in diesem Zustand wirklich
    p.on('dialog', (d) => d.accept()); await p.goto(U + 'settings'); await knopf(p, 'Alles löschen').click(); await p.waitForTimeout(400); const nach = await p.evaluate((k) => localStorage.getItem(k), K); ok('Alles löschen wirkt auch, wenn die Kopie nicht ging', !!nach && !nach.includes('Kapitel 3'), nach?.slice(0, 80));
    // Wieder Platz: Kopie und Speichern werden nachgeholt, ohne Neustart
    await p.evaluate(([k, r]) => localStorage.setItem(k, r), [K, roh]); await p.goto(U); await bereit(p); await tab(p, 'Planer').click(); await p.getByPlaceholder('Nur auf diesem Gerät').last().fill('später'); await p.evaluate(() => { window.zu = false; document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(600); ok('Wieder Platz: erst die Kopie, dann wird gespeichert', await p.evaluate((k) => localStorage.getItem(k + '-defekt'), K) === roh && (await stand(p)).notes === 'später' && (await stand(p)).sessions.length === 20 && !(await p.getByText(/nichts überschrieben/).count())); await p.evaluate(([k, r]) => { localStorage.removeItem(k + '-defekt'); localStorage.setItem(k, r); }, [K, roh]);
    await p.evaluate(() => sessionStorage.setItem('frei', '1')); await p.goto(U); await bereit(p); await p.waitForTimeout(300); const da = await p.evaluate((k) => localStorage.getItem(k + '-defekt'), K) === roh; await p.goto(U + 'settings'); await knopf(p, 'Alles löschen').click(); await p.waitForTimeout(400); ok('Alles löschen entfernt auch die Kopie', da && await p.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('defekt')).length) === 0); await c.close();
  },
  async uhrZu() {
    // Uhr zwei Stunden zurück, während die App geschlossen war: Die Lernzeit dauert höchstens so lange wie geplant.
    const t = now, p = await open({ stand: { ...voll, activeRun: { id: 's1', start: t + 100 * M, endAt: t + 125 * M, plannedMin: 25, category: null, strict: false, pomodoro: null } } }); const z = await p.getByRole('timer').innerText(); ok('Uhr bei geschlossener App zurück: Restzeit wie geplant', /^2[45]:\d\d$/.test(z), z);
  },
  async rueckgaengig() {
    const p = await open({ stand: voll }); await bereit(p); await tab(p, 'Planer').click(); const vorher = JSON.stringify((await stand(p)).tasks.map((t) => [t.id, t.text, t.day ?? null, !!t.done])); await p.getByRole('button', { name: 'Kapitel 3 lesen löschen' }).click(); const weg = (await stand(p)).tasks.length; await knopf(p, 'Rückgängig').click(); await p.waitForTimeout(200); const s = await stand(p); ok('Gelöschte Aufgabe lässt sich zurückholen, an derselben Stelle', weg === 1 && JSON.stringify(s.tasks.map((t) => [t.id, t.text, t.day ?? null, !!t.done])) === vorher && !(await knopf(p, 'Rückgängig').count()), JSON.stringify(s.tasks));
  },
  async schlaf() {
    // Ein schlafendes Fenster bekommt keine storage-Meldung. Beim Aufwachen darf es den neueren Stand nicht überschreiben.
    const p = await open({ stand: voll }); await bereit(p); await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.notes = 'von anderem Fenster'; localStorage.setItem(k, JSON.stringify(s)); document.dispatchEvent(new Event('visibilitychange')); }, K); await p.waitForTimeout(300); await knopf(p, '15 Min.').click(); await knopf(p, 'Lernzeit starten').click(); await p.waitForTimeout(300); ok('Aufgewachtes Fenster überschreibt neueren Stand nicht', (await stand(p)).notes === 'von anderem Fenster', (await stand(p)).notes);
  },
  async speicherVollWach() {
    // Was nicht gespeichert werden konnte, darf beim Zurückkehren nicht verworfen werden.
    const p = await open({ stand: voll }); await bereit(p); await tab(p, 'Planer').click(); await p.evaluate(() => { const o = Storage.prototype.setItem; window.voll = true; Storage.prototype.setItem = function (...a) { if (window.voll) throw new DOMException('voll', 'QuotaExceededError'); return o.apply(this, a); }; }); await p.getByPlaceholder('Was steht an?').fill('nur im Speicher'); await knopf(p, 'Hinzufügen').click(); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(400); const a = await p.getByText('nur im Speicher').isVisible(), w = await p.getByText(/lässt sich nichts speichern/).last().isVisible(); ok('Nicht Gespeichertes bleibt nach dem Zurückkehren da, Hinweis auch im Planer', a && w);
  },
  async uhr() {
    const c = await (await start(chromium)).newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' }), p = await c.newPage(), t0 = new Date('2026-12-28T15:00:00+01:00').getTime(); await p.clock.install({ time: t0 }); await p.goto(U); await bereit(p); await knopf(p, '25 Min.').click(); await knopf(p, 'Lernzeit starten').click(); await p.clock.runFor(20 * M); const zeit = () => p.getByRole('timer').innerText(); ok('Nach 20 Minuten stehen noch 5 an', /^0(4:5|5:0)\d$/.test(await zeit()), await zeit());
    await p.clock.setSystemTime(t0 - 40 * M); await p.clock.runFor(2000); const z = await zeit(); await knopf(p, 'Beenden').click(); await knopf(p, 'Beenden').last().click(); await p.clock.runFor(500); const m = (await stand(p)).sessions[0]?.actualMin; ok('Uhr eine Stunde zurück: Restzeit und gelernte Minuten bleiben', /^0(4:5|5:0)\d$/.test(z) && m >= 19 && m <= 20, `${z}, gespeichert ${m}`); await c.close();
  },
  async uhrZweiFenster() {
    const c = await (await start(chromium)).newContext({ locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' }), t0 = new Date('2026-12-28T15:00:00+01:00').getTime(), neu = async () => { const p = await c.newPage(); await p.clock.install({ time: t0 }); await p.goto(U); return p; }, a = await neu(); await knopf(a, '25 Min.').click(); await knopf(a, 'Lernzeit starten').click(); const b = await neu(); await knopf(b, 'Beenden').waitFor();
    // B schläft (seine Uhr steht), A lernt weiter und gleicht die zurückgestellte Uhr aus. Dann wacht B auf.
    await b.evaluate(() => { window.addEventListener('storage', (e) => e.stopImmediatePropagation(), true); }); await a.clock.runFor(10 * M); await a.clock.setSystemTime(t0 - 50 * M); await a.clock.runFor(5 * M); await b.clock.setSystemTime(t0 - 45 * M); await b.clock.runFor(2000); const s = await stand(b), z = await b.getByRole('timer').innerText().catch(() => 'beendet'); ok('Uhr zurück mit zwei Fenstern: wird nur einmal ausgeglichen', s.sessions.length === 0 && /^(09|10):/.test(z), z); await c.close();
  },
  async gartenVoll() {
    const s = sitz(66, 60), p = await open({ stand: { ...voll, sessions: s } }); await bereit(p); const a = await p.innerText('body'); await knopf(p, 'Lernzeit starten').click(); await knopf(p, 'Beenden').waitFor(); const b = await p.innerText('body'); await tab(p, 'Erfolge').click(); await p.waitForTimeout(300); const c = await p.innerText('body'); ok('Voller Garten verspricht keine weiteren Blumen', a.includes('Dein Garten ist komplett') && !/wächst eine neue|wachsen \d+ neue/.test(a) && !b.includes('Hier wächst') && c.includes('194 Blumen'), (/\d+ Blumen/.exec(c) ?? [])[0]);
  },
  async schaltjahr() {
    const p = await open({ pfad: 'plan' }); await knopf(p, 'Prüfung').click(); await p.getByPlaceholder('Welche Prüfung?').fill('x'); await p.getByPlaceholder(/Tag/).fill('29.2.'); await knopf(p, 'Hinzufügen').click(); await p.waitForTimeout(200); const d = new Date((await stand(p)).exams[0]?.ts); ok('29.2. ohne Jahr findet das nächste Schaltjahr', d.getMonth() === 1 && d.getDate() === 29 && d > new Date(), String(d.getFullYear()));
  },
  async platzhalter() {
    const p = await open({ stand: { ...voll, settings: { name: 'Änne' } } }), schlecht = []; for (const pfad of ['', 'social', 'plan', 'progress', 'settings', 'setup', 'garten']) { await p.goto(U + pfad); await p.waitForTimeout(500); const t = (await p.innerText('body')) + (await p.evaluate(() => [...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')).join('\n'))); const m = /\{\w+\}|\bundefined\b|\bnull\b|\bNaN\b|\[object/.exec(t); if (m) schlecht.push(pfad + ': ' + m[0]); } ok('Nirgends {name}, undefined, null oder NaN', !schlecht.length, schlecht.join(' '));
  },
  async takt() {
    // Während der Lernzeit darf nur zeichnen, was Sekunden zeigt.
    const p = await open({ stand: { ...voll, sessions: sitz(1000), activeRun: { id: 'r', start: now, endAt: now + 90 * M, plannedMin: 90, category: null, strict: false, pomodoro: null } } }); await knopf(p, 'Beenden').waitFor(); await tab(p, 'Erfolge').click(); await tab(p, 'Planer').click(); await tab(p, 'Lernen').click(); await p.waitForTimeout(800);
    const n = await p.evaluate(() => new Promise((r) => { let n = 0; const o = Date.prototype.toLocaleDateString; Date.prototype.toLocaleDateString = function (...a) { n++; return o.apply(this, a); }; setTimeout(() => r(n), 4200); })); ok('Andere Seiten rechnen während der Lernzeit nicht im Sekundentakt mit', n === 0, `Datumsberechnungen in 4 s: ${n}`);
  },
  async filter() {
    // Eigene Testseiten unter den echten Adressen; es geht keine Anfrage an Instagram.
    const quelle = readFileSync(fileURLToPath(new URL('../public/luisa-filter.user.js', import.meta.url)), 'utf8'), c = await (await start(webkit)).newContext(), p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
    await c.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body><a id="b" href="/p/1/">Beitrag</a><a id="r" href="/reels/">Reels</a><a id="g" href="https://www.instagram.com/x/reels/">geteilt</a><video id="v"></video>' })); await p.addInitScript(quelle);
    const zu = () => p.locator('#luisa-block').isVisible(), IG = 'https://www.instagram.com', da = (id) => p.locator(id).isVisible();
    await p.goto(IG + '/direct/inbox/'); ok('Nachrichten offen, geteilter Link im Chat sichtbar', !(await zu()) && await da('#g') && !(await da('#r'))); await p.evaluate(() => history.pushState({}, '', '/reel/X/')); ok('Reel per Seitenwechsel sofort gesperrt', await zu()); const t = await p.locator('#luisa-block').innerText();
    await p.evaluate(() => { history.replaceState({}, '', '/reel/X/?a=1'); window.__luisaFilter.update({ active: true, messages: ['anders'] }); }); await p.waitForTimeout(400); ok('Spruch wechselt nicht mitten im Lesen', (await p.locator('#luisa-block').innerText()) === t && !/\{name\}|undefined|NaN/.test(t));
    await p.getByRole('button', { name: 'Zu den Nachrichten' }).click(); await p.waitForURL(IG + '/direct/inbox/'); await p.waitForTimeout(300); const a = !(await zu()); await p.goBack().catch(() => {}); await p.waitForTimeout(300); ok('„Zurück“ führt nicht wieder in die Sperre', a && !(await zu()), p.url());
    await p.goto(IG + '/explorewithlea/'); const x = await da('#b'); await p.goto(IG + '/explore/'); ok('Profil „explorewithlea“ zeigt Beiträge, Empfehlungen bleiben weg', x && !(await da('#b')));
    await p.evaluate(() => window.__luisaFilter.update({ active: true, focus: true, endAt: Date.now() + 9e4, messages: [] })); await p.goto('https://m.youtube.com/shorts/a'); await p.evaluate(() => window.__luisaFilter.update({ active: true, focus: true, endAt: Date.now() + 60500, messages: [] })); await p.getByText('Noch 2 Min. Lernzeit').waitFor({ timeout: 3000 }); await p.getByText('Noch 1 Min. Lernzeit').waitFor({ timeout: 4000 }); await p.evaluate(() => window.__luisaFilter.update({ active: false })); ok('Restzeit läuft mit, Ende der Lernzeit gibt frei', !(await zu()) && !p.errs.length, p.errs[0]);
  },
  async zweiEnde() {
    // Zwei offene Fenster, eine Lernzeit endet: gezählt wird sie einmal, auch die Pomodoro-Pause.
    const t = Date.now(), a = await open({ stand: { ...voll, activeRun: { id: 'r', start: t - 60 * M + 6000, endAt: t + 6000, plannedMin: 60, category: null, strict: false, pomodoro: { focusMin: 25, breakMin: 5 } } } }), b = await a.context().newPage(); await b.goto(U); await knopf(a, 'Beenden').waitFor(); await a.waitForTimeout(8000); const s = await stand(a), n = s.sessions.filter((x) => x.id === 'r'); ok('Lernzeit endet in zwei Fenstern: einmal gezählt', n.length === 1 && n[0].actualMin === 50 && s.breaksTaken === 2 && !s.activeRun && !a.errs.length, JSON.stringify([n.length, n[0]?.actualMin, s.breaksTaken]));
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
  async tippflaechen() {
    const p = await open({ stand: voll, viewport: { width: 320, height: 568 } }), schlecht = []; for (const pfad of ['', 'social', 'plan', 'progress', 'settings', 'setup']) { await p.goto(U + pfad); await p.waitForTimeout(500); if (!pfad) await p.getByText('Ohne Fach').click(); schlecht.push(...await p.evaluate((pfad) => [...document.querySelectorAll('[role=button],[role=checkbox]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.width < 43.5 || r.height < 43.5); }).map((e) => `${pfad}: ${e.getAttribute('aria-label') ?? e.textContent} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`), pfad)); if (['plan', 'progress'].includes(pfad)) { const h = await p.evaluate(() => { const e = document.querySelector('[role=heading]'); return Math.round(e.getBoundingClientRect().height); }); if (h > 40) schlecht.push(`${pfad}: Überschrift bricht um (${h} px)`); } } ok('Tippflächen mindestens 44 px, Überschriften ganz (320 px)', !schlecht.length, schlecht.slice(0, 6).join(' | '));
    const q = await open({ viewport: { width: 360, height: 640 } }); await bereit(q); const u = (n) => q.evaluate((n) => [[...document.querySelectorAll('[role=button]')].find((e) => e.textContent === n).getBoundingClientRect().bottom, document.querySelector('[role=tablist]').getBoundingClientRect().top].map(Math.round), n), a = await u('Lernzeit starten'); await knopf(q, 'Lernzeit starten').click(); await knopf(q, 'Beenden').waitFor(); const b = await u('Beenden'); ok('Kleines Android (360 × 640): Starten und Beenden ohne Scrollen', a[0] <= a[1] && b[0] <= b[1], `${a} ${b}`);
  },
  // Beide Zeichenwege: Grafikkarte (#gl) und Canvas 2D (#2d).
  async gartenRuhig() { for (const w of ['#gl', '#2d']) await ruhig(w); },
  async gartenNetz() { for (const w of ['#gl', '#2d']) await netz(w); },
  async haengt() {
    let an = false; const s = await server(() => (an ? 'haengt' : null)), p = await open({ t: chromium, url: s.url }); await bereit(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); an = true; const t = Date.now(); const da = await p.reload({ timeout: 9000 }).then(() => knopf(p, 'Lernzeit starten').waitFor({ timeout: 6000 })).then(() => true, () => false); ok('Netz hängt: App startet trotzdem in unter 8 s', da, da ? Date.now() - t + ' ms' : 'gar nicht'); await p.context().close(); s.zu();
  },
  async neueFassung() {
    let neu = false; const sw = readFileSync(join(site, 'app/sw.js'), 'utf8'), s = await server((f) => (!neu ? null : f.endsWith('/sw.js') ? sw.replace(/self\.__V__='\w+'/, "self.__V__='neuneuneu1'").replace(/"[^"]*plan-[^"]*\.js",/, '') : /plan-\w+\.js/.test(f) ? 404 : null)), p = await open({ t: chromium, url: s.url });
    await bereit(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); neu = true; await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); await new Promise((ok) => { const f = () => caches.keys().then((k) => (k.some((x) => x.includes('neuneuneu1')) && r.active && !r.installing && !r.waiting ? setTimeout(ok, 800) : setTimeout(f, 200))); f(); }); });
    await tab(p, 'Planer').click(); const da = await p.getByPlaceholder('Was steht an?').waitFor({ timeout: 5000 }).then(() => true, () => false); ok('Neue Fassung während die App offen ist: Seiten öffnen weiter', da && !p.errs.length, p.errs[0]?.slice(0, 120)); await p.context().close(); s.zu();
  },
};
/** Das Bild, wie es auf dem Bildschirm steht. Ein Aufruf in der Seite würde sie selbst neu zeichnen lassen und Fehler verdecken. */
async function foto(p, b, h) { const png = (await p.screenshot()).toString('base64'); return p.evaluate(async ([png, b, h]) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = b; c.height = h; const x = c.getContext('2d'); x.drawImage(i, 0, 0, b, h); return [...x.getImageData(0, 0, b, h).data]; }, [png, b, h]); }
async function ruhig(w = '#gl') {
    // iPhone-Einstellung „Bewegung reduzieren“: Der Garten steht still, muss aber auf alles reagieren.
    const p = await open({ t: chromium, pfad: 'lerngarten/index.html' + w, reducedMotion: 'reduce' }), bild = async () => { const f = await foto(p, 40, 40); return f.reduce((a, v) => a + v, 0) / 6400; };
    await p.evaluate(() => { __garten.nacht(0); setzeStand({ minuten: 300 }); }); await p.waitForTimeout(4500); const hell = await bild(); await p.getByRole('button', { name: 'Nacht machen' }).click(); await p.waitForTimeout(300); const dunkel = await bild(); ok(w + ' Bewegung reduziert: Nacht wird sofort gezeichnet', dunkel < hell - 15, `${hell.toFixed(0)} → ${dunkel.toFixed(0)}`);
    await p.evaluate(() => new Promise((r) => { const [n, x, y] = DATEN.plan.plaetze[0]; __garten.flug(x, y, 60); setTimeout(() => { const [a, b] = __garten.bild(x, y, .4); __garten.katzen().length; __garten.tipp(a, b); setTimeout(r, 300); }, 300); })); const b = await p.locator('.blase').first().boundingBox(); ok(w + ' Bewegung reduziert: Sprechblase steht im Bild', !!b && b.x >= 0 && b.y >= 0 && b.x + b.width <= 390, JSON.stringify(b && [Math.round(b.x), Math.round(b.y)])); await p.waitForTimeout(3500);
    const cam = () => p.evaluate(() => __garten.cam.u.toFixed(1)), u = new Set([await cam()]); await p.getByRole('button', { name: 'Rundgang' }).click(); for (let i = 0; i < 9; i++) { await p.waitForTimeout(1000); u.add(await cam()); } ok(w + ' Bewegung reduziert: Rundgang geht weiter', u.size >= 3, [...u].join(' ')); await p.context().close();
  }
async function netz(w = '#gl') {
    let weg = true, n = 0; const s = await server((f) => (f.includes('/bild/') && (n++, weg) ? 404 : null)), c = await (await start(chromium)).newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage(); await p.goto(s.url + 'lerngarten/index.html' + w); await p.evaluate(() => { __garten.nacht(0); setzeStand({ minuten: 900 }); __garten.flug(0, 0, 70); }); await p.waitForTimeout(3500); ok(w + ' Garten ohne Netz: klare Meldung, keine Flut von Anfragen', n < 150 && await p.getByText(/lädt nicht/).isVisible(), `${n} Anfragen in 3,5 s`);
    weg = false; await p.evaluate(() => dispatchEvent(new Event('online'))); const t0 = Date.now(); await p.waitForFunction(() => __garten.gezeigt(), null, { polling: 100, timeout: 6000 }).catch(() => {}); const dauer = Date.now() - t0; await p.waitForTimeout(1500); const da = await p.evaluate(() => [getComputedStyle(document.getElementById('laden')).opacity, performance.getEntriesByType('resource').length]); const a = await foto(p, 390, 844), farben = (() => { const s = new Set(); for (let i = 0; i < 200; i++) { const o = (((i * 211) % 844) * 390 + (i * 97) % 390) * 4, d = a.slice(o, o + 3); s.add((d[0] >> 4) + '.' + (d[1] >> 4) + '.' + (d[2] >> 4)); } return s.size; })(); ok(w + ' Garten holt fehlende Bilder nach, sobald das Netz da ist', da[0] === '0' && farben > 25, `${farben} Farbtöne, nach ${dauer} ms`); await c.close(); s.zu();
  }
const wahl = process.argv.slice(2), list = Object.entries(T).filter(([n]) => !wahl.length || wahl.includes(n)), spaeter = list.filter(([n]) => /^(viel|garten(Ruhig|Netz))$/.test(n)); for (const e of spaeter) list.splice(list.indexOf(e), 1);
await Promise.all([0, 1, 2, 3].map(async () => { for (let e; (e = list.shift());) await e[1]().catch((x) => ok(e[0], false, x.message.slice(0, 250))); }));
/* Die nachgeahmte Grafikkarte belegt alle Kerne, diese Tests laufen deshalb allein, ebenso die Zeitmessung mit 5000 Lernzeiten, sonst messen die anderen zu lange Zeiten. */
for (const e of spaeter) await e[1]().catch((x) => ok(e[0], false, x.message.slice(0, 250)));
for (const b of Object.values(browser)) await (await b.catch(() => null))?.close(); haupt.zu(); console.log(bad ? `${bad} Fehler` : 'Alles in Ordnung'); process.exit(bad ? 1 : 0);

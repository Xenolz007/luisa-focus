// Filter an nachgebauten Seiten in WebKit und Chromium, ganz ohne Netz: node --test tests/filterseiten.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { chromium, webkit, devices } from 'playwright';
const engine = readFileSync(process.env.ENGINE ?? createRequire(import.meta.url).resolve('../filter/engine.js'), 'utf8').replace(/\nmodule\.exports[^\n]*/, '');
const IG = 'https://www.instagram.com', YT = 'https://m.youtube.com', TT = 'https://www.tiktok.com', AN = { active: true, focus: false, learnVideos: false, allowedVideos: ['frei1234567'], messages: ['Weiter so'] };
const nav = '<nav><a href="/">Start</a><a href="/reels/" id="tab">Reels</a><a href="/direct/inbox/">Chats</a></nav>', b = (h) => '<!doctype html><html><body style="margin:0">' + h + '</body></html>';
const SEITEN = {
  [IG + '/']: nav + '<a href="/reels/?next=x" id="tab2">R</a><article id="foto"><a href="/p/A/">Foto</a></article><article id="reel"><a href="/reel/B/">Reel</a></article>',
  [IG + '/direct/t/1/']: nav + '<p id="text">Hallo</p><a id="geteilt" href="/reel/B/">Geteiltes Reel</a><a id="profil" href="/lea/">Lea</a><textarea id="feld"></textarea>',
  [IG + '/lea/']: nav + '<a id="ptab" href="/lea/reels/">Reels</a><a id="post" href="/p/A/">Foto</a>',
  [IG + '/explore/search/keyword']: nav + '<a id="post" href="/p/A/">Foto</a><a id="r" href="/reel/B/">Reel</a>',
  [IG + '/explore/']: nav + '<a id="post" href="/p/A/">Foto</a><input id="suche">',
  [IG + '/p/A/']: '<link rel="canonical" href="' + IG + '/p/A/"><p id="text">Beitrag</p><video></video>',
  [IG + '/p/B/']: '<p>Beitrag</p><video></video><script>setTimeout(()=>{const l=document.createElement("link");l.rel="canonical";l.href="' + IG + '/reel/B/";document.head.append(l)},300)</script>',
  [YT + '/']: '<ytm-rich-grid-renderer id="feed">Feed</ytm-rich-grid-renderer><a id="suche" href="/results?search_query=a">Suche</a>',
  [YT + '/watch']: '<div class="html5-video-player" id="pl"><video id="v"></video></div><ytm-item-section-renderer id="vor" section-identifier="related-items">Vorschläge</ytm-item-section-renderer>',
  [YT + '/live/frei1234567']: '<ytm-item-section-renderer id="vor" section-identifier="related-items">Vorschläge</ytm-item-section-renderer><p id="text">Video</p>',
  [YT + '/results']: '<ytm-video-with-context-renderer id="kurz"><a href="/shorts/x">S</a></ytm-video-with-context-renderer><ytm-video-with-context-renderer id="lang"><a href="/watch?v=x">V</a></ytm-video-with-context-renderer>',
  [TT + '/search']: '<a id="profil" href="/@lea">Lea</a>', [TT + '/@lea']: '<p id="text">Lea</p><a id="vid" href="/@lea/video/1">V</a>', [TT + '/messages']: '<p id="text">Chats</p>',
};
const browser = {}, weiter = (ziel) => ({ contentType: 'text/html', body: b('<script>location.replace(' + JSON.stringify(ziel) + ')</script>') }); // Playwright kann in WebKit keine 302 nachstellen
after(() => Promise.all(Object.values(browser).map(async (x) => (await x).close())));
async function seite(typ, url, opts = AN) {
  const c = await (await (browser[typ.name()] ??= typ.launch())).newContext({ ...devices['iPhone 15'] }), p = await c.newPage();
  await c.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.href.startsWith('https://vm.tiktok.com/')) return r.fulfill(weiter(TT + '/@lea/video/1')); if (u.pathname === '/share/abc/') return r.fulfill(weiter(IG + '/reel/B/')); return r.fulfill({ contentType: 'text/html; charset=utf-8', body: b(SEITEN[u.origin + u.pathname] ?? '<p id="text">Seite</p><video></video>') }); });
  await p.addInitScript(`${engine}\nwindow.__meldungen=[];window.ReactNativeWebView={postMessage:(m)=>window.__meldungen.push(m)};luisaInstall(${JSON.stringify(opts)});`);
  await p.goto(url); await p.waitForTimeout(350); return p;
}
const zu = (p) => p.evaluate(() => !!document.getElementById('luisa-block')), da = (p, id) => p.evaluate((i) => !!document.getElementById(i)?.getClientRects().length, id);
const warte = (p) => p.waitForTimeout(400), schieb = async (p, u) => { await p.evaluate((x) => history.pushState({}, '', x), u); await warte(p); };
for (const typ of [webkit, chromium]) {
  const t = (n, f) => test(`${typ.name()}: ${n}`, f);
  t('Instagram Start: Reels-Tab und Reels weg, Fotos und Nachrichten da', async () => { const p = await seite(typ, IG + '/'); assert.deepEqual([await zu(p), await da(p, 'tab'), await da(p, 'tab2'), await da(p, 'reel'), await da(p, 'foto')], [false, false, false, false, true]); });
  t('Instagram Unterhaltung: alles sichtbar, geteiltes Reel sperrt, Zurück führt in die Unterhaltung', async () => {
    const p = await seite(typ, IG + '/direct/t/1/'); assert.ok(await da(p, 'text') && await da(p, 'geteilt') && await da(p, 'feld') && !(await zu(p))); await p.fill('#feld', 'Probe'); assert.equal(await p.inputValue('#feld'), 'Probe');
    await p.click('#geteilt'); await warte(p); assert.ok(await zu(p)); await p.goBack(); await warte(p); assert.ok(!(await zu(p)) && await da(p, 'text')); });
  t('Instagram Profil: Wechsel ohne Neuladen sperrt und gibt wieder frei', async () => {
    const p = await seite(typ, IG + '/lea/'); assert.ok(await da(p, 'post') && !(await da(p, 'ptab'))); for (const u of ['/lea/reel/B/', '/REELS/?hl=de', '/%72eel/%E0%A4%A']) { await schieb(p, u); assert.ok(await zu(p), u); await schieb(p, '/lea/'); assert.ok(!(await zu(p)), u); } });
  t('Instagram Suche: Stichwort ohne Schrägstrich bleibt nicht leer, Empfehlungen bleiben weg', async () => {
    const p = await seite(typ, IG + '/explore/search/keyword?q=didaktik'); assert.ok(await da(p, 'post') && !(await da(p, 'r'))); const q = await seite(typ, IG + '/explore/'); assert.ok(!(await da(q, 'post')) && await da(q, 'suche')); });
  t('Instagram Beitrag: Foto offen, Reel unter /p/ gesperrt, alte Angaben sperren nichts Falsches', async () => {
    const p = await seite(typ, IG + '/p/A/'); assert.ok(!(await zu(p))); const q = await seite(typ, IG + '/p/B/'); await warte(q); assert.ok(await zu(q)); await schieb(q, '/p/A/'); assert.ok(!(await zu(q)));
    const aus = await seite(typ, IG + '/p/B/', { ...AN, active: false }); await warte(aus); assert.ok(!(await zu(aus))); });
  t('Geteilte Links: Ziel nach der Weiterleitung wird geprüft', async () => { for (const u of [IG + '/share/abc/', 'https://vm.tiktok.com/ZM1/']) assert.ok(await zu(await seite(typ, u)), u); });
  t('Lernen und Freizeit: „Nur beim Lernen“ schaltet in der offenen Seite um', async () => {
    const p = await seite(typ, IG + '/reel/B/', { ...AN, active: false }); assert.ok(!(await zu(p))); const setze = async (o) => { await p.evaluate((x) => window.__luisaFilter.update(x), o); await warte(p); };
    await setze({ ...AN, focus: true, endAt: Date.now() + 6e5 }); assert.ok(await zu(p)); assert.match(await p.innerText('#luisa-block'), /Noch 10 Min/); assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Zu den Nachrichten');
    await setze({ ...AN, active: false }); assert.ok(!(await zu(p))); assert.equal((await p.evaluate(() => window.__meldungen)).length, 1); });
  t('YouTube: Feed, Vorschläge und Shorts weg, Suche und freigegebene Videos da', async () => {
    const p = await seite(typ, YT + '/'); assert.ok(!(await da(p, 'feed')) && await da(p, 'suche')); const s = await seite(typ, YT + '/results?search_query=a'); assert.ok(!(await da(s, 'kurz')) && await da(s, 'lang'));
    const l = await seite(typ, YT + '/live/frei1234567', { ...AN, focus: true }); assert.ok(!(await zu(l)) && !(await da(l, 'vor')) && await da(l, 'text')); assert.ok(await zu(await seite(typ, YT + '/watch?v=anderes1234', { ...AN, focus: true }))); assert.ok(await zu(await seite(typ, YT + '/@lea/shorts'))); });
  t('YouTube: Ende der Werbung erreicht den Player, Ende des Videos nicht', async () => {
    const p = await seite(typ, YT + '/watch?v=x'); const n = (w) => p.evaluate((w) => { const v = document.getElementById('v'); let n = 0; v.onended = () => n++; document.getElementById('pl').classList.toggle('ad-showing', w); v.dispatchEvent(new Event('ended')); return n; }, w); assert.equal(await n(true), 1); assert.equal(await n(false), 0); });
  t('Vollbild endet, wenn die Sperre greift', async () => {
    const p = await seite(typ, YT + '/watch?v=x'); await p.evaluate(() => { let voll = true; const v = document.getElementById('v'); Object.defineProperty(v, 'webkitDisplayingFullscreen', { get: () => voll }); v.webkitExitFullscreen = () => { voll = false; }; }); await schieb(p, '/shorts/x'); assert.equal(await p.evaluate(() => document.getElementById('v').webkitDisplayingFullscreen), false); });
  t('TikTok: Suche, Profil, Nachrichten offen, Video gesperrt, zurück offen', async () => {
    const p = await seite(typ, TT + '/search'); await p.click('#profil'); await warte(p); assert.ok(!(await zu(p))); await p.click('#vid'); await warte(p); assert.ok(await zu(p)); await p.goBack(); await warte(p); assert.ok(!(await zu(p)) && await da(p, 'text')); assert.ok(!(await zu(await seite(typ, TT + '/messages')))); });
}

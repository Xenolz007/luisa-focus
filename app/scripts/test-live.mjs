// Prüft den Filter an den echten Seiten in WebKit (Safari-Kern), ohne Anmeldung.
import { webkit, devices } from 'playwright';
import { readFileSync } from 'node:fs';
const script = readFileSync(new URL('../public/luisa-filter.user.js', import.meta.url), 'utf8');
const shots = process.argv[2];
const b = await webkit.launch();
const blocked = (p) => p.evaluate(() => !!document.getElementById('luisa-block'));
const vis = (p, s) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).length, s);
let bad = 0;
const ok = (n, c, x = '') => { console.log(c ? 'OK  ' : 'FEHL', n, x); if (!c) bad++; };
async function page(url, filter = true) {
  const c = await b.newContext({ ...devices['iPhone 15'], locale: 'de-DE' }); const p = await c.newPage();
  if (filter) await p.addInitScript(script);
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 }); await p.waitForTimeout(6000); return p;
}
const cases = {
  async igReels() { const p = await page('https://www.instagram.com/reels/'); ok('IG /reels gesperrt', await blocked(p)); ok('IG kein Video läuft', await p.evaluate(() => [...document.querySelectorAll('video')].every((v) => v.paused))); if (shots) await p.screenshot({ path: shots + '/block.png' }); },
  async igProfile() { const p = await page('https://www.instagram.com/instagram/'); ok('IG Profil offen', !(await blocked(p)) && (await p.innerText('body')).includes('Follower'));
    await p.evaluate(() => history.pushState({}, '', '/reel/ABC/')); await p.waitForTimeout(400); ok('IG Wechsel im Betrieb zu Reel gesperrt', await blocked(p));
    await p.evaluate(() => history.pushState({}, '', '/direct/inbox/')); await p.waitForTimeout(400); ok('IG Nachrichten danach wieder offen', !(await blocked(p))); },
  async igHome() { const p = await page('https://www.instagram.com/'); ok('IG Start offen, Reels-Tab weg', !(await blocked(p)) && await vis(p, 'a[href="/reels/"]') === 0); },
  async igHomeOhne() { const p = await page('https://www.instagram.com/', false); ok('Gegenprobe: ohne Filter Reels-Tab da', await vis(p, 'a[href="/reels/"]') > 0); },
  async ytShorts() { const p = await page('https://m.youtube.com/'); ok('YT Start offen', !(await blocked(p))); await p.evaluate(() => history.pushState({}, '', '/shorts/RbLuyyP69Mw')); await p.waitForTimeout(400); ok('YT Shorts gesperrt', await blocked(p)); },
  async ytSearch() { const p = await page('https://m.youtube.com/results?search_query=didaktik'); const s = await vis(p, 'a[href^="/shorts"]'), v = await vis(p, 'a[href^="/watch"]'); ok('YT Suche ohne Shorts, mit Videos', s === 0 && v > 0, `shorts=${s} videos=${v}`); ok('YT Shorts-Tab weg', !(await p.evaluate(() => [...document.querySelectorAll('ytm-pivot-bar-item-renderer')].some((e) => e.innerText.trim() === 'Shorts' && e.getClientRects().length)))); if (shots) await p.screenshot({ path: shots + '/ytsearch.png' }); },
  async ytSearchOhne() { const p = await page('https://m.youtube.com/results?search_query=didaktik', false); ok('Gegenprobe: ohne Filter Shorts da', await vis(p, 'a[href^="/shorts"]') > 0); },
  async ytWatch() { const p = await page('https://m.youtube.com/watch?v=jNQXAC9IVRw'); const n = await vis(p, 'ytm-video-with-context-renderer'); ok('YT Video offen, Vorschläge weg', !(await blocked(p)) && n === 0, `vorschlaege=${n}`); },
  async ttFeed() { const p = await page('https://www.tiktok.com/'); ok('TT Feed gesperrt', await blocked(p)); },
  async ttProfile() { const p = await page('https://www.tiktok.com/@tiktok'); ok('TT Profil offen', !(await blocked(p)), p.url().slice(0, 60)); },
  async ttSearch() { const p = await page('https://www.tiktok.com/search'); ok('TT Suche offen', !(await blocked(p)), p.url().slice(0, 60)); },
};
await Promise.all(Object.entries(cases).map(([n, f]) => f().catch((e) => ok(n, false, e.message.split('\n')[0]))));
await b.close(); console.log(bad ? `${bad} Fehler` : 'Alles in Ordnung'); process.exit(bad ? 1 : 0);

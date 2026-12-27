import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { luisaDecide } = createRequire(import.meta.url)('../filter/engine.js');
const on = { active: true, focus: true, learnVideos: false, allowedVideos: ['abc123'] };
const reason = (u, o = on) => luisaDecide(u, o)?.reason ?? null;
const IG = 'https://www.instagram.com', YT = 'https://m.youtube.com', TT = 'https://www.tiktok.com';

test('Instagram: Reels gesperrt', () => {
  for (const p of ['/reels/', '/reels/ABC/', '/reel/ABC/', '/reels/audio/1/', '/luisa/reel/ABC/', '/luisa/reels/', '/tv/X/', '/u/reels/']) assert.equal(reason(IG + p), 'reels', p);
});
test('Instagram: Nachrichten, Profile, Beiträge, Suche, Storys, Login erlaubt', () => {
  for (const p of ['/', '/direct/inbox/', '/direct/t/123/', '/u/direct/', '/u/profile/', '/luisa/', '/reelsfan/', '/p/ABC/', '/luisa/p/ABC/', '/explore/', '/explore/search/', '/stories/luisa/1/', '/accounts/login/?next=/reels/']) assert.equal(reason(IG + p), null, p);
});
test('YouTube: Shorts und Trends immer, Videos nur in der Lernzeit gesperrt', () => {
  assert.equal(reason(YT + '/shorts/x'), 'shorts'); assert.equal(reason(YT + '/feed/trending'), 'feed');
  assert.equal(reason(YT + '/watch?v=zzz'), 'video'); assert.equal(reason('https://youtu.be/zzz'), 'video');
  assert.equal(reason(YT + '/watch?v=abc123'), null); assert.equal(reason('https://youtu.be/abc123'), null);
  assert.equal(reason(YT + '/watch?v=zzz', { ...on, learnVideos: true }), null);
  assert.equal(reason(YT + '/watch?v=zzz', { ...on, focus: false }), null);
  assert.equal(reason(YT + '/results?search_query=a'), null); assert.equal(reason(YT + '/'), null);
});
test('TikTok: Feed und Videos gesperrt, Postfach, Profile, Suche erlaubt', () => {
  for (const p of ['/', '/foryou', '/de-DE/', '/following', '/discover', '/explore', '/live', '/@a/video/1', '/tag/x', '/music/x']) assert.equal(reason(TT + p), 'feed', p);
  for (const p of ['/inbox', '/messages', '/@a', '/profile', '/search?q=a', '/login/phone', '/de-DE/inbox']) assert.equal(reason(TT + p), null, p);
});
test('Ausgeschaltet oder fremde Seite: nichts gesperrt', () => {
  assert.equal(reason(IG + '/reels/', { ...on, active: false }), null);
  assert.equal(reason('https://uni-example.de/reels/'), null); assert.equal(reason('https://notinstagram.com/reels/'), null); assert.equal(reason('kaputt'), null);
});
test('Nutzerskript ist gültiges JavaScript und aktuell', () => {
  const s = readFileSync(new URL('../public/luisa-filter.user.js', import.meta.url), 'utf8');
  new Function(s); assert.ok(s.startsWith('// ==UserScript==')); assert.ok(!s.includes('module.exports'));
});

test('Sperrbildschirm zeigt nirgends den Platzhalter {name}', async () => {
  const { readFileSync } = await import('node:fs');
  assert.doesNotMatch(readFileSync(new URL('../public/luisa-filter.user.js', import.meta.url), 'utf8'), /\{name\}/);
  assert.match(readFileSync(new URL('../src/app/browser/[service].tsx', import.meta.url), 'utf8'), /messages: C\.MESSAGES\.map\(\(_, i\) => C\.messageAt\(i, st\.name\)\)/);
});
test('Filter-Browser bleibt auf erlaubten Seiten', async () => {
  const { readFileSync } = await import('node:fs'), q = /const m = (\/.*?\/i)\.exec/.exec(readFileSync(new URL('../src/lib/services.ts', import.meta.url), 'utf8'))[1], re = new Function('return ' + q)();
  const erlaubt = (u) => { const m = re.exec(u); return !!m && ['instagram.com'].some((h) => m[1].toLowerCase() === h || m[1].toLowerCase().endsWith('.' + h)); };
  for (const u of ['https://www.instagram.com/direct/', 'https://instagram.com', 'https://INSTAGRAM.com:443/x?y']) assert.ok(erlaubt(u), u);
  for (const u of ['https://instagram.com:x@fremd.de/', 'https://instagram.com@fremd.de/', 'https://instagram.com.fremd.de/', 'https://xinstagram.com/', 'http://instagram.com/', 'https://instagram.com\\@fremd.de/']) assert.ok(!erlaubt(u), u);
});
test('Schreibweisen und Umwege: Reels und Videos bleiben zu, Erlaubtes bleibt offen', () => {
  for (const p of ['//reels/', '/%72eels/', '/REELS/', '/reel/A//']) assert.equal(reason(IG + p), 'reels', p);
  for (const u of ['https://www.facebook.com/reel/1', 'https://m.facebook.com/watch/?v=1', 'https://www.facebook.com/reels/']) assert.equal(reason(u), 'reels', u);
  for (const u of ['https://www.facebook.com/login.php', 'https://m.facebook.com/dialog/oauth', 'https://www.facebook.com/', IG + '/explorewithlea/', IG + '/reels.fan/', IG + '/tv.fan/', IG + '/%E0%A4%A']) assert.equal(reason(u), null, u);
  for (const p of ['/v/zzz', '/e/zzz', '/clip/zzz', '/watch/zzz']) assert.equal(reason(YT + p), 'video', p);
  assert.equal(reason('https://music.youtube.com/watch?v=zzz'), 'video'); assert.equal(reason('https://youtu.be/abc123/'), null);
  for (const p of ['/about', '/community-guidelines']) assert.equal(reason(TT + p), null, p);
});
test('Links nach draußen: Weiterleitungen werden erkannt, App-Links bleiben beim Filter', () => {
  const quelle = readFileSync(new URL('../src/lib/services.ts', import.meta.url), 'utf8'), re = new Function('return ' + /istWeiterleitung = \(url: string\) => (\/.*\/i)\.test/.exec(quelle)[1])();
  for (const u of ['https://l.instagram.com/?u=https%3A%2F%2Funi.de', 'https://l.facebook.com/l.php?u=x', 'https://www.youtube.com/redirect?q=x']) assert.ok(re.test(u), u);
  for (const u of ['https://www.instagram.com/lea/', 'https://fremd.de/?l.instagram.com/', 'https://l.instagram.com.fremd.de/']) assert.ok(!re.test(u), u);
  assert.match(readFileSync(new URL('../src/app/browser/[service].tsx', import.meta.url), 'utf8'), /originWhitelist=\{\['\*'\]\}/);
});
// Neu in 3.8
const lade = async () => { // services.ts ohne Typen laden
  const q = readFileSync(new URL('../src/lib/services.ts', import.meta.url), 'utf8').replace(/^import type.*$/m, ''), ts = (await import('typescript')).default;
  return import('data:text/javascript,' + encodeURIComponent(ts.transpileModule(q, { compilerOptions: { module: 'ESNext', target: 'ES2022' } }).outputText));
};
test('Reels: kaputte Zeichen, Punkt am Seitennamen, Kurz- und Teilen-Links öffnen keine Lücke', () => {
  for (const u of [IG + '/%72eel/%E0%A4%A', 'https://www.instagram.com./reel/A/', 'https://instagr.am/reel/A', IG + '/share/reel/A/?igsh=1', IG + '/explore/reels/', IG + '/reels/?hl=de', IG + '/reel/A?utm_source=x#y', 'https://fb.watch/abc/', 'https://www.facebook.com/share/r/A/', 'https://www.facebook.com/share/v/A/', 'https://m.facebook.com/lea/videos/1/']) assert.equal(reason(u), 'reels', u);
  for (const p of ['/share/A/', '/share/p/A/', '/explore/tags/reels/', '/explore/search/keyword?q=reels', '/direct/t/1/?x=/reel/A', '/challenge/', '/accounts/onetap/?next=/reels/', '/lea/tagged/']) assert.equal(reason(IG + p), null, p);
});
test('YouTube: Shorts-Seite eines Kanals gesperrt, andere Schreibweisen von Videos erkannt', () => {
  for (const p of ['/@lea/shorts', '/channel/UC1/shorts/', '/c/lea/shorts', '/source/x/shorts', '/Shorts/x', '/shorts?x=1']) assert.equal(reason(YT + p), 'shorts', p);
  for (const p of ['/@lea', '/@shorts', '/@lea/videos', '/@lea/shortsfan', '/playlist?list=x', '/redirect?q=x', '/watch?v=abc123&list=x&t=5s', '/live/abc123?si=1']) assert.equal(reason(YT + p), null, p);
  for (const p of ['/watch_popup?v=zzz', '/WATCH?v=zzz', '/Live/zzz']) assert.equal(reason(YT + p), 'video', p);
});
test('TikTok: geteilte Kurzlinks und Links nach draußen laufen durch, Sprachpfade in jeder Schreibweise', () => {
  for (const p of ['/t/ZT1/', '/link/v2?target=https%3A%2F%2Funi.de', '/DE/inbox', '/zh-Hant-TW/search?q=a', '/de-de/@lea', '/@lea?lang=de']) assert.equal(reason(TT + p), null, p);
  for (const p of ['/t', '/DE', '/zh-Hant-TW/foryou', '/de-DE/@lea/video/1?is_from_webapp=1', '/@lea/photo/1', '/@lea/live']) assert.equal(reason(TT + p), 'feed', p);
  assert.equal(reason('https://vm.tiktok.com/ZM1/'), null);
});
test('Links zwischen den Diensten behalten den Filter, fremde nicht', async () => {
  const S = await lade(), id = (u) => S.dienstFuer(u)?.id ?? null;
  for (const [u, d] of [['https://www.instagram.com/reel/A/', 'instagram'], ['http://instagr.am/p/A', 'instagram'], ['https://youtu.be/x', 'youtube'], ['https://YOUTUBE.com/shorts/x', 'youtube'], ['https://vm.tiktok.com/x/', 'tiktok'], ['https://uni.de/?u=instagram.com', null], ['https://xyoutube.com/', null], ['https://youtube.com.fremd.de/', null], ['https://youtube.com@fremd.de/', null], ['https://www.google.com/', null]]) assert.equal(id(u), d, u);
  const yt = S.SERVICES.find((x) => x.id === 'youtube');
  assert.equal(S.startAdresse(yt), 'https://m.youtube.com/'); assert.equal(S.startAdresse(yt, '/results?search_query=a'), 'https://m.youtube.com/results?search_query=a');
  assert.equal(S.startAdresse(yt, 'https://youtu.be/x?t=5'), 'https://youtu.be/x?t=5'); assert.equal(S.startAdresse(yt, encodeURIComponent('https://youtu.be/x?q=a%26b')), 'https://youtu.be/x?q=a%26b');
  for (const p of ['//fremd.de', 'https://fremd.de/', 'https%3A%2F%2Ffremd.de', 'javascript:alert(1)', 'https://youtube.com@fremd.de/']) assert.equal(S.startAdresse(yt, p), 'https://m.youtube.com/', p);
  assert.ok(S.istWeiterleitung('https://www.tiktok.com/link/v2?target=x'));
  for (const u of ['https://applink.instagram.com/x', 'https://apps.apple.com/de/app/x', 'https://tiktok.onelink.me/x']) assert.ok(S.istAppWerbung(u), u);
  for (const u of ['https://uni.de/applink.html', 'https://uni.de/?ref=onelink.me']) assert.ok(!S.istAppWerbung(u), u);
});
test('ScreenZen-Vorbereitung: aus und unsichtbar, richtiger Kurzbefehl bei Start, Ende, Abbruch, Neustart und Notfall', async () => {
  const S = await import('../src/lib/sperrhilfe.js'), run = { id: 'r1', endAt: 1000 }, h = S.liesHilfe({ an: true, start: ' Lernen & los ', ende: 'Schluss' });
  assert.match(readFileSync(new URL('../src/app/setup.tsx', import.meta.url), 'utf8'), /SPERRHILFE_TEST: boolean = false/);
  assert.deepEqual(S.liesHilfe('kaputt'), { an: false, start: '', ende: '', offen: null });
  assert.equal(S.naechsterSchritt({ ...h, an: false }, run, 0), null); assert.equal(S.naechsterSchritt(h, null, 0), null); assert.equal(S.naechsterSchritt({ ...h, start: ' ' }, run, 0), null);
  assert.equal(S.naechsterSchritt(h, run, 0).url, 'shortcuts://run-shortcut?name=Lernen%20%26%20los');
  const offen = S.liesHilfe(JSON.parse(JSON.stringify(S.nachSchritt(h, 'start', run)))); // übersteht den Neustart
  assert.equal(offen.offen, 'r1'); assert.equal(S.naechsterSchritt(offen, run, 0), null);
  assert.equal(S.naechsterSchritt(offen, null, 0).name, 'Schluss', 'Abbruch'); assert.equal(S.naechsterSchritt(offen, run, 1000).art, 'ende', 'abgelaufen');
  assert.equal(S.naechsterSchritt({ ...offen, an: false }, null, 0).art, 'ende', 'ausgeschaltet, Ende steht noch aus');
  assert.equal(S.naechsterSchritt(offen, { id: 'r2', endAt: 9 }, 0), null, 'nächste Lernzeit läuft schon');
  assert.equal(S.naechsterSchritt({ ...offen, ende: '' }, null, 0).url, null, 'ohne Namen: von Hand');
  assert.equal(S.naechsterSchritt(S.nachSchritt(offen, 'ende', null), null, 0), null); assert.equal(S.notfall(offen).name, 'Schluss');
});

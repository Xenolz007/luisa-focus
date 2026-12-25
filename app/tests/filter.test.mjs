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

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

// Jede Grenze davor, genau und danach: Timer, Garten, alle Erfolge, Sicherung, Schadwerte, drei Jahre Nutzung. Nur ausgedachte Daten.
process.env.TZ = 'Europe/Berlin';
import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../src/lib/core.js'), { ARTEN } = await import('../src/lib/gartenarten.js'), M = 60000, T = new Date(2026, 0, 14, 10).getTime(); let nr = 0;
const S = (min, o = {}) => ({ id: 'a' + nr++, start: T, plannedMin: min, actualMin: min, completed: true, category: null, strict: false, pomodoro: false, endedAt: T + min * M, ...o });
const viele = (gesamt) => { const a = []; for (let i = 0; gesamt > 0; i++) { const q = Math.min(gesamt, 50); a.push(S(q, { start: T - i * 864e5, endedAt: T - i * 864e5 + q * M })); gesamt -= q; } return a; };
test('Timer: jede Dauer von 1 bis 600 Minuten, mit und ohne Pomodoro, auf die Minute genau', () => {
  for (let m = 1; m <= 600; m++) for (const p of [null, { focusMin: 25, breakMin: 5 }, { focusMin: 5, breakMin: 1 }, { focusMin: 120, breakMin: 60 }, { focusMin: 7, breakMin: 3 }]) {
    const r = C.createRun({ now: T, plannedMin: m, pomodoro: p }); let soll = 0; for (let i = 0; i < m; i++) if (!p || i % (p.focusMin + p.breakMin) < p.focusMin) soll++; // unabhängig nachgezählt
    const e = C.finishRun(r, T + m * M), k = C.finishRun(r, T + m * M - 1); assert.equal(e.actualMin, soll); assert.ok(e.completed && !k.completed && k.actualMin <= soll && k.actualMin >= soll - 1); assert.equal(C.finishRun(r, T + 1e10).actualMin, soll);
  }
});
test('Garten: alle Freischaltungen eine Minute davor, genau und danach, bis 1000 Stunden', () => {
  for (const g of [20, 60, 120, 300, 480, 600, 900, 1200, 1500, 1800, 2400, 3000, 3880, 6000, 30000, 60000]) for (const d of [-1, 0, 1]) {
    const t = g + d, s = viele(t), n = Math.min(194, Math.floor(t / 20)); assert.equal(C.sumMinutes(s), t); assert.equal(C.totals(s, T).total, t); assert.equal(C.byCategory(s).reduce((a, x) => a + x.minutes, 0), t); assert.equal(C.achievementContext({ ...C.defaultState(), sessions: s }).totalMin, t);
    assert.equal(C.gardenPlants(t).length, n); assert.equal(C.gardenDates(s).length, n); 
  } assert.deepEqual(C.MEILENSTEINE.map((m) => m.min).sort((a, b) => a - b), [...new Set(C.MEILENSTEINE.map((m) => m.min))].sort((a, b) => a - b)); assert.equal(ARTEN.length, 194);
});
test('Alle 19 Erfolge: knapp davor nicht, genau an der Grenze ja', () => {
  const hat = (st, id) => C.unlockedAchievements({ ...C.defaultState(), ...st }, T).includes(id), tage = (k) => Array.from({ length: k }, (_, i) => { const d = new Date(2026, 0, 14 - i, 10).getTime(); return S(1, { start: d, endedAt: d + M }); }), um = (h, m) => new Date(2026, 0, 14, h, m).getTime(), x = (k) => Array.from({ length: k }, (_, i) => 'x' + i), g = (funde, federn) => ({ garten: { funde: x(funde), federn: x(federn) } }), auf = (k) => ({ tasks: x(k).map((id) => ({ id, done: true })) }), fach = (...a) => ({ sessions: a.map((category) => S(5, { category })) }), se = (sessions) => ({ sessions });
  const paare = { first: [se([S(5, { completed: false })]), se([S(5)])], ten: [se(tage(9)), se(tage(10))], five_h: [se(viele(299)), se(viele(300))], twentyfive_h: [se(viele(1499)), se(viele(1500))], fifty_h: [se(viele(2999)), se(viele(3000))], hundred_h: [se(viele(5999)), se(viele(6000))], break: [{ breaksTaken: 0 }, { breaksTaken: 1 }], streak3: [se(tage(2)), se(tage(3))], streak7: [se(tage(6)), se(tage(7))], long: [se([S(89)]), se([S(90)])], garden10: [se(viele(199)), se(viele(200))], cats3: [fach('a', 'b'), fach('a', 'b', 'c')], goal: [se([S(119)]), se([S(120)])], todo: [auf(4), auf(5)], early: [se([S(5, { start: um(8, 0) })]), se([S(5, { start: um(7, 59) })])], night: [se([S(5, { endedAt: um(20, 59) })]), se([S(5, { endedAt: um(21, 0) })])], geheim3: [g(2, 0), g(3, 0)], geheim9: [g(8, 0), g(9, 0)], feder5: [g(0, 4), g(0, 5)] };
  assert.deepEqual(Object.keys(paare).sort(), C.ACHIEVEMENTS.map((a) => a.id).sort()); for (const [id, [davor, genau]] of Object.entries(paare)) { assert.equal(hat(davor, id), false, id); assert.equal(hat(genau, id), true, id); }
});
test('Serie und Wochenansicht über Zeitumstellung, Jahreswechsel und Schalttag', () => {
  for (const [y, mo, d] of [[2026, 2, 31], [2026, 9, 28], [2027, 0, 3], [2028, 2, 2]]) { const s = Array.from({ length: 7 }, (_, i) => { const t = new Date(y, mo, d - i, 0, 30).getTime(); return S(5, { start: t, endedAt: t + 5 * M }); }); assert.equal(C.streak(s, new Date(y, mo, d, 23, 59).getTime()), 7); assert.equal(C.achievementContext({ ...C.defaultState(), sessions: s }).bestStreak, 7); assert.ok(C.lastDays(s, new Date(y, mo, d, 12).getTime()).every((q) => q.minutes === 5)); }
});
const alles = () => ({ ...C.defaultState(), settings: { ...C.defaultState().settings, name: 'Test „ä“ 🌸', dailyGoalMin: 77, theme: 'dark', haptics: false, categories: ['Q', 'Ü'], pomodoro: { focusMin: 33, breakMin: 7 }, lastDuration: 111, lastCategory: 'Q', strictWaitSec: 22, allowLearningVideos: true, allowedVideos: ['abcdefghijk'], blockWhen: 'focus' }, sessions: viele(3900).map((s, i) => ({ ...s, category: i % 2 ? 'Q' : 'Ü', strict: i % 3 === 0, pomodoro: i % 5 === 0 })), tasks: Array.from({ length: 300 }, (_, i) => ({ id: 'i' + i, text: 'Aufgabe ' + i, day: '2028-02-29', done: i % 2 === 0 })), exams: [{ id: 'p', text: 'b', ts: T }], deadlines: [{ id: 'q', text: 'c', ts: T }], notes: 'Zeile „ä“ 🌸\u2028\n'.repeat(500), breaksTaken: 4, unlocked: C.ACHIEVEMENTS.map((a) => a.id), messageIndex: 9, blockedCount: 12, garten: { funde: ['baum', 'brunnen', 'feder', 'katze', 'kerne', 'laterne', 'taube', 'teich', 'vogel'], federn: ['2026-01-01', '2026-01-02'] } });
test('Sicherung: voller Garten, alle Erfolge und Geheimnisse, jedes Feld kommt gleich zurück', () => {
  const v = alles(); assert.equal(C.gardenPlants(C.sumMinutes(v.sessions)).length, 194); assert.deepEqual(C.mergeState(C.parseBackup(JSON.stringify(v))), v); assert.equal(C.hasLoss(v, C.mergeState(v)), false);
  const j = JSON.stringify({ ...v, notes: 'kurz', sessions: v.sessions.slice(0, 5), tasks: v.tasks.slice(0, 5) }); for (let i = 0; i < j.length; i++) assert.equal(C.parseBackup(j.slice(0, i)), null, 'abgeschnitten nach ' + i); assert.equal(C.istNeuer({ version: 3 }), true); assert.equal(C.istNeuer(v), false); assert.equal(C.istNeuer({}), false);
});
test('Schadwerte: unmögliche Zeiten fallen weg, doppelte Kennungen werden getrennt', () => {
  const s = C.mergeState({ sessions: [S(5, { start: 1e300 }), S(5, { endedAt: 1e300 })], exams: [{ id: 'g', text: 'x', ts: 1e300 }], tasks: [{ id: 'd', text: '1' }, { id: 'd', text: '2' }, { id: 'd', text: '3' }], unlocked: ['first', 'first'], garten: { funde: ['a', 'a'], federn: [] }, activeRun: { id: 'r', start: 1, endAt: 1e300, plannedMin: 5 } });
  assert.equal(s.sessions.length, 1); assert.equal(s.sessions[0].endedAt, T + 5 * M); assert.equal(s.exams.length, 0); assert.equal(new Set(s.tasks.map((t) => t.id)).size, 3); assert.deepEqual(s.unlocked, ['first']); assert.deepEqual(s.garten.funde, ['a']); assert.equal(s.activeRun, null); assert.deepEqual(C.mergeState(s), s, 'zweimal einlesen ändert nichts mehr');
});
test('Ein Tag, eine Woche, ein Monat, 100 Tage, ein Jahr, drei Jahre: Summen stimmen überall überein', () => {
  for (const tage of [1, 7, 30, 100, 365, 1096]) {
    const jetzt = new Date(2029, 5, 15, 20).getTime(), s = []; let soll = 0, heute = 0; for (let i = 0; i < tage; i++) for (const [h, m] of [[9, 25], [14, 45], [18, 10]]) { const d = new Date(jetzt); d.setDate(d.getDate() - i); d.setHours(h, 0, 0, 0); s.push(C.finishRun({ ...C.createRun({ now: d.getTime(), plannedMin: m, category: 'F' + h }) }, d.getTime() + m * M)); soll += m; if (!i) heute += m; }
    const t = C.totals(s, jetzt); assert.equal(t.total, soll); assert.equal(t.today, heute); assert.equal(C.streak(s, jetzt), tage); assert.equal(C.gardenPlants(soll).length, Math.min(194, Math.floor(soll / 20))); assert.equal(C.gardenDates(s).length, C.gardenPlants(soll).length); assert.equal(C.byCategory(s).reduce((a, x) => a + x.minutes, 0), soll); assert.equal(C.lastDays(s, jetzt).reduce((a, x) => a + x.minutes, 0), 80 * Math.min(7, tage)); assert.deepEqual(C.mergeState({ ...C.defaultState(), sessions: s }).sessions, s);
  }
});

// ---------- Timer, Speicher und Mitteilungen zusammen ----------
// Der echte store.tsx und notify.ts laufen in einem nachgebauten iPhone: Uhr, Speicher und Mitteilungen sind Attrappen, die sich wie die echten verhalten (geprüft an expo-notifications 58:
// gleiche Kennung ersetzt, Zeitpunkte werden beim Planen in eine Dauer umgerechnet, deshalb verschiebt eine verstellte Uhr sie nicht). Abstürze trennen die App von allem, was noch unterwegs war.
const { readFileSync } = await import('node:fs'), ts = (await import('typescript')).default, CORE = await import('../src/lib/core.js'), K = 'luisa-focus-v1';
const code = (n) => ts.transpileModule(readFileSync(new URL('../src/lib/' + n, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, STORE = code('store.tsx'), NOTIFY = code('notify.ts');
const ruhe = async () => { for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); };
class Handy {
  uhr = T; phys = 0; geplant = new Map(); gezeigt = []; speicher = new Map(); erlaubt = true; darfFragen = true; frage = null; app = null; planungen = 0; schreibzeit = 0; leseFehler = false;
  start() {
    const h = this, app = (this.app = { lebt: true, wecker: [], aktiv: [] }), nativ = (f) => (...a) => new Promise((gut, schlecht) => { if (app.lebt) try { gut(f(...a)); } catch (e) { schlecht(e); } });
    const wecker = (f, ms, jede) => { const w = { f, um: h.phys + (ms || 0), jede }; app.wecker.push(w); return w; }, stopp = (w) => { app.wecker = app.wecker.filter((x) => x !== w); }, Uhr = class extends Date { static now() { return h.uhr; } };
    const recht = () => ({ granted: h.erlaubt, canAskAgain: !h.erlaubt && h.darfFragen });
    const mitteilungen = { SchedulableTriggerInputTypes: { DATE: 'date' }, setNotificationHandler() {}, getPermissionsAsync: nativ(recht), requestPermissionsAsync: () => new Promise((r) => { h.frage = (ja) => { h.erlaubt = ja; h.darfFragen = false; h.frage = null; r(recht()); }; }),
      getAllScheduledNotificationsAsync: nativ(() => [...h.geplant].map(([identifier, m]) => ({ identifier, ...m }))), cancelScheduledNotificationAsync: nativ((id) => { h.geplant.delete(id); }), cancelAllScheduledNotificationsAsync: nativ(() => { h.geplant.clear(); }),
      scheduleNotificationAsync: nativ(({ identifier, content, trigger }) => { const dauer = Math.floor(trigger.date / 1000) * 1000 - h.uhr; if (dauer <= 0) throw new Error('Zeitpunkt vorbei'); const id = identifier ?? 'uuid' + ++nr; h.planungen++; h.geplant.set(id, { titel: content.title, um: h.phys + dauer }); if (h.geplant.size > 64) throw new Error('mehr als 64'); return id; }) };
    const ablage = { getItem: nativ((k) => { if (h.leseFehler) throw new Error('nicht lesbar'); return h.speicher.get(k) ?? null; }), removeItem: nativ((k) => { h.speicher.delete(k); }), setItem: (k, v) => new Promise((r) => wecker(() => { h.speicher.set(k, v); r(); }, h.schreibzeit)) };
    // Kleinstes React: ein Bauteil, neu gezeichnet nach jeder Änderung.
    const zellen = []; let z = 0, neu = false, nachher = []; const gleich = (a, b) => a && b && a.length === b.length && a.every((x, i) => Object.is(x, b[i])), zelle = (f) => (zellen[z] ??= f(), zellen[z++]);
    const react = { createContext: (v) => ({ Provider: {}, v }), useContext: (c) => c.v, useState: (a) => { const s = zelle(() => ({ v: typeof a === 'function' ? a() : a })); return [s.v, (x) => { const v = typeof x === 'function' ? x(s.v) : x; if (!Object.is(v, s.v)) { s.v = v; if (!neu) { neu = true; queueMicrotask(zeichne); } } }]; }, useRef: (v) => zelle(() => ({ current: v })),
      useMemo: (f, d) => { const s = zelle(() => ({})); if (!gleich(s.d, d)) { s.d = d; s.v = f(); } return s.v; }, useCallback: (f, d) => react.useMemo(() => f, d), useEffect: (f, d) => { const s = zelle(() => ({})); if (!gleich(s.d, d)) { s.d = d; nachher.push(() => { s.weg?.(); s.weg = f(); }); } } };
    const lade = (js, module) => { const e = {}; new Function('require', 'exports', 'setTimeout', 'setInterval', 'clearInterval', 'clearTimeout', 'Date', js)((n) => { if (!(n in module)) throw new Error('Modul fehlt: ' + n); return module[n]; }, e, (f, ms) => wecker(f, ms), (f, ms) => wecker(f, ms, ms), stopp, stopp, Uhr); return e; };
    const notify = (app.notify = lade(NOTIFY, { 'expo-notifications': mitteilungen })), store = lade(STORE, { react, 'react/jsx-runtime': { jsx: (type, props) => ({ type, props }) }, 'react-native': { Platform: { OS: 'ios' }, AppState: { addEventListener: (_, f) => { app.aktiv.push(f); return { remove() {} }; } } }, 'expo-haptics': {}, '@react-native-async-storage/async-storage': { __esModule: true, default: ablage }, './core.js': CORE, './notify': notify });
    const zeichne = () => { neu = false; if (!app.lebt) return; z = 0; const b = store.StoreProvider({ children: null }); app.s = b?.props.value; for (const f of nachher.splice(0)) f(); }; zeichne(); return this.vor(0);
  }
  /** Absturz oder Wegwischen: Was noch nicht im Speicher oder bei iOS angekommen ist, ist verloren. */
  ende() { this.app.lebt = false; this.app.wecker = []; this.app = null; return ruhe(); }
  /** Zeit vergeht. schlaf: iOS hält die App an, Mitteilungen kommen trotzdem. */
  async vor(ms, schlaf = false) {
    const ziel = this.phys + ms; await ruhe();
    for (;;) {
      const w = !schlaf && this.app?.wecker.filter((x) => x.um <= ziel).sort((a, b) => a.um - b.um)[0], m = [...this.geplant].filter(([, x]) => x.um <= ziel).sort((a, b) => a[1].um - b[1].um)[0], um = Math.max(this.phys, Math.min(w ? w.um : Infinity, m ? m[1].um : Infinity)); if (um === Infinity) break;
      this.uhr += um - this.phys; this.phys = um; if (m && m[1].um <= um) { this.geplant.delete(m[0]); this.gezeigt.push(m[1].titel); } else { if (w.jede) w.um = um + w.jede; else this.app.wecker = this.app.wecker.filter((x) => x !== w); w.f(); } await ruhe();
    }
    this.uhr += ziel - this.phys; this.phys = ziel; await ruhe();
  }
  async aktiv() { for (const f of this.app.aktiv) f('active'); await this.vor(100); }
  los(minutes, o = {}) { this.app.s.start({ minutes, category: null, strict: false, pomodoro: false, ...o }); }
  get stand() { return this.app.s.state; } get titel() { return [...this.geplant.values()].map((x) => x.titel); }
  get platte() { return JSON.parse(this.speicher.get(K)); }
}
const handy = async (o = {}) => { const h = Object.assign(new Handy(), o); await h.start(); return h; }, GUT = 'Geschafft, Isi', MIN = M;

test('Handy: Bildschirm gesperrt, ganz geschlossen, wieder offen: eine Mitteilung, jede Minute einmal', async () => {
  for (const zu of [false, true]) { const h = await handy(); h.los(25, { category: 'Didaktik' }); await h.vor(2000); if (zu) await h.ende(); await h.vor(40 * MIN, true); assert.deepEqual(h.gezeigt, [GUT]); if (zu) await h.start(); else await h.aktiv(); await h.vor(10000); assert.equal(h.stand.sessions.length, 1); assert.equal(h.stand.sessions[0].actualMin, 25); assert.equal(h.app.s.finished.session.actualMin, 25); await h.ende(); await h.start(); await h.vor(60 * MIN); assert.equal(h.stand.sessions.length, 1); assert.deepEqual(h.gezeigt, [GUT]); }
});
test('Handy: offen bis zum Ende, auch mit Pomodoro: jede Mitteilung genau einmal, in der richtigen Reihenfolge', async () => {
  const h = await handy(); h.los(60, { pomodoro: true }); await h.vor(61 * MIN); assert.deepEqual(h.gezeigt, ['Pause', 'Weiter geht’s', 'Pause', GUT]); assert.equal(h.stand.sessions[0].actualMin, 50); assert.equal(h.stand.breaksTaken, 2); assert.equal(h.geplant.size, 0);
});
test('Handy: Nach dem Beenden kommt nichts mehr, auch bei offener Frage nach der Erlaubnis und schnellem Wechsel', async () => {
  const h = await handy(); h.los(25); await h.vor(5000); h.app.s.stop(); await h.vor(60 * MIN); assert.deepEqual(h.gezeigt, []);
  for (let i = 0; i < 20; i++) { h.los(25, { pomodoro: i % 2 === 0 }); if (i % 3) await h.vor(i * 7); h.app.s.stop(); if (i % 4) await h.vor(1); } await h.vor(60 * MIN); assert.deepEqual(h.gezeigt, []);
  h.los(25); h.app.s.stop(); await h.vor(3); h.los(15); await h.vor(20 * MIN); assert.deepEqual(h.gezeigt, [GUT]);
  const f = await handy({ erlaubt: false }); f.los(25); await f.vor(2000); assert.ok(f.frage); f.app.s.stop(); await f.vor(1000); f.frage(true); await f.vor(60 * MIN); assert.deepEqual(f.gezeigt, []); assert.equal(f.planungen, 0, 'gar nicht erst geplant');
});
test('Handy: Absturz an jeder Stelle beim Starten und Beenden: nie eine Mitteilung ohne Lernzeit, nie eine Lernzeit ohne Mitteilung', async () => {
  for (const schreibzeit of [0, 5, 40]) for (const warten of [0, 1, 4, 6, 39, 41, 100]) for (const beenden of [false, true]) {
    const h = await handy({ schreibzeit }); h.los(25); if (beenden) { await h.vor(1000); h.app.s.stop(); } if (warten) await h.vor(warten); await h.ende();
    const lief = !!h.speicher.get(K) && !!h.platte.activeRun, was = `Schreiben ${schreibzeit} ms, Absturz nach ${warten} ms, beendet ${beenden}`; if (!lief) assert.equal(h.geplant.size, 0, 'geplant ohne Lernzeit: ' + was);
    await h.start(); await h.vor(1000); assert.deepEqual(h.titel, lief ? [GUT] : [], was); await h.vor(30 * MIN); assert.equal(h.stand.sessions.length, lief ? 1 : 0, was); assert.equal(h.gezeigt.length, lief ? 1 : 0, was);
  }
});
test('Handy: Reste einer alten Lernzeit verschwinden beim App-Start, auch die der Fassung 3.7 mit zufälligen Kennungen', async () => {
  const h = new Handy(); h.geplant.set('uuid-alt', { titel: GUT, um: 20 * MIN }); await h.start(); await h.vor(1000); assert.equal(h.geplant.size, 0);
  const g = new Handy(); g.speicher.set(K, JSON.stringify({ ...CORE.defaultState(), activeRun: CORE.createRun({ now: T - 5 * MIN, plannedMin: 25 }) })); for (const i of [1, 2]) g.geplant.set('uuid' + i, { titel: GUT, um: 20 * MIN }); await g.start(); await g.vor(30 * MIN); assert.deepEqual(g.gezeigt, [GUT], 'nicht doppelt'); assert.equal(g.stand.sessions[0].actualMin, 25);
  const l = new Handy(); l.leseFehler = true; l.geplant.set('x', { titel: GUT, um: 20 * MIN }); await l.start(); await l.vor(2000); assert.equal(l.geplant.size, 1, 'Speicher nicht lesbar: Die Lernzeit läuft vielleicht noch');
});
test('Handy: Uhr vorgestellt: Lernzeit fertig, danach keine verspätete Mitteilung', async () => {
  const h = await handy(); h.los(60, { pomodoro: true }); await h.vor(10 * MIN); h.uhr += 3 * 60 * MIN; await h.vor(3 * 60 * MIN); assert.equal(h.stand.sessions.length, 1); assert.deepEqual(h.gezeigt, []);
  const g = await handy(); g.los(60); await g.vor(10 * MIN); g.uhr += 20 * MIN; await g.vor(31 * MIN); assert.deepEqual(g.gezeigt, [GUT], 'Mitteilung kommt mit dem Ende, nicht 20 Minuten später'); await g.vor(60 * MIN); assert.equal(g.gezeigt.length, 1);
  const z = await handy(); z.los(60); await z.vor(10 * MIN); z.uhr -= 120 * MIN; await z.vor(51 * MIN); assert.deepEqual(z.gezeigt, [GUT]); assert.ok(z.stand.sessions[0].actualMin === 60);
});
test('Handy: Mitteilungen abgelehnt: Lernzeit zählt, App weiß es; später erlaubt: Mitteilung kommt noch', async () => {
  const h = await handy({ erlaubt: false }); h.los(25); await h.vor(1000); assert.equal(await h.app.notify.abgelehnt(), false); h.frage(false); await h.vor(1000); assert.equal(h.geplant.size, 0); assert.equal(await h.app.notify.abgelehnt(), true);
  h.erlaubt = true; await h.aktiv(); assert.deepEqual(h.titel, [GUT]); await h.vor(30 * MIN); assert.deepEqual(h.gezeigt, [GUT]); assert.equal(h.stand.sessions[0].actualMin, 25);
  const o = await handy({ erlaubt: false }); o.los(25); await o.vor(1000); await o.ende(); o.frage = null; await o.start(); await o.vor(1000); assert.equal(o.frage, null, 'beim App-Start wird nicht gefragt');
});
test('Handy: Rückkehr in die App lässt keine Lücke: Die Mitteilung am Ende ist ab dem Planen immer vorgemerkt', async () => {
  const h = await handy(); h.los(60, { pomodoro: true }); await h.vor(1000); const o = h.geplant.delete.bind(h.geplant), c = h.geplant.clear.bind(h.geplant); let weg = 0; h.geplant.clear = () => { weg++; c(); }; h.geplant.delete = (k) => { if (h.geplant.get(k)?.titel === GUT) weg++; return o(k); };
  for (let i = 0; i < 10; i++) await h.aktiv(); assert.equal(weg, 0); assert.equal(h.geplant.size, 4);
});
test('Handy: sehr kurze Runden: höchstens 64 vorgemerkt, spätere Pausen kommen beim nächsten Öffnen dazu', async () => {
  const h = await handy(); h.app.s.setSettings({ pomodoro: { focusMin: 5, breakMin: 1 } }); await h.vor(10); h.los(600, { pomodoro: true }); await h.vor(1000); assert.ok(h.geplant.size > 45 && h.geplant.size <= 64); assert.ok(h.titel.includes(GUT)); await h.vor(150 * MIN, true); const n = h.gezeigt.length; await h.aktiv(); await h.vor(60 * MIN, true); assert.ok(h.gezeigt.length >= n + 19, 'Pausen gehen weiter'); await h.vor(400 * MIN); assert.equal(h.gezeigt.filter((x) => x === GUT).length, 1); assert.equal(h.stand.sessions[0].actualMin, 500);
});
test('Handy: Mitternacht, Zeitumstellung, streng, Alles löschen und Sicherung während der Lernzeit', async () => {
  for (const [t, m] of [[new Date(2026, 0, 14, 23, 50), 25], [new Date(2026, 2, 29, 1, 45), 60], [new Date(2026, 9, 25, 2, 30), 90]]) { const h = await handy({ uhr: t.getTime() }); h.los(m, { strict: true }); await h.vor((m + 1) * MIN); const s = h.stand.sessions; assert.equal(s.length, 1); assert.equal(s[0].actualMin, m); assert.equal(s[0].strict, true); assert.deepEqual(h.gezeigt, [GUT]); assert.equal(CORE.dayKey(s[0].start), CORE.dayKey(t.getTime())); }
  for (const roh of [null, CORE.parseBackup(JSON.stringify(CORE.defaultState()))]) { const h = await handy(); h.los(25); await h.vor(1000); h.app.s.replaceAll(roh); await h.vor(60 * MIN); assert.deepEqual(h.gezeigt, []); assert.equal(h.stand.sessions.length, 0); }
});
test('Handy: laufende Lernzeit ohne Kennung bekommt eine eigene, sonst ginge die nächste verloren', async () => {
  const h = new Handy(); for (let i = 0; i < 2; i++) { h.speicher.set(K, JSON.stringify({ ...(i ? h.platte : CORE.defaultState()), activeRun: { start: h.uhr - 30 * MIN, endAt: h.uhr - 5 * MIN, plannedMin: 25 } })); await h.start(); await h.vor(60 * MIN); await h.ende(); } assert.equal(h.platte.sessions.length, 2);
});
test('Tag der Zeitumstellung ohne Mitternacht (Ägypten): Serie, Woche und Tagesansicht stimmen', async () => {
  const { execFileSync } = await import('node:child_process'), kern = new URL('../src/lib/core.js', import.meta.url).href;
  const aus = execFileSync(process.execPath, ['--input-type=module', '-e', `const C = await import(${JSON.stringify(kern)}), S = (d, h, m) => { const t = new Date(2026, 3, d, h, m).getTime(); return { start: t, actualMin: 5, completed: true, endedAt: t + 3e5 }; }, s = [22, 23, 24, 25, 26].map((d) => S(d, 10, 0)), n = [S(23, 0, 20), S(20, 0, 20)], j = new Date(2026, 3, 24, 12).getTime(); console.log(JSON.stringify([new Date(2026, 3, 24).getHours(), C.achievementContext({ ...C.defaultState(), sessions: s }).bestStreak, C.streak(s, new Date(2026, 3, 26, 12).getTime()), C.lastDays(n, j).map((x) => x.minutes), C.totals(n, j).week]));`], { env: { ...process.env, TZ: 'Africa/Cairo', NODE_TEST_CONTEXT: '' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  assert.deepEqual(JSON.parse(aus), [1, 5, 5, [0, 0, 5, 0, 0, 5, 0], 10]);
});

// Mit dem Code von 3.6.0 (239aa94) und 3.7.0 auf dem nachgebauten iPhone erzeugt, beide Fassungen schrieben Zeichen für Zeichen dasselbe. Die dritte Lernzeit lief noch.
const ALT = String.raw`{"version":2,"settings":{"name":"Test","dailyGoalMin":45,"theme":"auto","haptics":true,"categories":["Didaktik","Statistik"],"pomodoro":{"focusMin":20,"breakMin":4},"lastDuration":90,"lastCategory":null,"strictWaitSec":15,"platforms":{"instagram":true,"tiktok":true,"youtube":true,"snapchat":true,"facebook":false,"reddit":false,"pinterest":false,"x":false,"threads":false},"allowLearningVideos":false,"allowedVideos":["abcdefghijk"],"blockWhen":"always"},"sessions":[{"id":"s1768381200010","start":1768381200010,"plannedMin":25,"actualMin":25,"completed":true,"category":"Didaktik","strict":false,"pomodoro":false,"endedAt":1768382700010},{"id":"s1768382760010","start":1768382760010,"plannedMin":60,"actualMin":47,"completed":false,"category":"Statistik","strict":true,"pomodoro":true,"endedAt":1768386060510}],"activeRun":{"id":"s1768386061510","start":1768386061510,"endAt":1768391461510,"plannedMin":90,"category":null,"strict":false,"pomodoro":{"focusMin":20,"breakMin":4},"allowLearningVideos":false},"tasks":[{"id":"t1","text":"Kapitel 3","day":"2026-01-20"},{"id":"t2","text":"Fertig","day":null,"done":true}],"exams":[{"id":"p1","text":"Pädagogik","ts":1772000000000}],"deadlines":[{"id":"d1","text":"Hausarbeit","ts":1773000000000}],"notes":"Zeile „eins“\nZeile 2","breaksTaken":2,"unlocked":["first","geheim3","break","goal"],"garten":{"funde":["laterne","taube","brunnen"],"federn":["2026-01-14"]},"messageIndex":3,"blockedCount":4}`;
test('Umstieg von 3.6 und 3.7: echter Speicherstand kommt unverändert an, die laufende Lernzeit läuft weiter, Tiere stehen nicht im Speicher', async () => {
  const alt = JSON.parse(ALT); assert.deepEqual(CORE.mergeState(alt), alt); assert.equal(JSON.stringify(CORE.mergeState(alt)), ALT); assert.equal(CORE.hasLoss(alt, CORE.mergeState(alt)), false); assert.doesNotMatch(ALT, /pflaume|katze|florence|nebel|amy/i);
  const h = new Handy(); h.uhr = alt.activeRun.start + 30 * MIN; h.speicher.set(K, ALT); await h.start(); assert.deepEqual(h.stand, alt); await h.vor(1000); assert.ok(h.titel.includes('Geschafft, Test')); await h.vor(60 * MIN); assert.deepEqual(h.platte.sessions.slice(0, 2), alt.sessions); assert.equal(h.platte.sessions[2].actualMin, 78); assert.deepEqual([h.platte.notes, h.platte.tasks, h.platte.settings, h.platte.garten], [alt.notes, alt.tasks, alt.settings, alt.garten]); assert.ok(alt.unlocked.every((x) => h.platte.unlocked.includes(x))); assert.ok(!h.speicher.has(K + '-defekt'));
});
const gross = (n) => ({ ...alles(), settings: { ...alles().settings, categories: Array.from({ length: 40 }, (_, i) => 'Fach ' + i) }, sessions: Array.from({ length: n }, (_, i) => { const t = T - Math.floor(i * 1096 / n) * 864e5 + (i % 5) * 2 * 36e5; return CORE.finishRun(CORE.createRun({ now: t, plannedMin: 15 + (i % 4) * 15, category: 'Fach ' + (i % 40), pomodoro: i % 6 ? null : { focusMin: 25, breakMin: 5 } }), t + 90 * M); }) });
test('Großer Bestand: 1.000 und 5.000 Lernzeiten in drei Jahren, Export und Import Feld für Feld gleich, schnell genug', () => {
  for (const n of [1000, 5000]) { const v = gross(n), z = {}, miss = (k, f) => { const a = performance.now(), r = f(); z[k] = +(performance.now() - a).toFixed(1); return r; };
    const j = miss('export', () => JSON.stringify(v)), b = miss('import', () => CORE.mergeState(CORE.parseBackup(j))); assert.deepEqual(b, v); assert.equal(CORE.hasLoss(v, b), false); assert.equal(CORE.gardenPlants(CORE.sumMinutes(b.sessions)).length, 194); assert.deepEqual([b.garten.funde.length, b.unlocked.length], [9, 19]);
    miss('erfolge', () => CORE.unlockedAchievements(b, T)); miss('statistik', () => [CORE.totals(b.sessions, T), CORE.lastDays(b.sessions, T), CORE.byCategory(b.sessions), CORE.bests(b.sessions), CORE.streak(b.sessions, T), CORE.gardenDates(b.sessions)]); console.log(`${n} Lernzeiten, ${(Buffer.byteLength(j) / 1024).toFixed(0)} KB, ms: ${JSON.stringify(z)}`); assert.ok(Object.values(z).every((x) => x < 500), JSON.stringify(z)); }
});
test('Beschädigte Dateien: 3.000 zufällige Schäden, nie ein Absturz, zweimal einlesen ändert nichts, unberührte Lernzeiten bleiben', () => {
  let z = 11; const w = (n) => (z = (z * 16807) % 2147483647) % n, mist = [null, 0, -1, 1e300, '', 'x', [], {}, true, [null], '__proto__'], kurz = { ...alles(), notes: 'n', sessions: alles().sessions.slice(0, 6), tasks: alles().tasks.slice(0, 4), activeRun: CORE.createRun({ now: T, plannedMin: 25, pomodoro: { focusMin: 25, breakMin: 5 } }) };
  for (let i = 0; i < 3000; i++) { const v = structuredClone(kurz); let o = v, k; for (;;) { const ks = Object.keys(o); k = ks[w(ks.length)]; if (o[k] && typeof o[k] === 'object' && Object.keys(o[k]).length && w(4)) o = o[k]; else break; } const top = o === v ? k : null; o[k] = mist[w(mist.length)];
    const s = CORE.mergeState(v); assert.deepEqual(CORE.mergeState(JSON.parse(JSON.stringify(s))), s); CORE.unlockedAchievements(s, T); CORE.totals(s.sessions, T); CORE.lastDays(s.sessions, T); CORE.bests(s.sessions); CORE.gardenDates(s.sessions); CORE.streak(s.sessions, T); CORE.messageAt(s.messageIndex, s.settings.name); if (s.activeRun) CORE.pomodoroPhase(s.activeRun, T + M); if (top !== 'sessions') assert.ok(s.sessions.length >= 5, `${top ?? ''} ${String(k)}`); }
});
test('Alle 19 Erfolge im Alltag: ein Jahr Tag für Tag, jeder kommt genau dann, wenn er verdient ist, und bleibt', async () => {
  const h = await handy({ uhr: new Date(2026, 0, 5, 6, 30).getTime() }), seit = {}, faecher = ['A', 'B', 'C']; let min = 0, fertig = 0; h.app.s.setSettings({ dailyGoalMin: 100 }); await h.vor(1);
  for (let tag = 0; Object.keys(seit).length < 19 && tag < 365; tag++) {
    const d = new Date(2026, 0, 5 + tag, tag % 7 === 6 ? 12 : tag < 20 ? 9 : 7, 0).getTime(); await h.vor(d - h.uhr, true); if (tag % 7 === 6) continue; // sonntags frei
    for (const [m, o] of [[tag < 30 ? 50 : 90, { category: faecher[Math.min(2, Math.floor(tag / 8))] }], [60, { pomodoro: true }]]) { h.los(m, o); await h.vor(m * MIN + 1000, true); await h.aktiv(); min += o.pomodoro ? 50 : m; fertig++; assert.equal(CORE.sumMinutes(h.stand.sessions), min); assert.equal(h.stand.sessions.length, fertig); }
    if (tag === 40) { await h.vor(12 * 36e5, true); h.los(25); await h.vor(26 * MIN, true); await h.aktiv(); min += 25; fertig++; }
    h.app.s.update((s) => { const n = { ...s, tasks: tag % 9 ? s.tasks : [...s.tasks, { id: 'a' + tag, text: 'x', done: true }], garten: { funde: tag % 5 || s.garten.funde.length > 8 ? s.garten.funde : [...s.garten.funde, 'g' + tag], federn: tag % 6 ? s.garten.federn : [...s.garten.federn, 'f' + tag] } }; return { ...n, unlocked: [...new Set([...n.unlocked, ...CORE.unlockedAchievements(n, h.uhr)])] }; }); await h.vor(1);
    for (const id of h.stand.unlocked) if (!(id in seit)) { seit[id] = tag; const x = { five_h: min >= 300, twentyfive_h: min >= 1500, fifty_h: min >= 3000, hundred_h: min >= 6000, garden10: min >= 200, ten: fertig >= 10, long: tag >= 30, cats3: tag >= 16, early: tag >= 20, night: tag === 40, todo: tag === 45, geheim3: tag === 10, geheim9: tag === 45, feder5: tag === 30, streak3: tag === 2, break: tag === 0, first: tag === 0, goal: tag === 0 }; if (id in x) assert.ok(x[id], `${id} an Tag ${tag}`); }
    assert.ok(Object.keys(seit).every((id) => h.stand.unlocked.includes(id)));
    if (tag === 14) h.app.s.setSettings({ dailyGoalMin: 500 }); // höheres Ziel nimmt nichts weg
  }
  assert.deepEqual(CORE.ACHIEVEMENTS.map((a) => a.id).filter((id) => !(id in seit)), ['streak7'], 'sonntags frei, also nie sieben Tage in Folge');
});

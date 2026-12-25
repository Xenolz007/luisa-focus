import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/lib/core.js';

const T0 = new Date(2026, 0, 14, 10, 0, 0).getTime(); // Mittwoch
const MIN = 60000;

test('mindestens 40 deutsche Motivationsnachrichten, eindeutig', () => {
  assert.ok(C.MESSAGES.length >= 40);
  assert.equal(new Set(C.MESSAGES).size, C.MESSAGES.length);
});
test('Begrüßung passt zur Tageszeit', () => {
  assert.match(C.greeting(new Date(2026, 0, 1, 8)), /^Guten Morgen, Isi/);
  assert.match(C.greeting(new Date(2026, 0, 1, 13)), /^Hallo, Isi/);
  assert.match(C.greeting(new Date(2026, 0, 1, 19)), /^Guten Abend, Isi/);
  assert.match(C.greeting(new Date(2026, 0, 1, 23)), /^Guten Abend, Isi/);
});
test('Timer basiert auf Zeitstempeln (Hintergrund/Neustart-sicher)', () => {
  const run = C.createRun({ now: T0, plannedMin: 25 });
  assert.equal(C.runRemaining(run, T0), 25 * MIN);
  // App war 10 Minuten "weg" – Restzeit stimmt trotzdem
  assert.equal(C.runRemaining(run, T0 + 10 * MIN), 15 * MIN);
  assert.equal(C.runRemaining(run, T0 + 99 * MIN), 0);
  assert.equal(C.runProgress(run, T0 + 5 * MIN), 0.2);
});
test('Abgelaufene Session nach Neustart wird voll angerechnet', () => {
  const run = C.createRun({ now: T0, plannedMin: 45 });
  const rec = C.finishRun(run, T0 + 600 * MIN);
  assert.equal(rec.actualMin, 45); assert.equal(rec.completed, true);
});
test('Vorzeitiges Beenden: keine Strafe, tatsächliche Minuten zählen', () => {
  const run = C.createRun({ now: T0, plannedMin: 60 });
  const rec = C.finishRun(run, T0 + 17 * MIN);
  assert.equal(rec.actualMin, 17); assert.equal(rec.completed, false);
});
test('Pomodoro: Phasen und Pausenzeit zählt nicht als Lernzeit', () => {
  const run = C.createRun({ now: T0, plannedMin: 60, pomodoro: { focusMin: 25, breakMin: 5 } });
  assert.equal(C.pomodoroPhase(run, T0 + 10 * MIN).phase, 'focus');
  assert.equal(C.pomodoroPhase(run, T0 + 27 * MIN).phase, 'break');
  assert.equal(C.pomodoroPhase(run, T0 + 31 * MIN).cycleIndex, 1);
  assert.equal(C.finishRun(run, T0 + 60 * MIN).actualMin, 50);
  assert.equal(C.finishRun(run, T0 + 27 * MIN).actualMin, 25);
});
test('Formatierung', () => {
  assert.equal(C.formatClock(25 * MIN), '25:00');
  assert.equal(C.formatClock(3725000), '1:02:05');
  assert.equal(C.formatClock(-5), '00:00');
  assert.equal(C.formatDuration(45), '45 Min.'); assert.equal(C.formatDuration(90), '1 Std. 30 Min.'); assert.equal(C.formatDuration(120), '2 Std.');
});
const mk = (day, min, extra = {}) => ({ id: 'x' + day + min, start: new Date(2026, 0, day, 10).getTime(), plannedMin: min, actualMin: min, completed: true, category: 'Didaktik', endedAt: new Date(2026, 0, day, 11).getTime(), ...extra });
test('Summen heute/Woche/Monat', () => {
  const now = new Date(2026, 0, 14, 15).getTime();
  const s = [mk(14, 30), mk(12, 60), mk(5, 45), mk(13, 20)];
  const t = C.totals(s, now);
  assert.equal(t.today, 30); assert.equal(t.week, 110); assert.equal(t.month, 155); assert.equal(t.total, 155); assert.equal(t.count, 4);
});
test('Lernserie; heute ohne Lernzeit unterbricht nicht', () => {
  const now = new Date(2026, 0, 14, 15).getTime();
  assert.equal(C.streak([mk(13, 20), mk(12, 20), mk(11, 20)], now), 3);
  assert.equal(C.streak([mk(14, 20), mk(13, 20)], now), 2);
  assert.equal(C.streak([mk(10, 20)], now), 0);
  assert.equal(C.streak([], now), 0);
});
test('Kategorien und Bestwerte', () => {
  const s = [mk(14, 30), mk(13, 60, { category: 'Psychologie' }), mk(13, 10, { category: null })];
  const c = C.byCategory(s);
  assert.deepEqual(c[0], { name: 'Psychologie', minutes: 60 });
  assert.ok(c.find((x) => x.name === 'Ohne Kategorie'));
  const b = C.bests(s);
  assert.equal(b.longest, 60); assert.equal(b.bestDay.minutes, 70);
  assert.deepEqual(C.bests([]), { longest: 0, bestDay: { key: null, minutes: 0 } });
});
test('letzte 7 Tage', () => {
  const now = new Date(2026, 0, 14, 15).getTime();
  const d = C.lastDays([mk(14, 30), mk(8, 15)], now, 7);
  assert.equal(d.length, 7); assert.equal(d[6].minutes, 30); assert.equal(d[0].minutes, 15); assert.equal(d[3].minutes, 0);
});
test('Garten wächst nur, verwelkt nie', () => {
  assert.equal(C.gardenPlants(0).length, 0);
  assert.equal(C.gardenPlants(19).length, 0);
  assert.equal(C.gardenPlants(100).length, 5);
  assert.deepEqual(C.gardenNext(25), { minutesLeft: 15, progress: 0.25 });
});
test('Garten: Tage, Meilensteine und Karte passen zusammen', async () => {
  assert.deepEqual(C.gardenDates([{ actualMin: 25, endedAt: 5 }, { actualMin: 40, endedAt: 9 }]), [5, 9, 9]);
  const { readFileSync } = await import('node:fs'); globalThis.window = {}; await import('../public/lerngarten/daten.js');
  const D = window.DATEN, { ARTEN } = await import('../src/lib/gartenarten.js'); delete globalThis.window;
  assert.equal(D.plan.plaetze.length, ARTEN.length);
  for (const [name] of [...D.plan.plaetze, ...D.plan.bau]) assert.ok(D.einzel[name], name);
  const js = readFileSync(new URL('../public/lerngarten/garten.js', import.meta.url), 'utf8');
  for (const min of [300, 900, 2400]) { assert.ok(js.includes(`, ${min}]`)); assert.ok(C.MEILENSTEINE.some((m) => m.min === min)); }
  for (const [n, min] of [['taubenhaus', 60], ['bogen', 600], ['pavillon', 1200], ['vogel', 3000]]) { assert.equal(D.plan.bau.find((b) => b[0] === n)[3], min); assert.ok(C.MEILENSTEINE.some((m) => m.min === min)); }
  assert.equal(C.GEHEIMNISSE, new Set([...js.matchAll(/fund\('(\w+)'/g)].map((m) => m[1])).size);
});
test('Erfolge', () => {
  const st = C.defaultState();
  assert.deepEqual(C.unlockedAchievements(st, T0), []);
  st.sessions = [mk(14, 30)];
  assert.ok(C.unlockedAchievements(st, T0).includes('first'));
  st.sessions = Array.from({ length: 10 }, (_, i) => mk(i + 1, 30));
  const u = C.unlockedAchievements(st, T0);
  assert.ok(u.includes('ten') && u.includes('five_h') && u.includes('streak7'));
  st.breaksTaken = 1; assert.ok(C.unlockedAchievements(st, T0).includes('break'));
  assert.ok(C.ACHIEVEMENTS.length >= 12);
});
test('Zustand: fehlende Felder werden ergänzt, kaputte Daten abgefangen', () => {
  assert.equal(C.mergeState(null).settings.name, 'Isi');
  assert.equal(C.mergeState({ version: 1, settings: { name: 'Luisa' } }).settings.name, 'Isi');
  assert.equal(C.mergeState({ settings: { name: 'Mia' } }).settings.name, 'Mia');
  assert.equal(C.mergeState({ version: 2, settings: { name: 'Luisa' } }).settings.name, 'Luisa');
  for (let i = 0; i < 60; i++) assert.doesNotMatch(C.messageAt(i, 'Isi'), /Luisa|\{name\}/);
  const m = C.mergeState({ settings: { name: 'L' }, sessions: [] });
  assert.equal(m.settings.name, 'L'); assert.equal(m.settings.dailyGoalMin, 120); assert.ok(m.settings.platforms.instagram);
});
test('Tage bis Frist', () => {
  assert.equal(C.daysUntil(new Date(2026, 0, 20, 12).getTime(), T0), 6);
  assert.equal(C.daysUntil(T0, T0), 0);
});

test('Tage bis zum Termin stimmen auch über die Zeitumstellung', () => {
  for (const [a, b, n] of [[[2026, 9, 24], [2026, 9, 25], 1], [[2026, 9, 25], [2026, 9, 26], 1], [[2026, 9, 20], [2026, 9, 30], 10], [[2027, 2, 27], [2027, 2, 29], 2], [[2026, 9, 26], [2026, 9, 25], -1]]) assert.equal(C.daysUntil(new Date(...b, 12).getTime(), new Date(...a, 9).getTime()), n);
});
test('Unter einer Minute zählt nicht, Pausen zählen nicht, Uhr rückwärts schadet nicht', () => {
  const run = C.createRun({ now: 1e12, plannedMin: 60, category: null, pomodoro: { focusMin: 25, breakMin: 5 } });
  assert.equal(C.finishRun(run, 1e12 + 45000).actualMin, 0); assert.equal(C.finishRun(run, 1e12 + 30 * 60000).actualMin, 25);
  assert.equal(C.finishRun(run, 1e12 - 5000).actualMin, 0); assert.equal(C.pomodoroPhase(run, 1e12 - 5000).phase, 'focus'); assert.equal(C.learnedMs(run, Infinity), 50 * 60000);
});
test('Defekte Daten: gute Einträge bleiben, Verlust wird erkannt', () => {
  const roh = { sessions: [null, { id: 'x' }, { start: 5, actualMin: 30 }], tasks: 5, activeRun: { start: 1 }, settings: { pomodoro: { focusMin: 0 }, categories: null }, garten: 3 }, s = C.mergeState(roh);
  assert.equal(s.sessions.length, 1); assert.equal(s.sessions[0].endedAt, 5 + 30 * 60000); assert.deepEqual(s.tasks, []); assert.equal(s.activeRun, null); assert.equal(s.settings.pomodoro.focusMin, 25); assert.deepEqual(s.garten.funde, []);
  assert.equal(C.hasLoss(roh, s), true); assert.equal(C.hasLoss(null, C.mergeState(null)), false); const g = C.defaultState(); assert.equal(C.hasLoss(g, C.mergeState(g)), false); assert.deepEqual(C.mergeState(g), g); assert.deepEqual(C.mergeState({}), g);
});
test('Sicherung: nur eigene Daten, ohne laufende Lernzeit', () => {
  assert.equal(C.parseBackup('{'), null); assert.equal(C.parseBackup('{"foo":1}'), null); assert.equal(C.parseBackup('null'), null);
  assert.equal(C.parseBackup(JSON.stringify({ ...C.defaultState(), activeRun: { start: 1, endAt: 2 } })).activeRun, null);
});
test('Garten endet beim letzten Platz, Künftiges zählt nicht zu heute, unmögliche Werte fallen weg', async () => {
  const { ARTEN } = await import('../src/lib/gartenarten.js'), now = new Date(2026, 0, 14, 15).getTime(); assert.equal(C.gardenPlants(1e6).length, ARTEN.length);
  assert.deepEqual([C.totals([mk(14, 30), mk(20, 60)], now)].map((t) => [t.today, t.week, t.month, t.total])[0], [30, 30, 30, 90]);
  assert.equal(C.mergeState({ sessions: [{ start: 1, actualMin: 1e12 }] }).sessions.length, 0);
  for (const x of [{ notes: 5 }, { garten: [] }, { settings: 'x' }, { unlocked: {} }]) assert.equal(C.hasLoss(x, C.mergeState(x)), true, JSON.stringify(x));
});

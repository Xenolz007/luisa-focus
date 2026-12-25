// Langzeit: simuliert tägliche Nutzung über 7, 30, 100 und 365 Tage in mehreren Zeitzonen, mit Jahreswechsel und Zeitumstellung.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as C from '../src/lib/core.js';
import { ARTEN } from '../src/lib/gartenarten.js';
const MIN = 60000;

if (process.env.ZONE_LAUF) {
  assert.equal(new Date(2026, 8, 1).toLocaleString('en', { timeZone: process.env.TZ }), new Date(2026, 8, 1).toLocaleString('en'), 'Zeitzone nicht übernommen');
  let z = 7; const zufall = () => (z = (z * 16807) % 2147483647) / 2147483647; // fester Startwert, also wiederholbar
  for (const tage of [7, 30, 100, 365]) {
    // Uhrzeiten in Ortszeit, auch kurz vor Mitternacht und in der Nacht der Zeitumstellung.
    const s = [], proTag = []; let summe = 0, abgeschlossen = 0;
    for (let i = 0; i < tage; i++) {
      let heute = 0;
      for (const h of [7, 13, 23]) {
        const start = new Date(2026, 8, 1 + i, h, 50).getTime(), min = [15, 25, 45, 60, 90][Math.floor(zufall() * 5)], pomodoro = zufall() < 0.3 ? { focusMin: 25, breakMin: 5 } : null, frueh = zufall() < 0.2;
        const run = C.createRun({ now: start, plannedMin: min, category: ['Didaktik', 'Psychologie', null][Math.floor(zufall() * 3)], pomodoro }), ende = frueh ? start + Math.floor(min / 2) * MIN : start + min * MIN + 700, a = C.finishRun(run, ende);
        let soll = 0; for (let m = 0; m < Math.floor((Math.min(ende, run.endAt) - start) / MIN); m++) if (!pomodoro || m % 30 < 25) soll++; // Minute für Minute nachgezählt
        assert.equal(a.actualMin, soll, `Tag ${i}, ${h} Uhr`); assert.equal(a.completed, !frueh);
        s.push(a); heute += soll; summe += soll; abgeschlossen += !frueh;
      }
      proTag.push(heute);
    }
    const jetzt = new Date(2026, 8, tage, 23, 59).getTime(), t = C.totals(s, jetzt), woche = C.lastDays(s, jetzt, 7);
    assert.equal(t.total, summe); assert.equal(t.count, abgeschlossen); assert.equal(t.today, proTag.at(-1)); assert.deepEqual(woche.map((d) => d.minutes), proTag.slice(-7)); assert.equal(new Set(woche.map((d) => d.key)).size, 7);
    assert.equal(C.streak(s, jetzt), tage); assert.equal(C.achievementContext({ ...C.defaultState(), sessions: s }).bestStreak, tage);
    assert.equal(C.gardenPlants(summe).length, Math.min(ARTEN.length, Math.floor(summe / 20))); // der Garten hat so viele Plätze wie ARTEN
    const daten = C.gardenDates(s); assert.ok(daten.every((d, i) => !i || d >= daten[i - 1])); assert.equal(C.byCategory(s).reduce((a, k) => a + k.minutes, 0), summe);
    // Speichern und Laden verändert nichts, auch zweimal hintereinander.
    const st = { ...C.defaultState(), sessions: s }, neu = C.mergeState(JSON.parse(JSON.stringify(st))); assert.deepEqual(neu, st); assert.deepEqual(C.mergeState(JSON.parse(JSON.stringify(neu))), st); assert.equal(C.hasLoss(st, neu), false);
  }
  console.log('ZONE OK'); process.exit(0);
}

for (const TZ of ['Europe/Berlin', 'UTC', 'America/New_York', 'Asia/Tokyo', 'Australia/Lord_Howe', 'Asia/Kathmandu']) test(`7, 30, 100 und 365 Tage in ${TZ}`, () => {
  assert.match(execFileSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, TZ, ZONE_LAUF: '1', NODE_TEST_CONTEXT: '' }, encoding: 'utf8' }), /ZONE OK/);
});

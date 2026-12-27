// Der abgelegte Garten in der App (gartendatei.ts) auf einem nachgebauten Dateisystem: fehlende, halbe und alte Dateien, Abbruch, neue Fassung.
import test from 'node:test'; import assert from 'node:assert/strict'; import ts from 'typescript'; import { readFileSync } from 'node:fs';
import { mergeState } from '../src/lib/core.js';
const js = ts.transpileModule(readFileSync(new URL('../src/lib/gartendatei.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
/** Ein App-Start: platte bleibt zwischen den Starts, netz bestimmt die Antworten. */
function start(platte, netz) {
  class File { constructor(ort, name) { this.uri = (typeof ort === 'string' ? ort : ort.uri) + (name ? '/' + name : ''); } get name() { return this.uri.split('/').pop(); } get exists() { return platte.has(this.uri); } get size() { return platte.get(this.uri) ?? 0; } delete() { if (!this.exists) throw new Error('fehlt'); platte.delete(this.uri); }
    moveSync(z) { platte.set(z.uri, this.size); platte.delete(this.uri); } static async downloadFileAsync(u, z) { netz.zahl = (netz.zahl ?? 0) + 1; if (netz.reisst) throw new Error('abgerissen'); platte.set(z.uri, netz.geladen ?? netz.bytes); return z; } }
  const Paths = { cache: { uri: 'file:///cache' }, document: { uri: 'file:///dok', list: () => { if (netz.gesperrt) throw new Error('kein Zugriff'); return [...platte.keys()].filter((k) => k.startsWith('file:///dok/')).map((k) => new File(k)); } } };
  const m = { exports: {} }; new Function('require', 'module', 'exports', 'fetch', js)((n) => { assert.equal(n, 'expo-file-system'); return { File, Paths }; }, m, m.exports, async () => { if (netz.weg) throw new Error('kein Netz'); return { ok: !netz.fehler, status: 500, json: async () => { if (netz.webseite) throw new SyntaxError('<html>'); return { v: netz.v, bytes: netz.bytes }; } }; }); return m.exports;
}
const S = 'https://x/lerngarten/index.html', V1 = '0123456789', V2 = 'abcdef0123', datei = (v, n) => `file:///dok/garten-${v}-${n}.html`;
test('Garten auf dem Gerät: ablegen, wiederfinden, nicht doppelt laden', async () => {
  const p = new Map([['file:///dok/sicherung.json', 5]]), n = { v: V1, bytes: 100 }, a = start(p, n); assert.equal(a.gartenDatei(), null); await a.gartenAblegen(S); assert.equal(a.gartenDatei(), datei(V1, 100)); await a.gartenAblegen(S); await start(p, n).gartenAblegen(S); assert.equal(n.zahl, 1); assert.equal(p.get('file:///dok/sicherung.json'), 5, 'fremde Dateien bleiben');
});
test('Garten auf dem Gerät: neue Fassung ersetzt die alte erst, wenn sie ganz da ist', async () => {
  const p = new Map([[datei(V1, 100), 100]]); for (const n of [{ v: V2, bytes: 200, reisst: true }, { v: V2, bytes: 200, geladen: 120 }, { weg: true }, { fehler: true }, { webseite: true }, { v: '../boese', bytes: 1 }]) { const a = start(p, n); await a.gartenAblegen(S); assert.equal(a.gartenDatei(), datei(V1, 100), JSON.stringify(n)); assert.equal([...p.keys()].filter((k) => k.includes('/dok/')).length, 1); }
  const a = start(p, { v: V2, bytes: 200 }); await a.gartenAblegen(S); assert.equal(a.gartenDatei(), datei(V2, 200)); assert.equal(p.has(datei(V1, 100)), false);
});
test('Garten auf dem Gerät: halbe Datei wird nie gezeigt und beim nächsten Mal ersetzt, nach einem Fehler geht es im selben Start weiter', async () => {
  const p = new Map([[datei(V1, 100), 60]]), n = { v: V1, bytes: 100, reisst: true }, a = start(p, n); assert.equal(a.gartenDatei(), null); await a.gartenAblegen(S); assert.equal(a.gartenDatei(), null); n.reisst = false; await a.gartenAblegen(S); assert.equal(a.gartenDatei(), datei(V1, 100)); assert.equal(start(p, { gesperrt: true }).gartenDatei(), null);
});
test('Aufgaben: Tage, die es nicht gibt, fallen weg', () => {
  const t = (day) => mergeState({ tasks: [{ id: 'a', text: 'x', day }] }).tasks[0].day; for (const d of ['2027-99-99', '2027-02-29', '2027-04-31', '2027-1-1', 5, undefined]) assert.equal(t(d), null, String(d)); for (const d of ['2028-02-29', '2027-12-31', '2027-03-28']) assert.equal(t(d), d);
});

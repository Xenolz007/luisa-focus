// Packt den ganzen Garten in eine einzige Datei: Die iPhone-App legt sie ab und zeigt sie, wenn das Internet fehlt.
// Bilder stehen als data:-Adressen darin. Einzelne Bilddateien dürfte WebGL neben einer file://-Seite nicht lesen.
//   node scripts/garten-offline.mjs [Quelle] [Zielordner]   schreibt offline.html und offline.json
import { createHash } from 'node:crypto'; import { readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { join } from 'node:path';
export function packe(quelle, ziel = quelle) {
  const lies = (f, art) => readFileSync(join(quelle, f), art), b64 = (f) => lies(f).toString('base64');
  const bilder = Object.fromEntries(readdirSync(join(quelle, 'bild')).filter((f) => f.endsWith('.webp')).sort().map((f) => [f.slice(0, -5), 'data:image/webp;base64,' + b64('bild/' + f)]));
  let html = lies('index.html', 'utf8'); const tausche = (a, b) => { if (html.split(a).length !== 2) throw new Error('Nicht genau einmal in index.html: ' + a); html = html.replace(a, () => b); };
  const skript = (t) => { if (/<\/script/i.test(t)) throw new Error('</script> im Skript'); return `<script>${t}</script>`; };
  tausche('url(fredoka.ttf)', `url(data:font/ttf;base64,${b64('fredoka.ttf')})`); tausche('<script src="daten.js"></script>', skript(`window.BILDER=${JSON.stringify(bilder)};`) + skript(lies('daten.js', 'utf8'))); tausche('<script src="garten.js"></script>', skript(lies('garten.js', 'utf8')));
  const v = createHash('sha1').update(html).digest('hex').slice(0, 10), bytes = Buffer.byteLength(html); writeFileSync(join(ziel, 'offline.html'), html); writeFileSync(join(ziel, 'offline.json'), JSON.stringify({ v, bytes })); return { v, bytes, bilder: Object.keys(bilder).length };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const q = process.argv[2] ?? fileURLToPath(new URL('../public/lerngarten', import.meta.url)), r = packe(q, process.argv[3] ?? q); console.log(`Garten für unterwegs: ${r.bilder} Bilder, ${(r.bytes / 1048576).toFixed(1)} MB, Fassung ${r.v}`); }

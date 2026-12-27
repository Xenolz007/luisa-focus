import { File, Paths } from 'expo-file-system';

// Der Garten für unterwegs: Ist er einmal mit Internet geöffnet worden, liegt er als eine Datei auf dem Gerät (scripts/garten-offline.mjs).
// Name und Größe nennen die Fassung. Erst eine vollständig geladene Datei ersetzt die alte.
const NAME = /^garten-([0-9a-f]{10})-(\d+)\.html$/;
const liste = () => Paths.document.list().filter((f): f is File => f instanceof File && NAME.test(f.name));
const ganz = (f: File) => f.size === Number(NAME.exec(f.name)![2]);
let laeuft = false;

/** Adresse des abgelegten Gartens oder null. */
export function gartenDatei(): string | null { try { return liste().find(ganz)?.uri ?? null; } catch { return null; } }

/** Holt im Hintergrund die aktuelle Fassung, höchstens einmal je App-Start. Fehler sind harmlos: Dann bleibt, was da ist. */
export async function gartenAblegen(seite: string) {
  if (laeuft) return; laeuft = true;
  try {
    const ort = seite.replace(/[^/]*$/, ''), r = await fetch(ort + 'offline.json', { cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status));
    const { v, bytes } = await r.json(), name = `garten-${v}-${bytes}.html`; if (!NAME.test(name)) return;
    if (!liste().some((f) => f.name === name && ganz(f))) {
      const neu = await File.downloadFileAsync(ort + 'offline.html?' + v, new File(Paths.cache, 'garten-neu.html'), { idempotent: true });
      if (neu.size !== bytes) { neu.delete(); return; }
      const ziel = new File(Paths.document, name); if (ziel.exists) ziel.delete(); neu.moveSync(ziel);
    }
    for (const f of liste()) if (f.name !== name) f.delete();
  } catch { laeuft = false; /* beim nächsten Öffnen des Gartens noch einmal */ }
}

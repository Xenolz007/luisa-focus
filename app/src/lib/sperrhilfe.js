// Vorbereitung für ScreenZen (Test, noch nicht bestätigt). Reine Logik, ohne Oberfläche.
// ScreenZen nennt öffentlich weder Kurzbefehl-Aktionen noch eigene Adressen (Stand 27.12.2026). Geöffnet wird deshalb nur ein Kurzbefehl,
// den die Nutzerin selbst angelegt und benannt hat. Ob danach etwas gesperrt ist, kann Isi Focus nicht wissen und behauptet es auch nie.
/** @typedef {{ an: boolean, start: string, ende: string, offen: string | null }} Hilfe offen: Kennung der Lernzeit, für die der Start-Kurzbefehl geöffnet wurde und das Ende noch aussteht */
/** @typedef {{ art: 'start' | 'ende', name: string, url: string | null }} Schritt url null: kein Name hinterlegt, von Hand aufheben */

/** @param {any} [roh] @returns {Hilfe} */
export const liesHilfe = (roh) => { const o = roh && typeof roh === 'object' ? roh : {}, t = (/** @type {any} */ v) => (typeof v === 'string' ? v.slice(0, 80) : ''); return { an: o.an === true, start: t(o.start), ende: t(o.ende), offen: typeof o.offen === 'string' && o.offen ? o.offen : null }; };
/** Apples dokumentierte Adresse: support.apple.com/guide/shortcuts/apd624386f42/ios @param {string} name */
export const kurzbefehlUrl = (name) => (name.trim() ? 'shortcuts://run-shortcut?name=' + encodeURIComponent(name.trim()) : null);
/** @param {'start' | 'ende'} art @param {Hilfe} h @returns {Schritt} */
const schritt = (art, h) => ({ art, name: h[art].trim(), url: kurzbefehlUrl(h[art]) });
/** Was jetzt anzubieten ist. Hängt nur vom Gespeicherten ab und stimmt deshalb auch nach Abbruch, Neustart oder langer Pause.
 * Ein offenes Ende wird auch angeboten, wenn die Hilfe inzwischen aus ist: Niemand soll gesperrt zurückbleiben.
 * @param {Hilfe} h @param {{ id: string, endAt: number } | null | undefined} run @param {number} jetzt @returns {Schritt | null} */
export function naechsterSchritt(h, run, jetzt) {
  const lauf = run && run.endAt > jetzt ? run.id : null;
  if (h.offen) return lauf ? null : schritt('ende', h);
  return h.an && lauf && h.start.trim() ? schritt('start', h) : null;
}
/** Erst aufrufen, wenn das Öffnen geklappt hat. Sonst bleibt der Schritt stehen. @param {Hilfe} h @param {'start' | 'ende'} art @param {{ id: string } | null | undefined} run @returns {Hilfe} */
export const nachSchritt = (h, art, run) => ({ ...h, offen: art === 'start' ? (run ? run.id : h.offen) : null });
/** Notfall: jederzeit erlaubt, auch mitten in der Lernzeit. @param {Hilfe} h @returns {Schritt} */
export const notfall = (h) => schritt('ende', h);

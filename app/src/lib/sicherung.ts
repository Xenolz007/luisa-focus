import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';

/** Teilt die Sicherung als Datei. Langen Text kürzen manche Apps, eine Datei nicht. */
export async function teileSicherung(text: string): Promise<void> {
  try {
    const f = new File(Paths.cache, 'isi-focus.json'); f.create({ overwrite: true }); await f.write(text);
    try { await Sharing.shareAsync(f.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Sicherung' }); } finally { try { f.delete(); } catch { /* der Zwischenspeicher wird vom System geleert */ } }
  } catch { await Share.share({ message: text }).catch(() => {}); }
}
/** Inhalt der gewählten Datei. null: abgebrochen. Nicht lesbar: Fehler. */
export async function waehleSicherung(): Promise<string | null> {
  const r = await File.pickFileAsync(); if (r.canceled) return null;
  if ((r.result.size ?? 0) > 50e6) return ''; // so groß ist keine Sicherung
  return r.result.text();
}

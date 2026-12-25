import { router } from 'expo-router';
import { Btn, Kopf, Page, T } from '../lib/ui';

export default function NichtGefunden() {
  return <Page><Kopf title="Hier wächst nichts" bilder={[['keimling', 96]]} /><T>Diese Seite gibt es nicht. Deine Daten sind sicher gespeichert.</T><Btn title="Zur Startseite" onPress={() => router.replace('/')} /></Page>;
}

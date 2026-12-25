import { View } from 'react-native';
import { F } from '../lib/theme';
import { Card, Page, T } from '../lib/ui';

// Öffnet Isi Focus direkt in Expo Go.
const APP_URL = 'exp://u.expo.dev/da3922d0-5223-4ea8-92e5-da102adb6a04?channel-name=main';

const Steps = ({ items }: { items: string[] }) => <View style={{ gap: 10 }}>{items.map((t, i) => <View key={i} style={{ flexDirection: 'row', gap: 10 }}><T style={{ fontFamily: F.m, minWidth: 20 }}>{i + 1}.</T><T selectable style={{ flex: 1 }}>{t}</T></View>)}</View>;

export default function Setup() {
  return <Page edges={['bottom']} lesen>
    <T>Kein Entwickler darf Teile der fremden Instagram-App ausschalten. Deshalb: normale App sperren, Instagram hier ohne Reels nutzen.</T>
    <Card><T v="head">Am einfachsten: App löschen</T><T>Dein Konto und deine Chats bleiben bei Instagram erhalten. Du meldest dich danach in Isi Focus an. Hinweis: Mitteilungen über neue Nachrichten kommen dann nicht mehr.</T></Card>
    <Card><T v="head">Oder: Zeitlimit von Apple</T><Steps items={['Einstellungen, dann „Bildschirmzeit“ öffnen.', '„App-Limits“ und „Limit hinzufügen“ wählen.', 'Unter „Soziale Netze“ Instagram und TikTok auswählen, bei „Unterhaltung“ YouTube.', '1 Minute einstellen und „Am Ende des Limits blockieren“ einschalten. Dafür braucht es einen Bildschirmzeit-Code.']} /></Card>
    <Card><T v="head">Extra: Automatisch hierher</T><Steps items={['App „Kurzbefehle“ öffnen, dann „Automation“ und „Neu“.', '„App“ wählen, Instagram antippen, „Wird geöffnet“ und „Sofort ausführen“.', 'Als Aktion „URL öffnen“ wählen und diese Adresse eintragen: '+APP_URL]} /></Card>
    <T v="muted">Je nach iOS-Version heißen die Punkte leicht anders. Telefon, Nachrichten und Notruf bleiben davon unberührt.</T>
  </Page>;
}

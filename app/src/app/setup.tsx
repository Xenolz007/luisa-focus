import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { liesHilfe, nachSchritt, naechsterSchritt, notfall } from '../lib/sperrhilfe.js';
import { useStore } from '../lib/store';
import { F } from '../lib/theme';
import { Btn, Card, Field, Page, Schalter, T } from '../lib/ui';

/** ScreenZen-Vorbereitung. Bleibt aus und unsichtbar, bis site/test.html auf einem echten iPhone bestanden ist. */
const SPERRHILFE_TEST: boolean = false;
const HILFE_KEY = 'isi-focus-sperrhilfe';

// Öffnet Isi Focus direkt in Expo Go.
const APP_URL = 'exp://u.expo.dev/da3922d0-5223-4ea8-92e5-da102adb6a04?channel-name=main';

const Steps = ({ items }: { items: string[] }) => <View style={{ gap: 10 }}>{items.map((t, i) => <View key={i} style={{ flexDirection: 'row', gap: 10 }}><T style={{ fontFamily: F.m, minWidth: 20 }}>{i + 1}.</T><T selectable style={{ flex: 1 }}>{t}</T></View>)}</View>;

function Sperrhilfe() {
  const { state } = useStore(), run = state.activeRun;
  const [h, setH] = useState<ReturnType<typeof liesHilfe> | null>(null), [fehler, setFehler] = useState('');
  useEffect(() => { AsyncStorage.getItem(HILFE_KEY).then((t) => setH(liesHilfe(t ? JSON.parse(t) : null))).catch(() => setH(liesHilfe())); }, []);
  if (!h) return null;
  const merke = (n: typeof h) => { setH(n); AsyncStorage.setItem(HILFE_KEY, JSON.stringify(n)).catch(() => setFehler('Konnte nicht gespeichert werden.')); };
  const oeffne = (x: ReturnType<typeof notfall>) => { setFehler(''); if (x.url) Linking.openURL(x.url).then(() => merke(nachSchritt(h, x.art, run)), () => setFehler('Die App „Kurzbefehle“ ließ sich nicht öffnen.')); };
  const dran = naechsterSchritt(h, run, Date.now()), raus = notfall(h);
  return <Card>
    <T v="head">ScreenZen: Test, noch nicht bestätigt</T>
    <T>Isi Focus kann ScreenZen nicht steuern und nicht sehen, ob etwas gesperrt ist. Verlass dich nur auf das, was du selbst ausprobiert hast.</T>
    <T v="head">Sanft</T><Steps items={['Instagram hier in Isi Focus ohne Reels nutzen.', 'In ScreenZen für die Instagram-App eine Wartezeit vor dem Öffnen einstellen.']} />
    <T v="head">Hart</T><Steps items={['In ScreenZen nur Instagram auswählen und komplett blockieren, für die Tage und Zeiten deiner Lernzeit.', 'Den Löschschutz auslassen, damit du im Notfall herauskommst.', 'Instagram antippen und prüfen, ob es wirklich zu bleibt.']} />
    <T v="head">Eigene Kurzbefehle</T>
    <T v="muted">Freiwillig: Lege in der App „Kurzbefehle“ selbst zwei Kurzbefehle an, zum Beispiel mit „Fokus einstellen“. Trage hier ihre genauen Namen ein. Das iPhone wechselt beim Öffnen zu „Kurzbefehle“, zurück kommst du von Hand.</T>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}><T style={{ flex: 1 }}>Kurzbefehle anbieten</T><Schalter label="Kurzbefehle anbieten" wert={h.an} on={(an) => merke({ ...h, an })} /></View>
    {(h.an || h.offen) && <><Field accessibilityLabel="Name des Kurzbefehls zum Start" placeholder="Name für den Start" maxLength={80} value={h.start} onChangeText={(start) => merke({ ...h, start })} /><Field accessibilityLabel="Name des Kurzbefehls zum Ende" placeholder="Name für das Ende" maxLength={80} value={h.ende} onChangeText={(ende) => merke({ ...h, ende })} /></>}
    {dran?.url && <Btn title={`„${dran.name}“ öffnen`} onPress={() => oeffne(dran)} />}
    {dran && !dran.url && <><T>Die Lernzeit ist vorbei. Hebe die Sperre bitte in ScreenZen selbst auf.</T><Btn title="Erledigt" kind="soft" onPress={() => merke(nachSchritt(h, 'ende', run))} /></>}
    {fehler !== '' && <T>{fehler}</T>}
    <T v="head">Notfall</T><T>In ScreenZen die Regel entfernen. Geht das nicht, ScreenZen löschen.</T>
    {raus.url && dran?.art !== 'ende' && <Btn title="Jetzt aufheben" kind="soft" onPress={() => oeffne(raus)} />}
  </Card>;
}

export default function Setup() {
  return <Page edges={['bottom']} lesen>
    <T>Kein Entwickler darf Teile der fremden Instagram-App ausschalten. Deshalb: normale App sperren, Instagram hier ohne Reels nutzen.</T>
    <Card><T v="head">Am einfachsten: App löschen</T><T>Dein Konto und deine Chats bleiben bei Instagram erhalten. Du meldest dich danach in Isi Focus an. Hinweis: Mitteilungen über neue Nachrichten kommen dann nicht mehr.</T></Card>
    <Card><T v="head">Oder: Zeitlimit von Apple</T><Steps items={['Einstellungen, dann „Bildschirmzeit“ öffnen.', '„App-Limits“ und „Limit hinzufügen“ wählen.', 'Unter „Soziale Netze“ Instagram und TikTok auswählen, bei „Unterhaltung“ YouTube.', '1 Minute einstellen und „Am Ende des Limits blockieren“ einschalten. Dafür braucht es einen Bildschirmzeit-Code.']} /></Card>
    <Card><T v="head">Extra: Automatisch hierher</T><Steps items={['App „Kurzbefehle“ öffnen, dann „Automation“ und „Neu“.', '„App“ wählen, Instagram antippen, „Wird geöffnet“ und „Sofort ausführen“.', 'Als Aktion „URL öffnen“ wählen und diese Adresse eintragen:']} /><T selectable style={Platform.OS === 'web' ? { overflowWrap: 'anywhere' } as object : undefined}>{APP_URL}</T></Card>
    {SPERRHILFE_TEST && <Sperrhilfe />}
    <T v="muted">Je nach iOS-Version heißen die Punkte leicht anders. Telefon, Nachrichten und Notruf bleiben davon unberührt.</T>
  </Page>;
}

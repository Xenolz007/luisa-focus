import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { SERVICES } from '../../lib/services';
import { useStore } from '../../lib/store';
import { Btn, Card, Chip, Kopf, Page, T, useUI } from '../../lib/ui';

export default function Social() {
  const { state, setSettings } = useStore();
  const { c, s } = useUI();
  const locked = !!state.activeRun;
  const web = Platform.OS === 'web';
  return <Page>
    <Kopf title="Social ohne Sog" text="Nachrichten und Profile ja, Reels und Shorts nein." bilder={[['taube', 112]]} farbe={c.flieder} />
    {web ? <Card><T v="head">Im Browser: Safari-Filter</T><T>Diese Web-Version kann Instagram nicht selbst öffnen. Mit dem kostenlosen Safari-Filter sperrst du Reels direkt auf instagram.com.</T><Btn title="So geht’s" onPress={() => { Linking.openURL('https://xenolz007.github.io/luisa-focus/#safari'); }} /></Card>
      : <Card>{SERVICES.map((x, i) => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${x.name} öffnen`} accessibilityHint={x.info} onPress={() => router.push({ pathname: '/browser/[service]', params: { service: x.id } })} style={({ pressed }) => [s.row, { minHeight: 60, opacity: pressed ? 0.6 : 1, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, paddingTop: i ? 12 : 0 }]}>
        <Ionicons name={x.icon as ComponentProps<typeof Ionicons>['name']} size={26} color={c.accent} />
        <View style={{ flex: 1 }}><T v="head">{x.name}</T><T v="muted">{x.info}</T></View><Ionicons name="chevron-forward" size={18} color={c.muted} /></Pressable>)}</Card>}
    {!web && <Card>
      <T v="head">Wann sperren?</T>
      <View style={s.wrap}><Chip label="Immer" on={state.settings.blockWhen === 'always'} disabled={locked} onPress={() => setSettings({ blockWhen: 'always' })} /><Chip label="Nur beim Lernen" on={state.settings.blockWhen === 'focus'} disabled={locked} onPress={() => setSettings({ blockWhen: 'focus' })} /></View>
      {locked && <T v="muted">Während der Lernzeit nicht änderbar.</T>}
      <T v="muted">{state.settings.allowLearningVideos ? 'Normale YouTube-Videos bleiben auch beim Lernen offen. Das änderst du in den Einstellungen.' : 'Beim Lernen sind zusätzlich alle YouTube-Videos gesperrt, außer den freigegebenen.'}</T>
    </Card>}
    <Card><T v="head">Die normale Instagram-App</T><T>Der Filter wirkt nur hier in Isi Focus. Damit die normale App dich nicht weglockt, sperrst du sie einmalig über dein iPhone.</T><Btn title="Anleitung ansehen" kind="soft" onPress={() => router.push('/setup')} /></Card>
    {state.blockedCount > 0 && <T v="muted" style={{ textAlign: 'center' }}>{state.blockedCount}-mal hat der Filter schon eingegriffen.</T>}
  </Page>;
}

import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Alert, Platform, Pressable, Share, Switch, View } from 'react-native';
import * as C from '../lib/core.js';
import { useStore } from '../lib/store';
import { Btn, Card, Field, Page, T, useUI } from '../lib/ui';

export const videoId = (v: string) => (/(?:v=|youtu\.be\/|\/embed\/|\/live\/)([\w-]{11})/.exec(v) ?? /^([\w-]{11})$/.exec(v.trim()))?.[1] ?? null;

export default function Settings() {
  const { state, setSettings, replaceAll } = useStore();
  const { c, s } = useUI();
  const st = state.settings, locked = !!state.activeRun;
  const [cat, setCat] = useState(''); const [vid, setVid] = useState('');
  const num = (v: string, lo: number, hi: number, set: (n: number) => void) => { const n = parseInt(v, 10); if (n >= lo && n <= hi) set(n); };
  const Row = ({ t, on }: { t: string; on: () => void }) => <View style={[s.row, { minHeight: 36 }]}><T style={{ flex: 1 }}>{t}</T><Pressable accessibilityRole="button" accessibilityLabel={`${t} entfernen`} hitSlop={10} onPress={on}><Ionicons name="close" size={20} color={c.muted} /></Pressable></View>;
  const wipe = () => { const go = () => replaceAll(null); if (Platform.OS === 'web') { if (window.confirm('Alle Daten unwiderruflich löschen?')) go(); } else Alert.alert('Alle Daten löschen?', 'Lernzeiten, Garten, Planer und Notizen sind danach weg.', [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Löschen', style: 'destructive', onPress: go }]); };
  const exportData = () => { const j = JSON.stringify(state, null, 2); if (Platform.OS === 'web') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([j], { type: 'application/json' })); a.download = 'luisa-focus.json'; a.click(); } else Share.share({ message: j }).catch(() => {}); };
  return <Page edges={['bottom']}>
    <Card>
      <T v="muted">Name</T><Field accessibilityLabel="Name" defaultValue={st.name} maxLength={30} onChangeText={(v) => { if (v.trim()) setSettings({ name: v.trim() }); }} />
      <T v="muted">Tagesziel in Minuten</T><Field accessibilityLabel="Tagesziel in Minuten" keyboardType="number-pad" defaultValue={String(st.dailyGoalMin)} onChangeText={(v) => num(v, 5, 900, (n) => setSettings({ dailyGoalMin: n }))} />
      <T v="muted">Pomodoro: Lernen und Pause in Minuten</T><View style={s.row}><Field style={{ flex: 1 }} accessibilityLabel="Pomodoro Lernzeit" keyboardType="number-pad" defaultValue={String(st.pomodoro.focusMin)} onChangeText={(v) => num(v, 5, 120, (n) => setSettings({ pomodoro: { ...st.pomodoro, focusMin: n } }))} /><Field style={{ flex: 1 }} accessibilityLabel="Pomodoro Pause" keyboardType="number-pad" defaultValue={String(st.pomodoro.breakMin)} onChangeText={(v) => num(v, 1, 60, (n) => setSettings({ pomodoro: { ...st.pomodoro, breakMin: n } }))} /></View>
    </Card>
    <Card>
      <T v="head">YouTube beim Lernen</T>
      <View style={s.row}><View style={{ flex: 1 }}><T>Alle normalen Videos erlauben</T><T v="muted">Shorts und Vorschläge bleiben gesperrt.</T></View><Switch accessibilityLabel="Alle normalen Videos erlauben" disabled={locked} value={st.allowLearningVideos} onValueChange={(v) => setSettings({ allowLearningVideos: v })} trackColor={{ true: c.accent }} /></View>
      {!st.allowLearningVideos && <><T v="muted">Oder einzelne Lernvideos freigeben:</T>{st.allowedVideos.map((v) => <Row key={v} t={`youtu.be/${v}`} on={() => setSettings({ allowedVideos: st.allowedVideos.filter((q) => q !== v) })} />)}
        <Field placeholder="YouTube-Link einfügen" autoCapitalize="none" autoCorrect={false} value={vid} onChangeText={setVid} /><Btn title="Video freigeben" kind="soft" disabled={!videoId(vid)} onPress={() => { const id = videoId(vid)!; setSettings({ allowedVideos: [...new Set([...st.allowedVideos, id])] }); setVid(''); }} /></>}
      {locked && <T v="muted">Der Schalter ist während der Lernzeit fest.</T>}
    </Card>
    <Card><T v="head">Fächer</T>{st.categories.map((k) => <Row key={k} t={k} on={() => setSettings({ categories: st.categories.filter((q) => q !== k) })} />)}<Field placeholder="Neues Fach" value={cat} onChangeText={setCat} maxLength={40} /><Btn title="Hinzufügen" kind="soft" disabled={!cat.trim() || st.categories.includes(cat.trim())} onPress={() => { setSettings({ categories: [...st.categories, cat.trim()] }); setCat(''); }} /></Card>
    <Card><T v="head">Deine Daten</T><T v="muted">Alles bleibt auf diesem Gerät. Kein Konto bei uns, keine Werbung, kein Tracking. Bei Instagram und Co. meldest du dich direkt auf deren Seite an; Luisa Focus liest keine Passwörter oder Nachrichten.</T><Btn title="Daten exportieren" kind="soft" onPress={exportData} /><Btn title="Alles löschen" kind="plain" onPress={wipe} /></Card>
    <T v="muted" style={{ textAlign: 'center' }}>Luisa Focus 3.0 · {C.ACHIEVEMENTS.length} Erfolge zu entdecken</T>
  </Page>;
}

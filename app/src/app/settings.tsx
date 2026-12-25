import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Alert, Platform, Pressable, Share, Switch, View } from 'react-native';
import * as C from '../lib/core.js';
import { useStore } from '../lib/store';
import { Btn, Card, Field, Page, T, useUI } from '../lib/ui';

/** Zahlenfeld: speichert nur gültige Werte und sagt, was erlaubt ist. */
function Zahl({ label, wert, lo, hi, on }: { label: string; wert: number; lo: number; hi: number; on: (n: number) => void }) {
  const { c } = useUI();
  const [v, setV] = useState(String(wert)), gut = (t: string) => /^\d+$/.test(t.trim()) && +t >= lo && +t <= hi;
  return <View style={{ flex: 1, gap: 4 }}><Field accessibilityLabel={label} keyboardType="number-pad" maxLength={4} value={v} onChangeText={(t) => { setV(t); if (gut(t)) on(+t); }} />{!gut(v) && <T v="muted" style={{ color: c.rose }}>Bitte {lo} bis {hi}</T>}</View>;
}

export const videoId = (v: string) => (/(?:v=|youtu\.be\/|\/embed\/|\/live\/)([\w-]{11})/.exec(v) ?? /^([\w-]{11})$/.exec(v.trim()))?.[1] ?? null;

export default function Settings() {
  const { state, fassung, setSettings, replaceAll } = useStore();
  const { c, s } = useUI();
  const st = state.settings, locked = !!state.activeRun;
  const [cat, setCat] = useState(''); const [vid, setVid] = useState('');
  const Row = ({ t, on }: { t: string; on: () => void }) => <View style={[s.row, { minHeight: 36 }]}><T style={{ flex: 1 }}>{t}</T><Pressable accessibilityRole="button" accessibilityLabel={`${t} entfernen`} hitSlop={10} onPress={on}><Ionicons name="close" size={20} color={c.muted} /></Pressable></View>;
  const wipe = () => { const go = () => replaceAll(null); if (Platform.OS === 'web') { if (window.confirm('Alle Daten unwiderruflich löschen?')) go(); } else Alert.alert('Alle Daten löschen?', 'Lernzeiten, Garten, Planer und Notizen sind danach weg.', [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Löschen', style: 'destructive', onPress: go }]); };
  const exportData = () => { const j = JSON.stringify(state); if (Platform.OS === 'web') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([j], { type: 'application/json' })); a.download = 'isi-focus.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); } else Share.share({ message: j }).catch(() => {}); };
  const [text, setText] = useState<string | null>(null), [meldung, setMeldung] = useState('');
  const einspielen = (roh: string) => {
    const b = C.parseBackup(roh); if (!b) return setMeldung('Das ist keine Sicherung aus Isi Focus.');
    const n = C.mergeState(b).sessions.length, weg = b.sessions.length - n, go = () => { replaceAll(b); setText(null); setMeldung(`Eingespielt: ${n} ${n === 1 ? 'Lernzeit' : 'Lernzeiten'}.${weg ? ` ${weg} beschädigte ausgelassen.` : ''}`); }, frage = 'Die jetzigen Daten auf diesem Gerät werden ersetzt.';
    if (Platform.OS === 'web') { if (window.confirm(`Sicherung einspielen? ${frage}`)) go(); } else Alert.alert('Sicherung einspielen?', frage, [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Einspielen', onPress: go }]);
  };
  const importData = () => { setMeldung(''); if (Platform.OS !== 'web') return setText(text === null ? '' : null); const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.hidden = true; document.body.append(i); i.onchange = () => { i.files?.[0]?.text().then(einspielen, () => setMeldung('Die Datei lässt sich nicht lesen.')); i.remove(); }; i.click(); };
  return <Page edges={['bottom']}>
    <Card key={fassung}>
      <T v="muted">Name</T><Field accessibilityLabel="Name" defaultValue={st.name} maxLength={30} onChangeText={(v) => { if (v.trim()) setSettings({ name: v.trim() }); }} />
      <T v="muted">Tagesziel in Minuten</T><Zahl label="Tagesziel in Minuten" wert={st.dailyGoalMin} lo={5} hi={900} on={(n) => setSettings({ dailyGoalMin: n })} />
      <T v="muted">Pomodoro: Lernen und Pause in Minuten</T><View style={[s.row, { alignItems: 'flex-start' }]}><Zahl label="Pomodoro Lernzeit" wert={st.pomodoro.focusMin} lo={5} hi={120} on={(n) => setSettings({ pomodoro: { ...st.pomodoro, focusMin: n } })} /><Zahl label="Pomodoro Pause" wert={st.pomodoro.breakMin} lo={1} hi={60} on={(n) => setSettings({ pomodoro: { ...st.pomodoro, breakMin: n } })} /></View>
    </Card>
    <Card>
      <T v="head">YouTube beim Lernen</T>
      <View style={s.row}><View style={{ flex: 1 }}><T>Alle normalen Videos erlauben</T><T v="muted">Shorts und Vorschläge bleiben gesperrt.</T></View><Switch accessibilityLabel="Alle normalen Videos erlauben" disabled={locked} value={st.allowLearningVideos} onValueChange={(v) => setSettings({ allowLearningVideos: v })} trackColor={{ true: c.accent }} /></View>
      {!st.allowLearningVideos && <><T v="muted">Oder einzelne Lernvideos freigeben:</T>{st.allowedVideos.map((v) => <Row key={v} t={`youtu.be/${v}`} on={() => setSettings({ allowedVideos: st.allowedVideos.filter((q) => q !== v) })} />)}
        <Field placeholder="YouTube-Link einfügen" autoCapitalize="none" autoCorrect={false} value={vid} onChangeText={setVid} /><Btn title="Video freigeben" kind="soft" disabled={!videoId(vid)} onPress={() => { const id = videoId(vid)!; setSettings({ allowedVideos: [...new Set([...st.allowedVideos, id])] }); setVid(''); }} /></>}
      {locked && <T v="muted">Der Schalter ist während der Lernzeit fest.</T>}
    </Card>
    <Card><T v="head">Fächer</T>{st.categories.map((k) => <Row key={k} t={k} on={() => setSettings({ categories: st.categories.filter((q) => q !== k) })} />)}<Field placeholder="Neues Fach" value={cat} onChangeText={setCat} maxLength={40} /><Btn title="Hinzufügen" kind="soft" disabled={!cat.trim() || st.categories.includes(cat.trim())} onPress={() => { setSettings({ categories: [...st.categories, cat.trim()] }); setCat(''); }} /></Card>
    <Card><T v="head">Deine Daten</T><T v="muted">Alles bleibt auf diesem Gerät. Kein Konto bei uns, keine Werbung, kein Tracking. Bei Instagram und Co. meldest du dich direkt auf deren Seite an; Isi Focus liest keine Passwörter oder Nachrichten.</T><Btn title="Daten exportieren" kind="soft" onPress={exportData} /><Btn title="Sicherung einspielen" kind="soft" disabled={locked} onPress={importData} />
      {text !== null && <><Field accessibilityLabel="Text der Sicherung" placeholder="Exportierten Text hier einfügen" multiline autoCapitalize="none" autoCorrect={false} value={text} onChangeText={setText} style={{ maxHeight: 120, paddingTop: 12 }} /><Btn title="Übernehmen" kind="soft" disabled={!text.trim()} onPress={() => einspielen(text)} /></>}
      {!!meldung && <T accessibilityLiveRegion="polite">{meldung}</T>}<Btn title="Alles löschen" kind="plain" onPress={wipe} /></Card>
    <T v="muted" style={{ textAlign: 'center' }}>Isi Focus 3.2 · {C.ACHIEVEMENTS.length} Erfolge zu entdecken</T>
  </Page>;
}

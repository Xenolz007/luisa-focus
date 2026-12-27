import Constants from 'expo-constants';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import * as C from '../lib/core.js';
import { teileSicherung, waehleSicherung } from '../lib/sicherung';
import { useStore } from '../lib/store';
import { Btn, Card, Field, Page, Schalter, T, useUI, Weg } from '../lib/ui';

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
  const [cat, setCat] = useState(''); const [vid, setVid] = useState(''); const [ohneName, setOhneName] = useState(false);
  const neuesFach = () => { const f = cat.trim(); if (!f || st.categories.includes(f)) return; setSettings({ categories: [...st.categories, f] }); setCat(''); };
  const neuesVideo = () => { const id = videoId(vid); if (!id || locked) return; setSettings({ allowedVideos: [...new Set([...st.allowedVideos, id])] }); setVid(''); };
  const Row = ({ t, on }: { t: string; on: () => void }) => <View style={s.row}><T style={{ flex: 1 }}>{t}</T><Weg label={`${t} entfernen`} on={on} /></View>;
  const wipe = () => { const go = () => replaceAll(null); if (Platform.OS === 'web') { if (window.confirm('Alle Daten unwiderruflich löschen?')) go(); } else Alert.alert('Alle Daten löschen?', 'Lernzeiten, Garten, Planer und Notizen sind danach weg.', [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Löschen', style: 'destructive', onPress: go }]); };
  const exportData = () => { teileSicherung(JSON.stringify(state)); };
  const [text, setText] = useState<string | null>(null), [meldung, setMeldung] = useState('');
  const einspielen = (roh: string) => {
    const b = C.parseBackup(roh); if (!b) return setMeldung('Das ist keine Sicherung aus Isi Focus, oder sie ist unvollständig.'); if (C.istNeuer(b)) return setMeldung('Diese Sicherung stammt aus einer neueren Fassung. Bitte aktualisiere zuerst die App.');
    const gut = C.mergeState(b), n = gut.sessions.length, weg = (['sessions', 'tasks', 'exams', 'deadlines'] as const).reduce((a, k) => a + (Array.isArray((b as any)[k]) ? (b as any)[k].length : 0) - gut[k].length, 0), go = () => { replaceAll(b); setText(null); setMeldung(`Eingespielt: ${n} ${n === 1 ? 'Lernzeit' : 'Lernzeiten'}.${weg ? ` ${weg} ${weg === 1 ? 'beschädigter Eintrag' : 'beschädigte Einträge'} ausgelassen.` : ''}`); }, frage = 'Die jetzigen Daten auf diesem Gerät werden ersetzt.';
    if (Platform.OS === 'web') { if (window.confirm(`Sicherung einspielen? ${frage}`)) go(); } else Alert.alert('Sicherung einspielen?', frage, [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Einspielen', onPress: go }]);
  };
  const importData = () => { setMeldung(''); waehleSicherung().then((t) => { if (t !== null) einspielen(t); }).catch(() => setMeldung('Die Datei lässt sich nicht lesen.')); };
  return <Page edges={['bottom']}>
    <Card key={fassung}>
      <T v="muted">Name</T><Field accessibilityLabel="Name" defaultValue={st.name} maxLength={30} onChangeText={(v) => { setOhneName(!v.trim()); if (v.trim()) setSettings({ name: v.trim() }); }} />{ohneName && <T v="muted" style={{ color: c.rose }}>Bitte einen Namen eingeben</T>}
      <T v="muted">Tagesziel in Minuten</T><Zahl label="Tagesziel in Minuten" wert={st.dailyGoalMin} lo={5} hi={900} on={(n) => setSettings({ dailyGoalMin: n })} />
      <T v="muted">Pomodoro: Lernen und Pause in Minuten</T><View style={[s.row, { alignItems: 'flex-start' }]}><Zahl label="Pomodoro Lernzeit" wert={st.pomodoro.focusMin} lo={5} hi={120} on={(n) => setSettings({ pomodoro: { ...st.pomodoro, focusMin: n } })} /><Zahl label="Pomodoro Pause" wert={st.pomodoro.breakMin} lo={1} hi={60} on={(n) => setSettings({ pomodoro: { ...st.pomodoro, breakMin: n } })} /></View>
    </Card>
    <Card>
      <T v="head">YouTube beim Lernen</T>
      <View style={s.row}><View style={{ flex: 1 }}><T>Alle normalen Videos erlauben</T><T v="muted">Shorts und Vorschläge bleiben gesperrt.</T></View><Schalter label="Alle normalen Videos erlauben" disabled={locked} wert={st.allowLearningVideos} on={(v) => setSettings({ allowLearningVideos: v })} /></View>
      {!st.allowLearningVideos && <><T v="muted">Oder einzelne Lernvideos freigeben:</T>{st.allowedVideos.map((v) => <Row key={v} t={`youtu.be/${v}`} on={() => setSettings({ allowedVideos: st.allowedVideos.filter((q) => q !== v) })} />)}
        <Field placeholder="YouTube-Link einfügen" autoCapitalize="none" autoCorrect={false} value={vid} onChangeText={setVid} onSubmitEditing={neuesVideo} /><Btn title="Video freigeben" kind="soft" disabled={!videoId(vid) || locked} onPress={neuesVideo} /></>}
      {locked && <T v="muted">Während der Lernzeit nicht änderbar.</T>}
    </Card>
    <Card><T v="head">Fächer</T>{st.categories.map((k) => <Row key={k} t={k} on={() => setSettings({ categories: st.categories.filter((q) => q !== k) })} />)}<Field placeholder="Neues Fach" value={cat} onChangeText={setCat} maxLength={40} onSubmitEditing={neuesFach} />{st.categories.includes(cat.trim()) && <T v="muted">Dieses Fach gibt es schon.</T>}<Btn title="Hinzufügen" kind="soft" disabled={!cat.trim() || st.categories.includes(cat.trim())} onPress={neuesFach} /></Card>
    <Card><T v="head">Deine Daten</T><T v="muted">Alles bleibt auf diesem Gerät. Kein Konto bei uns, keine Werbung, kein Tracking. Bei Instagram und Co. meldest du dich direkt auf deren Seite an; Isi Focus liest keine Passwörter oder Nachrichten.</T><Btn title="Daten exportieren" kind="soft" onPress={exportData} /><Btn title="Sicherung einspielen" kind="soft" disabled={locked} onPress={importData} />{Platform.OS !== 'web' && <Btn title="Stattdessen Text einfügen" kind="plain" disabled={locked} onPress={() => { setMeldung(''); setText(text === null ? '' : null); }} />}
      {text !== null && <><Field accessibilityLabel="Text der Sicherung" placeholder="Exportierten Text hier einfügen" multiline autoCapitalize="none" autoCorrect={false} value={text} onChangeText={setText} style={{ maxHeight: 120, paddingTop: 12 }} /><Btn title="Übernehmen" kind="soft" disabled={!text.trim()} onPress={() => einspielen(text)} /></>}
      {!!meldung && <T accessibilityLiveRegion="polite">{meldung}</T>}<Btn title="Alles löschen" kind="plain" onPress={wipe} /></Card>
    <T v="muted" style={{ textAlign: 'center' }}>Isi Focus {(Constants.expoConfig?.version ?? '').split('.').slice(0, 2).join('.')} · {C.ACHIEVEMENTS.length} Erfolge zu entdecken</T>
  </Page>;
}

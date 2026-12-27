import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import * as C from '../../lib/core.js';
import { useStore, type Item } from '../../lib/store';
import { Btn, Card, Chip, Field, Kopf, Page, T, useUI, Weg } from '../../lib/ui';

type Kind = 'tasks' | 'exams' | 'deadlines';
const KINDS: [Kind, string][] = [['tasks', 'Aufgabe'], ['exams', 'Prüfung'], ['deadlines', 'Abgabe']];
// „24.1.“ oder „24.1.2027“; ohne Jahr ist der nächste passende Tag gemeint.
export function parseDay(v: string, now: number): number | null {
  const m = /^\s*(\d{1,2})\.\s*(\d{1,2})\.?\s*(\d{4})?\s*$/.exec(v); if (!m) return null;
  const mk = (y: number) => { const d = new Date(y, +m[2] - 1, +m[1], 12); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] ? d.getTime() : null; };
  if (m[3]) return mk(+m[3]);
  for (let y = new Date(now).getFullYear(), n = 0; n < 9; n++) { const t = mk(y + n); if (t !== null && t >= C.startOfDay(now)) return t; } // bis zu 8 Jahre: 29.2.
  return null;
}
export default function Plan() {
  const { state, now, update, fassung } = useStore();
  const { c, s } = useUI();
  const [kind, setKind] = useState<Kind>('tasks'); const [text, setText] = useState(''); const [date, setDate] = useState('');
  const ts = parseDay(date, now), badDate = date.trim() !== '' && ts === null;
  const ok = text.trim() !== '' && !badDate && (kind === 'tasks' || ts !== null);
  const zu = useRef(false); useEffect(() => { zu.current = false; }); // zweiter Tipp vor dem Neuzeichnen zählt nicht
  const add = () => { if (!ok || zu.current) return; zu.current = true; const item: Item = { id: 'i' + Date.now(), text: text.trim(), ...(kind === 'tasks' ? { day: ts ? C.dayKey(ts) : null, done: false } : { ts: ts! }) }; update((p) => ({ ...p, [kind]: [...p[kind], item] })); setText(''); setDate(''); };
  const [zuletzt, setGeloescht] = useState<{ k: Kind; item: Item; stelle: number; fassung: number } | null>(null), geloescht = zuletzt?.fassung === fassung ? zuletzt : null; // andere Daten eingespielt: nichts Altes zurückholen
  const del = (k: Kind, id: string) => { const stelle = state[k].findIndex((i) => i.id === id); if (stelle < 0) return; setGeloescht({ k, item: state[k][stelle], stelle, fassung }); update((p) => ({ ...p, [k]: p[k].filter((i) => i.id !== id) })); };
  useEffect(() => { if (!zuletzt) return; const t = setTimeout(() => setGeloescht(null), 12000); return () => clearTimeout(t); }, [zuletzt]);
  const zurueck = () => { const g = geloescht; if (!g) return; setGeloescht(null); update((p) => (p[g.k].some((i) => i.id === g.item.id) ? p : { ...p, [g.k]: [...p[g.k].slice(0, g.stelle), g.item, ...p[g.k].slice(g.stelle)] })); };
  const dates = [...state.exams.map((e) => ({ ...e, k: 'exams' as Kind, l: 'Prüfung' })), ...state.deadlines.map((e) => ({ ...e, k: 'deadlines' as Kind, l: 'Abgabe' }))].sort((a, b) => a.ts! - b.ts!);
  const tasks = [...state.tasks].sort((a, b) => Number(!!a.done) - Number(!!b.done) || (a.day ?? '9').localeCompare(b.day ?? '9'));
  return <Page>
    <Kopf title="Planer" text="Aufgaben, Prüfungen und Abgaben" bilder={[['lavendel', 96], ['katze2', 84]]} />
    <Card>
      <View style={s.wrap}>{KINDS.map(([k, l]) => <Chip key={k} label={l} on={kind === k} onPress={() => setKind(k)} />)}</View>
      <Field placeholder={kind === 'tasks' ? 'Was steht an?' : kind === 'exams' ? 'Welche Prüfung?' : 'Was gibst du ab?'} value={text} onChangeText={setText} maxLength={120} onSubmitEditing={add} />
      <Field placeholder={kind === 'tasks' ? 'Tag, z. B. 24.1. (freiwillig)' : 'Tag, z. B. 24.1.'} value={date} onChangeText={setDate} keyboardType="numbers-and-punctuation" onSubmitEditing={add} />
      {badDate && <T v="muted" style={{ color: c.rose }}>Bitte so eingeben: 24.1. oder 24.1.2027</T>}
      <Btn title="Hinzufügen" kind="soft" disabled={!ok} onPress={add} />
    </Card>
    {geloescht && <Card><View style={s.row}><T style={{ flex: 1 }} numberOfLines={2} accessibilityLiveRegion="polite">„{geloescht.item.text}“ gelöscht</T><Btn title="Rückgängig" kind="soft" onPress={zurueck} /></View></Card>}
    {dates.length > 0 && <Card><T v="head">Termine</T>{dates.map((e) => { const d = C.daysUntil(e.ts!, now); return <View key={e.id} style={s.row}><View style={{ flex: 1 }}><T>{e.text}</T><T v="muted">{e.l} · {new Date(e.ts!).toLocaleDateString('de-DE')}</T></View><T v="head" style={{ color: d >= 0 && d <= 7 ? c.rose : c.ink }}>{d < 0 ? 'vorbei' : d === 0 ? 'heute' : d === 1 ? 'morgen' : `${d} Tage`}</T><Weg label={`${e.text} löschen`} on={() => del(e.k, e.id)} /></View>; })}</Card>}
    <Card><T v="head">Aufgaben</T>{tasks.length === 0 && <T v="muted">Noch nichts eingetragen.</T>}{tasks.map((t) => <View key={t.id} style={s.row}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!t.done }} aria-checked={!!t.done} accessibilityLabel={t.text} style={[s.row, { flex: 1, minHeight: 44 }]} onPress={() => update((p) => { const n = { ...p, tasks: p.tasks.map((q) => (q.id === t.id ? { ...q, done: !q.done } : q)) }; return { ...n, unlocked: [...new Set([...p.unlocked, ...C.unlockedAchievements(n as any, Date.now())])] }; })}>
        <Ionicons name={t.done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={c.accent} /><View style={{ flex: 1 }}><T style={t.done ? { textDecorationLine: 'line-through', color: c.muted } : undefined}>{t.text}</T>{!!t.day && <T v="muted">{new Date(t.day + 'T12:00').toLocaleDateString('de-DE')}</T>}</View></Pressable><Weg label={`${t.text} löschen`} on={() => del('tasks', t.id)} /></View>)}</Card>
    <Card><T v="head">Notizen</T><Field multiline accessibilityLabel="Notizen" value={state.notes} onChangeText={(v) => update((p) => ({ ...p, notes: v }))} placeholder="Nur auf diesem Gerät" style={{ minHeight: 110, paddingTop: 12, textAlignVertical: 'top' }} /></Card>
  </Page>;
}

import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, useWindowDimensions, View, type TextInput } from 'react-native';
import * as C from '../../lib/core.js';
import { useStore, type Item } from '../../lib/store';
import { Btn, Card, Chip, Field, Kopf, Page, T, useUI, Weg } from '../../lib/ui';

type Kind = 'tasks' | 'exams' | 'deadlines';
type Eingabe = { kind: Kind; text: string; ts: number | null };
const KINDS: [Kind, string][] = [['tasks', 'Aufgabe'], ['exams', 'Prüfung'], ['deadlines', 'Abgabe']];
const FRAGE = { tasks: 'Was steht an?', exams: 'Welche Prüfung?', deadlines: 'Was gibst du ab?' };
// „24.1.“, „24.1.27“ oder „24.1.2027“; ohne Jahr ist der nächste passende Tag gemeint.
export function parseDay(v: string, now: number): number | null {
  const m = /^\s*(\d{1,2})\.\s*(\d{1,2})\.?\s*(\d{4}|\d{2})?\s*$/.exec(v); if (!m) return null;
  const mk = (y: number) => { const d = new Date(y, +m[2] - 1, +m[1], 12); return d.getFullYear() === y && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1] ? d.getTime() : null; };
  if (m[3]) return mk(m[3].length === 2 ? 2000 + +m[3] : +m[3]);
  for (let y = new Date(now).getFullYear(), n = 0; n < 9; n++) { const t = mk(y + n); if (t !== null && t >= C.startOfDay(now)) return t; } // bis zu 8 Jahre: 29.2.
  return null;
}
const mittag = (i: Item) => i.ts ?? (i.day ? new Date(i.day + 'T12:00').getTime() : NaN);
/** „24.1.2027“, leer ohne oder mit unmöglichem Tag. */
const datum = (ts: number) => (Number.isNaN(ts) ? '' : new Date(ts).toLocaleDateString('de-DE'));
/** Eintrag der gewählten Art. Beim Ändern bleiben Kennung, Häkchen und die genaue Zeit am selben Tag erhalten. */
function baue({ kind, text, ts }: Eingabe, alt: Item): Item {
  const { day: _, ts: vorher, done, ...rest } = alt;
  if (kind === 'tasks') return { ...rest, text, day: ts === null ? null : C.dayKey(ts), done: !!done };
  return { ...rest, text, ts: vorher !== undefined && C.dayKey(vorher) === C.dayKey(ts!) ? vorher : ts!, ...(done ? { done } : null) };
}

/** Felder zum Eintragen und zum Ändern (dann mit alt). */
function Formular({ alt, now, on, zurueck }: { alt?: Eingabe; now: number; on: (e: Eingabe) => void; zurueck?: () => void }) {
  const { c, s } = useUI();
  const [kind, setKind] = useState<Kind>(alt?.kind ?? 'tasks'); const [text, setText] = useState(alt?.text ?? ''); const [date, setDate] = useState(alt?.ts ? datum(alt.ts) : '');
  const ts = parseDay(date, now), badDate = date.trim() !== '' && ts === null, tag = useRef<ComponentRef<typeof TextInput>>(null);
  const ok = text.trim() !== '' && !badDate && (kind === 'tasks' || ts !== null);
  const zu = useRef(false); useEffect(() => { zu.current = false; }); // zweiter Tipp vor dem Neuzeichnen zählt nicht
  const los = () => { if (!ok || zu.current) return; zu.current = true; on({ kind, text: text.trim(), ts }); if (!alt) { setText(''); setDate(''); } };
  const esc = (e: { nativeEvent: { key: string } }) => { if (e.nativeEvent.key === 'Escape') zurueck?.(); };
  return <>
    <View style={s.wrap}>{KINDS.map(([k, l]) => <Chip key={k} label={l} on={kind === k} onPress={() => setKind(k)} />)}</View>
    <Field accessibilityLabel={alt && 'Text ändern'} autoFocus={!!alt} placeholder={FRAGE[kind]} value={text} onChangeText={setText} maxLength={Math.max(120, alt?.text.length ?? 0)} onKeyPress={esc} onSubmitEditing={() => (text.trim() && !ok ? tag.current?.focus() : los())} />
    <Field ref={tag} accessibilityLabel={alt && 'Tag ändern'} placeholder={kind === 'tasks' ? 'Tag, z. B. 24.1. (freiwillig)' : 'Tag, z. B. 24.1.'} value={date} onChangeText={setDate} keyboardType="numbers-and-punctuation" onKeyPress={esc} onSubmitEditing={los} />
    {badDate ? <T v="muted" style={{ color: c.rose }}>Bitte so eingeben: 24.1. oder 24.1.2027</T> : !!alt && kind !== 'tasks' && ts === null && <T v="muted" style={{ color: c.rose }}>Hier braucht es einen Tag.</T>}
    <Btn title={alt ? 'Speichern' : 'Hinzufügen'} kind="soft" disabled={!ok} onPress={los} />
    {zurueck && <Btn title="Abbrechen" kind="plain" onPress={zurueck} />}
  </>;
}

export default function Plan() {
  const { state, now, update, fassung } = useStore();
  const { c, s } = useUI(), { width, fontScale } = useWindowDimensions(), eng = width / fontScale < 420, reihe = [s.row, width < 350 && { gap: 8 }]; // schmal: Countdown unter den Text, sonst brechen lange Wörter mittendrin
  const add = (e: Eingabe) => { const item = baue(e, { id: 'i' + Date.now(), text: '' }); update((p) => ({ ...p, [e.kind]: [...p[e.kind], item] })); };
  // Ändern: Nur ein Eintrag ist offen. Wurden andere Daten eingespielt, schließt er sich.
  const [offen, setOffen] = useState<{ k: Kind; id: string; fassung: number } | null>(null), fokus = useRef('');
  const zu = (id: string) => { fokus.current = id; setOffen(null); };
  const aendern = (k: Kind, id: string, e: Eingabe) => { zu(id); update((p) => { const alt = p[k].find((i) => i.id === id); if (!alt) return p; /* inzwischen gelöscht */ const item = baue(e, alt); return e.kind === k ? { ...p, [k]: p[k].map((i) => (i.id === id ? item : i)) } : { ...p, [k]: p[k].filter((i) => i.id !== id), [e.kind]: [...p[e.kind].filter((i) => i.id !== id), item] }; }); };
  const [zuletzt, setGeloescht] = useState<{ k: Kind; item: Item; stelle: number; fassung: number } | null>(null), geloescht = zuletzt?.fassung === fassung ? zuletzt : null; // andere Daten eingespielt: nichts Altes zurückholen
  const del = (k: Kind, id: string) => { const stelle = state[k].findIndex((i) => i.id === id); if (stelle < 0) return; setGeloescht({ k, item: state[k][stelle], stelle, fassung }); update((p) => ({ ...p, [k]: p[k].filter((i) => i.id !== id) })); };
  useEffect(() => { if (!zuletzt) return; const t = setTimeout(() => setGeloescht(null), 12000); return () => clearTimeout(t); }, [zuletzt]);
  const zurueck = () => { const g = geloescht; if (!g) return; setGeloescht(null); update((p) => (p[g.k].some((i) => i.id === g.item.id) ? p : { ...p, [g.k]: [...p[g.k].slice(0, g.stelle), g.item, ...p[g.k].slice(g.stelle)] })); };
  // „Rückgängig“ steht dort, wo der Eintrag war: In langen Listen wäre es oben nicht zu sehen.
  const liste = (k: Kind): (Item & { k: Kind; weg?: boolean })[] => { const l = state[k].map((i) => ({ ...i, k })), g = geloescht; return g?.k === k && !l.some((i) => i.id === g.item.id) ? [...l.slice(0, g.stelle), { ...g.item, k, weg: true }, ...l.slice(g.stelle)] : l; };
  const dates = [...liste('exams'), ...liste('deadlines')].sort((a, b) => a.ts! - b.ts!);
  const tasks = liste('tasks').sort((a, b) => Number(!!a.done) - Number(!!b.done) || (a.day ?? '9').localeCompare(b.day ?? '9'));
  const [ganz, setGanz] = useState(false); useEffect(() => { let t: ReturnType<typeof setTimeout>; const r = requestAnimationFrame(() => { t = setTimeout(() => setGanz(true), 0); }); return () => { cancelAnimationFrame(r); clearTimeout(t); }; }, []); // lange Listen: zuerst zeichnen, was zu sehen ist, den Rest gleich danach
  const zeile = (i: Item & { k: Kind; weg?: boolean }, inhalt: ReactNode) => i.weg ? <View key={i.id} style={s.row}><T style={{ flex: 1 }} numberOfLines={2} accessibilityLiveRegion="polite">„{i.text}“ gelöscht</T><Btn title="Rückgängig" kind="soft" onPress={zurueck} /></View>
    : offen?.id === i.id && offen.k === i.k && offen.fassung === fassung ? <View key={i.id} style={{ gap: 12, paddingVertical: 6 }}><Formular alt={{ kind: i.k, text: i.text, ts: mittag(i) || null }} now={now} on={(e) => aendern(i.k, i.id, e)} zurueck={() => zu(i.id)} /></View>
    : <View key={i.id} style={reihe}>{inhalt}<View style={{ flexDirection: 'row', marginLeft: -12 }}><Stift label={`${i.text} bearbeiten`} on={() => setOffen({ k: i.k, id: i.id, fassung })} fokus={() => { if (fokus.current !== i.id) return false; fokus.current = ''; return true; }} /><Weg label={`${i.text} löschen`} on={() => del(i.k, i.id)} /></View></View>;
  return <Page>
    <Kopf title="Planer" text="Aufgaben, Prüfungen und Abgaben" bilder={[['lavendel', 96], ['katze2', 84]]} />
    <Card><Formular now={now} on={add} /></Card>
    {dates.length > 0 && <Card><T v="head">Termine</T>{dates.map((e) => { const d = C.daysUntil(e.ts!, now), rest = <T v="head" accessibilityRole="none" style={{ color: d >= 0 && d <= 7 ? c.rose : c.ink }}>{d < 0 ? 'vorbei' : d === 0 ? 'heute' : d === 1 ? 'morgen' : `${d} Tage`}</T>; return zeile(e, <><View style={{ flex: 1 }}><T>{e.text}</T><T v="muted">{e.k === 'exams' ? 'Prüfung' : 'Abgabe'} · {datum(e.ts!)}</T>{eng && rest}</View>{!eng && rest}</>); })}</Card>}
    <Card><T v="head">Aufgaben</T>{tasks.length === 0 && <T v="muted">Noch nichts eingetragen.</T>}{(ganz ? tasks : tasks.slice(0, 40)).map((t) => { const tag = mittag(t), d = C.daysUntil(tag, now); return zeile(t, <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!t.done }} aria-checked={!!t.done} accessibilityLabel={t.text} style={[reihe, { flex: 1, minHeight: 44 }]} onPress={() => update((p) => { const n = { ...p, tasks: p.tasks.map((q) => (q.id === t.id ? { ...q, done: !q.done } : q)) }; return { ...n, unlocked: [...new Set([...p.unlocked, ...C.unlockedAchievements(n as any, Date.now())])] }; })}>
        <Ionicons name={t.done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={c.accent} /><View style={{ flex: 1 }}><T style={t.done ? { textDecorationLine: 'line-through', color: c.muted } : undefined}>{t.text}</T>{!!datum(tag) && <T v="muted">{d === 0 ? 'heute' : d === 1 ? 'morgen' : datum(tag)}</T>}</View></Pressable>); })}</Card>
    <Card><T v="head">Notizen</T><Field multiline accessibilityLabel="Notizen" value={state.notes} onChangeText={(v) => update((p) => ({ ...p, notes: v }))} placeholder="Nur auf diesem Gerät" style={[{ minHeight: 110, paddingTop: 12, textAlignVertical: 'top' }, Platform.OS === 'web' && ({ fieldSizing: 'content' } as object)]} /></Card>
  </Page>;
}

/** Stift zum Ändern. Nach dem Schließen bekommt er im Web mit Tastatur den Fokus zurück. */
function Stift({ label, on, fokus }: { label: string; on: () => void; fokus: () => boolean }) {
  const { c } = useUI(), ref = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => { if (fokus() && Platform.OS === 'web' && window.matchMedia('(pointer: fine)').matches) ref.current?.focus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <Pressable ref={ref} accessibilityRole="button" accessibilityLabel={label} onPress={on} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="pencil-outline" size={19} color={c.muted} /></Pressable>;
}

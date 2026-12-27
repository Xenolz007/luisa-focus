import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import * as C from '../../lib/core.js';
import { ARTEN } from '../../lib/gartenarten.js';
import { useStore } from '../../lib/store';
import { F } from '../../lib/theme';
import { Bar, Bild, BLUME, Btn, Card, Kopf, Page, T, useUI, type Deko } from '../../lib/ui';

// Schmale Geräte: kleinere Zahlen, damit „22 Std. 36 Min.“ in einer Zeile bleibt und nicht an die Nachbarzahl stößt.
const Num = ({ n, l }: { n: string; l: string }) => { const b = useWindowDimensions().width; return <View style={{ width: '47%' }}><T v="big" maxFontSizeMultiplier={1.3} style={b < 385 && { fontSize: b < 350 ? 16.5 : 19 }}>{n}</T><T v="muted" maxFontSizeMultiplier={1.3}>{l}</T></View>; };
export default function Progress() {
  const { state, now } = useStore();
  const { c, s } = useUI();
  const [all, setAll] = useState(false);
  const ses = state.sessions as any;
  const t = C.totals(ses, now), days = C.lastDays(ses, now, 7) as { key: string; ts: number; minutes: number }[], max = Math.max(30, ...days.map((d) => d.minutes));
  const plants = C.gardenPlants(t.total) as string[], art = ARTEN[plants.length], kommt = C.MEILENSTEINE.filter((m) => m.min > t.total).slice(0, 3), next = C.gardenNext(t.total), cats = C.byCategory(ses) as { name: string; minutes: number }[], best = C.bests(ses);
  const ach = C.ACHIEVEMENTS.filter((a) => all || state.unlocked.includes(a.id));
  return <Page>
    <Kopf title="Erfolge" text={`${plants.length} ${plants.length === 1 ? 'Blume' : 'Blumen'}, ${state.garten.federn.length} goldene ${state.garten.federn.length === 1 ? 'Feder' : 'Federn'}`} bilder={[['sonnenblume', 104], ['katze', 78]]} />
    <Card><T v="head">Dein Garten</T><T>Je 20 Minuten Lernzeit wächst eine Blume. Mit der Zeit ziehen Tauben und Katzen ein. Nichts verwelkt.</T>
      {art && <View style={s.row}><Bild name={BLUME[art].bild} size={48} /><View style={{ flex: 1, gap: 6 }}><T>Noch {next.minutesLeft} Min. bis: {BLUME[art].name}</T><Bar value={next.progress} farbe={c.blatt} /></View></View>}
      {kommt.map((m) => <View key={m.min} style={s.row}><Bild name={m.bild as Deko} size={48} /><View style={{ flex: 1 }}><T>{m.text}</T><T v="muted">noch {C.formatDuration(m.min - t.total)}</T></View></View>)}
      <T v="muted">Geheimnisse im Garten entdeckt: {state.garten.funde.length} von {C.GEHEIMNISSE}</T>
      <Btn title="Garten öffnen" onPress={() => router.push('/garten')} /></Card>
    <Card><T v="head">Letzte 7 Tage</T><View style={{ flexDirection: 'row', height: 130, gap: 8, alignItems: 'flex-end' }}>{days.map((d) => <View key={d.key} accessible accessibilityLabel={`${new Date(d.ts).toLocaleDateString('de-DE', { weekday: 'long' })}: ${d.minutes} Minuten`} style={{ flex: 1, alignItems: 'center', gap: 4 }}><T v="muted" maxFontSizeMultiplier={1.3} style={{ fontSize: 12 }}>{d.minutes || ''}</T><View style={{ width: '70%', height: Math.max(3, (d.minutes / max) * 80), borderRadius: 10, backgroundColor: d.minutes ? c.accent : c.soft }} /><T v="muted" maxFontSizeMultiplier={1.3} style={{ fontSize: 12 }}>{new Date(d.ts).toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}</T></View>)}</View></Card>
    <Card><View style={[s.wrap, { rowGap: 14 }]}><Num n={C.formatDuration(t.week)} l="Diese Woche" /><Num n={C.formatDuration(t.month)} l="Dieser Monat" /><Num n={C.formatDuration(t.total)} l="Insgesamt" /><Num n={C.formatDuration(best.longest)} l="Längste Lernzeit" /><Num n={String(t.count)} l="Abgeschlossen" /><Num n={String(state.blockedCount)} l="Reels & Co. gesperrt" /></View></Card>
    {cats.length > 0 && <Card><T v="head">Fächer</T>{cats.map((k) => <View key={k.name} style={{ gap: 4 }}><View style={[s.row, { justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 0 }]}><T style={{ flexGrow: 1, flexShrink: 1 }}>{k.name}</T><T v="muted" style={{ flexShrink: 0, marginLeft: 'auto' }}>{C.formatDuration(k.minutes)}</T></View><Bar value={k.minutes / Math.max(1, cats[0].minutes)} /></View>)}</Card>}
    <Card><T v="head">Erfolge {C.ACHIEVEMENTS.filter((a) => state.unlocked.includes(a.id)).length} von {C.ACHIEVEMENTS.length}</T>{ach.map((a) => <View key={a.id} style={s.row}><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: state.unlocked.includes(a.id) ? c.sonne : c.soft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={state.unlocked.includes(a.id) ? 'star' : 'lock-closed-outline'} size={22} color={state.unlocked.includes(a.id) ? '#7A4B00' : c.muted} /></View><View style={{ flex: 1 }}><T style={{ fontFamily: F.m, ...(state.unlocked.includes(a.id) ? null : { color: c.muted }) }}>{a.title}</T><T v="muted">{a.text}</T></View></View>)}<Btn title={all ? 'Weniger zeigen' : 'Alle zeigen'} kind="plain" onPress={() => setAll(!all)} /></Card>
  </Page>;
}

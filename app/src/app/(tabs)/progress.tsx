import { useState } from 'react';
import { View } from 'react-native';
import * as C from '../../lib/core.js';
import { useStore } from '../../lib/store';
import { Bar, Btn, Card, Page, T, useUI } from '../../lib/ui';

export default function Progress() {
  const { state, now } = useStore();
  const { c, s } = useUI();
  const [all, setAll] = useState(false);
  const ses = state.sessions as any;
  const t = C.totals(ses, now), days = C.lastDays(ses, now, 7) as { key: string; ts: number; minutes: number }[], max = Math.max(30, ...days.map((d) => d.minutes));
  const plants = C.gardenPlants(t.total) as string[], next = C.gardenNext(t.total), cats = C.byCategory(ses) as { name: string; minutes: number }[], best = C.bests(ses);
  const Num = ({ n, l }: { n: string; l: string }) => <View style={{ width: '47%' }}><T v="big">{n}</T><T v="muted">{l}</T></View>;
  const ach = C.ACHIEVEMENTS.filter((a) => all || state.unlocked.includes(a.id));
  return <Page>
    <T v="title">Fortschritt</T>
    <Card><T v="head">Dein Garten</T>{plants.length ? <T style={{ fontSize: 28, lineHeight: 40 }}>{plants.slice(-60).join(' ')}</T> : <T v="muted">Nach 20 Minuten Lernzeit wächst hier die erste Pflanze.</T>}{plants.length > 60 && <T v="muted">und {plants.length - 60} weitere</T>}<Bar value={next.progress} /><T v="muted">Noch {next.minutesLeft} Min. bis zur nächsten Pflanze</T></Card>
    <Card><T v="head">Letzte 7 Tage</T><View style={{ flexDirection: 'row', height: 130, gap: 8, alignItems: 'flex-end' }}>{days.map((d) => <View key={d.key} accessible accessibilityLabel={`${new Date(d.ts).toLocaleDateString('de-DE', { weekday: 'long' })}: ${d.minutes} Minuten`} style={{ flex: 1, alignItems: 'center', gap: 4 }}><T v="muted" style={{ fontSize: 12 }}>{d.minutes || ''}</T><View style={{ width: '70%', height: Math.max(3, (d.minutes / max) * 80), borderRadius: 6, backgroundColor: d.minutes ? c.accent : c.soft }} /><T v="muted" style={{ fontSize: 12 }}>{new Date(d.ts).toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}</T></View>)}</View></Card>
    <Card><View style={[s.wrap, { rowGap: 14 }]}><Num n={C.formatDuration(t.week)} l="Diese Woche" /><Num n={C.formatDuration(t.month)} l="Dieser Monat" /><Num n={C.formatDuration(t.total)} l="Insgesamt" /><Num n={C.formatDuration(best.longest)} l="Längste Lernzeit" /><Num n={String(t.count)} l="Abgeschlossen" /><Num n={String(state.blockedCount)} l="Reels & Co. gesperrt" /></View></Card>
    {cats.length > 0 && <Card><T v="head">Fächer</T>{cats.map((k) => <View key={k.name} style={{ gap: 4 }}><View style={[s.row, { justifyContent: 'space-between' }]}><T>{k.name}</T><T v="muted">{C.formatDuration(k.minutes)}</T></View><Bar value={k.minutes / Math.max(1, cats[0].minutes)} /></View>)}</Card>}
    <Card><T v="head">Erfolge {state.unlocked.length} von {C.ACHIEVEMENTS.length}</T>{ach.map((a) => <View key={a.id} style={{ opacity: state.unlocked.includes(a.id) ? 1 : 0.55 }}><T>{a.title}</T><T v="muted">{a.text}</T></View>)}<Btn title={all ? 'Weniger zeigen' : 'Alle zeigen'} kind="plain" onPress={() => setAll(!all)} /></Card>
  </Page>;
}

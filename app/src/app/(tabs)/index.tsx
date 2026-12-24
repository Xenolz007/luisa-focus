import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, Switch, View } from 'react-native';
import * as C from '../../lib/core.js';
import { useStore } from '../../lib/store';
import { Bar, Btn, Card, Chip, Field, Page, T, useUI } from '../../lib/ui';

const TIMES = [15, 25, 45, 60, 90, 120];

export default function Learn() {
  const { state, finished } = useStore();
  return state.activeRun ? <Running /> : finished ? <Done /> : <Start />;
}

function Start() {
  const { state, now, start } = useStore();
  const { c, s } = useUI();
  const st = state.settings;
  const [min, setMin] = useState(st.lastDuration);
  const [own, setOwn] = useState(!TIMES.includes(st.lastDuration));
  const [cat, setCat] = useState<string | null>(st.lastCategory && st.categories.includes(st.lastCategory) ? st.lastCategory : null);
  const [strict, setStrict] = useState(false);
  const [pomo, setPomo] = useState(false);
  const [more, setMore] = useState(false);
  const today = C.totals(state.sessions as any, now).today;
  const days = C.streak(state.sessions as any, now);
  const valid = Number.isInteger(min) && min >= 1 && min <= 600;
  return <Page>
    <View style={[s.row, { justifyContent: 'space-between' }]}>
      <T v="title" style={{ flex: 1 }}>{C.greeting(new Date(now), st.name)}</T>
      <Link href="/settings" asChild><Pressable accessibilityRole="button" accessibilityLabel="Einstellungen" hitSlop={10}><Ionicons name="settings-outline" size={24} color={c.muted} /></Pressable></Link>
    </View>
    <T style={{ color: c.muted }}>{C.messageAt(state.messageIndex)}</T>
    <Card>
      <T v="head">Wie lange möchtest du lernen?</T>
      <View style={s.wrap}>{TIMES.map((t) => <Chip key={t} label={`${t} Min.`} on={!own && min === t} onPress={() => { setOwn(false); setMin(t); }} />)}<Chip label="Andere" on={own} onPress={() => setOwn(true)} /></View>
      {own && <Field accessibilityLabel="Eigene Dauer in Minuten" keyboardType="number-pad" defaultValue={String(min)} onChangeText={(v) => setMin(parseInt(v, 10) || 0)} maxLength={3} placeholder="Minuten (1 bis 600)" />}
      <Btn title="Lernzeit starten" disabled={!valid} onPress={() => start({ minutes: min, category: cat, strict, pomodoro: pomo })} />
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: more }} onPress={() => setMore(!more)} style={[s.row, { minHeight: 44, justifyContent: 'space-between' }]}>
        <T v="muted">{[cat ?? 'Ohne Fach', pomo && 'Pomodoro', strict && 'Streng'].filter(Boolean).join(' · ')}</T><Ionicons name={more ? 'chevron-up' : 'chevron-down'} size={18} color={c.muted} />
      </Pressable>
      {more && <>
        <View style={s.wrap}>{st.categories.map((k) => <Chip key={k} label={k} on={cat === k} onPress={() => setCat(cat === k ? null : k)} />)}</View>
        <View style={s.row}><View style={{ flex: 1 }}><T>Pomodoro</T><T v="muted">{st.pomodoro.focusMin} Min. lernen, {st.pomodoro.breakMin} Min. Pause</T></View><Switch accessibilityLabel="Pomodoro" value={pomo} onValueChange={setPomo} trackColor={{ true: c.accent }} /></View>
        <View style={s.row}><View style={{ flex: 1 }}><T>Strenger Fokus</T><T v="muted">Früher beenden erst nach {st.strictWaitSec} Sekunden. Im Notfall geht es sofort.</T></View><Switch accessibilityLabel="Strenger Fokus" value={strict} onValueChange={setStrict} trackColor={{ true: c.accent }} /></View>
      </>}
    </Card>
    <Card>
      <View style={[s.row, { justifyContent: 'space-between' }]}><T v="head">Heute {C.formatDuration(today)}</T><T v="muted">Ziel {C.formatDuration(st.dailyGoalMin)}</T></View>
      <Bar value={today / Math.max(1, st.dailyGoalMin)} />
      {days > 1 && <T v="muted">{days} Tage in Folge</T>}
    </Card>
  </Page>;
}

function Running() {
  const { state, now, stop } = useStore();
  const { c, s } = useUI();
  const [ask, setAsk] = useState(false);
  const [wait, setWait] = useState(0);
  const run = state.activeRun!;
  useEffect(() => { if (!ask || wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [ask, wait]);
  const ph = C.pomodoroPhase(run as any, now) as { phase: string; remainingMs: number } | null;
  const elapsed = Math.max(0, Math.floor((now - run.start) / 60000));
  return <Page>
    <View style={{ alignItems: 'center', gap: 16, paddingVertical: 36 }}>
      <T v="muted">{run.category ?? 'Lernzeit'}{run.strict ? ' · Streng' : ''}</T>
      <T accessibilityRole="timer" style={{ fontSize: 68, lineHeight: 80, fontWeight: '300', fontVariant: ['tabular-nums'] }}>{C.formatClock(C.runRemaining(run as any, now))}</T>
      {ph && <T>{ph.phase === 'focus' ? 'Lernen' : 'Pause'}, noch {C.formatClock(ph.remainingMs)}</T>}
      <View style={{ width: '100%' }}><Bar value={C.runProgress(run as any, now)} /></View>
      <T style={{ textAlign: 'center', color: c.muted, paddingHorizontal: 20 }}>{C.messageAt(state.messageIndex)}</T>
    </View>
    <Btn title="Nachrichten ohne Reels" kind="soft" onPress={() => router.push('/social')} />
    <Btn title="Beenden" kind="plain" onPress={() => { setWait(run.strict ? state.settings.strictWaitSec : 0); setAsk(true); }} />
    <Modal visible={ask} transparent animationType="fade" onRequestClose={() => setAsk(false)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'center', padding: 24 }}><View style={[s.card, { width: '100%', maxWidth: 420, alignSelf: 'center', padding: 20 }]}>
        <T v="head">Jetzt beenden?</T>
        <T>{elapsed >= 1 ? `Deine ${elapsed} Min. zählen trotzdem.` : 'Unter einer Minute wird nichts gespeichert.'}</T>
        <Btn title="Weiterlernen" onPress={() => setAsk(false)} />
        <Btn title={wait > 0 ? `Beenden in ${wait} Sek.` : 'Beenden'} kind="soft" disabled={wait > 0} onPress={() => { setAsk(false); stop(); }} />
        {run.strict && wait > 0 && <Btn title="Notfall: sofort beenden" kind="plain" onPress={() => { setAsk(false); stop(); }} />}
      </View></View>
    </Modal>
  </Page>;
}

function Done() {
  const { finished, closeFinished, state } = useStore();
  const f = finished!;
  const total = C.sumMinutes(state.sessions as any);
  const grown = C.gardenPlants(total).slice(C.gardenPlants(total - f.session.actualMin).length);
  return <Page><View style={{ alignItems: 'center', gap: 14, paddingVertical: 48 }}>
    <T v="title">{f.session.completed ? 'Geschafft!' : 'Gut gemacht!'}</T>
    <T style={{ textAlign: 'center' }}>{C.formatDuration(f.session.actualMin)} gelernt{f.session.category ? `: ${f.session.category}` : ''}</T>
    {grown.length > 0 && <><T style={{ fontSize: 40, lineHeight: 52, textAlign: 'center' }}>{grown.join(' ')}</T><T v="muted">Neu in deinem Garten</T></>}
    {f.fresh.map((id) => <T key={id} v="head">Erfolg: {C.ACHIEVEMENTS.find((a) => a.id === id)?.title}</T>)}
  </View><Btn title="Fertig" onPress={closeFinished} /></Page>;
}

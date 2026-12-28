import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import * as C from '../../lib/core.js';
import { Garten } from '../../lib/garten';
import { ARTEN } from '../../lib/gartenarten.js';
import { abgelehnt } from '../../lib/notify';
import { useSekunde, useStore } from '../../lib/store';
import { Rand } from '../../lib/rand';
import { F, GARTEN, gedimmt } from '../../lib/theme';
import { Bar, Bild, BLUME, Btn, Card, Chip, Field, Page, Schalter, T, useUI } from '../../lib/ui';

const TIMES = [15, 25, 45, 60, 90, 120];

export default function Learn() {
  const { state, finished, fassung } = useStore();
  return state.activeRun ? <Running /> : finished ? <Done /> : <Start key={fassung} />;
}

function Start() {
  const { state, now, start } = useStore();
  const { c, s } = useUI();
  const st = state.settings;
  const [min, setMin] = useState(st.lastDuration);
  const [own, setOwn] = useState(!TIMES.includes(st.lastDuration));
  const [wahl, setCat] = useState(st.lastCategory), cat = wahl && st.categories.includes(wahl) ? wahl : null; // gelöschte Fächer fallen weg
  const hoch = useWindowDimensions().height; // kleines iPhone: Startknopf ohne Scrollen erreichbar
  const [strict, setStrict] = useState(false);
  const [pomo, setPomo] = useState(false);
  const [more, setMore] = useState(false);
  const today = C.totals(state.sessions as any, now).today;
  const days = C.streak(state.sessions as any, now);
  const total = C.sumMinutes(state.sessions as any), next = C.gardenNext(total), blumen = C.gardenPlants(total).length, art = ARTEN[blumen], lernt = Math.floor(C.learnedMs({ start: 0, endAt: (min || 0) * 60000, pomodoro: pomo ? st.pomodoro : null } as any, Infinity) / 60000), neu = Math.min(ARTEN.length - blumen, Math.floor((total % C.GARDEN_STEP_MIN + lernt) / C.GARDEN_STEP_MIN));
  const [offen, setOffen] = useState(true);
  useFocusEffect(useCallback(() => { setOffen(true); return () => setOffen(false); }, []));
  const valid = Number.isInteger(min) && min >= 1 && min <= 600;
  return <Page>
    <T v="title">{C.greeting(new Date(now), st.name)}</T>
    <T style={{ color: c.muted, marginTop: -8 }}>{C.messageAt(state.messageIndex, state.settings.name)}</T>
    <Pressable accessibilityRole="button" accessibilityLabel={`${art ? `Noch ${next.minutesLeft} Min. bis: ${BLUME[art].name}` : 'Dein Garten ist komplett'}. ${blumen} ${blumen === 1 ? 'Blume' : 'Blumen'}, Garten öffnen`} onPress={() => router.push('/garten')} style={({ pressed }) => ({ borderRadius: 26, overflow: 'hidden', height: hoch < 660 ? 128 : hoch < 740 ? 150 : 196, backgroundColor: GARTEN, opacity: pressed ? 0.9 : 1 })}>
      <Garten mini aktiv={offen} />
      <View style={{ position: 'absolute', left: 8, right: 8, bottom: 8, backgroundColor: c.card, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Bild name={art ? BLUME[art].bild : 'rose'} size={46} />
        <View style={{ flex: 1, gap: 5 }}><T v="head" accessibilityRole="none" maxFontSizeMultiplier={1.3} style={{ fontSize: 16.5, lineHeight: 21 }}>{art ? `Noch ${next.minutesLeft} Min. bis: ${BLUME[art].name}` : 'Dein Garten ist komplett'}</T><Bar value={art ? next.progress : 1} farbe={c.blatt} /></View>
        <Ionicons name="chevron-forward" size={20} color={c.muted} />
      </View>
    </Pressable>
    <Card>
      <T v="head">Wie lange möchtest du lernen?</T>
      <View style={[s.wrap, { gap: 6 }]}>{TIMES.map((t) => <Chip key={t} label={`${t} Min.`} on={!own && min === t} onPress={() => { setOwn(false); setMin(t); }} />)}<Chip label="Andere" on={own} onPress={() => setOwn(true)} /></View>
      {own && <Field accessibilityLabel="Eigene Dauer in Minuten" keyboardType="number-pad" defaultValue={String(min)} onChangeText={(v) => setMin(parseInt(v, 10) || 0)} maxLength={3} placeholder="Minuten (1 bis 600)" />}
      {own && !valid && <T accessibilityLiveRegion="polite" style={{ color: c.rose }}>Bitte 1 bis 600 Minuten</T>}
      {valid && <View style={[s.row, { backgroundColor: c.wiese, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 }]}><Bild name={neu || !art ? BLUME[ARTEN[blumen] ?? 'r'].bild : 'keimling'} size={38} /><T style={{ flex: 1 }}>{!art ? 'Alle Blumen stehen schon. Deine Zeit zählt weiter.' : neu === 0 ? 'Der Keimling wächst ein Stück.' : neu === 1 ? 'Dafür wächst eine neue Blume.' : `Dafür wachsen ${neu} neue Blumen.`}</T></View>}
      <Btn title="Lernzeit starten" disabled={!valid} onPress={() => start({ minutes: min, category: cat, strict, pomodoro: pomo })} />
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: more }} aria-expanded={more} onPress={() => setMore(!more)} style={[s.row, { minHeight: 44, justifyContent: 'space-between' }]}>
        <T v="muted">{[cat ?? 'Ohne Fach', pomo && 'Pomodoro', strict && 'Streng'].filter(Boolean).join(' · ')}</T><Ionicons name={more ? 'chevron-up' : 'chevron-down'} size={18} color={c.muted} />
      </Pressable>
      {more && <>
        <View style={s.wrap}>{st.categories.map((k) => <Chip key={k} label={k} on={cat === k} onPress={() => setCat(cat === k ? null : k)} />)}</View>
        <View style={s.row}><View style={{ flex: 1 }}><T>Pomodoro</T><T v="muted">{st.pomodoro.focusMin} Min. lernen, {st.pomodoro.breakMin} Min. Pause</T></View><Schalter label="Pomodoro" wert={pomo} on={setPomo} /></View>
        <View style={s.row}><View style={{ flex: 1 }}><T>Strenger Fokus</T><T v="muted">Früher beenden erst nach {st.strictWaitSec} Sekunden. Im Notfall geht es sofort.</T></View><Schalter label="Strenger Fokus" wert={strict} on={setStrict} /></View>
      </>}
    </Card>
    <Card>
      <View style={[s.row, { justifyContent: 'space-between' }]}><T v="head">Heute {C.formatDuration(today)}</T><T v="muted">Ziel {C.formatDuration(st.dailyGoalMin)}</T></View>
      <Bar value={today / Math.max(1, st.dailyGoalMin)} />
      {days > 1 && <T v="muted">{days} Tage in Folge</T>}
    </Card>
    <Btn title="Einstellungen" kind="plain" onPress={() => router.push('/settings')} />
  </Page>;
}

function Running() {
  const { state, stop, now: takt } = useStore(), now = useSekunde();
  const [stumm, setStumm] = useState(false);
  useEffect(() => { let da = true; abgelehnt().then((a) => { if (da) setStumm(a); }); return () => { da = false; }; }, [takt]);
  const { c, s } = useUI();
  const [ask, setAsk] = useState(false);
  const [wait, setWait] = useState(0);
  const run = state.activeRun!, hoch = useWindowDimensions().height, flach = hoch < 740, k = hoch < 600 ? 0.36 : hoch < 660 ? 0.55 : flach ? 0.7 : 1; // kleines iPhone: „Beenden“ ohne Scrollen erreichbar
  useEffect(() => { if (!ask || wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [ask, wait]);
  const ph = C.pomodoroPhase(run as any, now) as { phase: string; remainingMs: number } | null;
  const total = C.sumMinutes(state.sessions as any), gelernt = total + C.learnedMs(run as any, now) / 60000, blumen = Math.min(ARTEN.length, Math.floor(gelernt / C.GARDEN_STEP_MIN)), komplett = blumen >= ARTEN.length, q = komplett ? 1 : (gelernt % C.GARDEN_STEP_MIN) / C.GARDEN_STEP_MIN, art = BLUME[ARTEN[blumen] ?? 'r'], schon = blumen - C.gardenPlants(total).length;
  const elapsed = C.finishRun(run as any, now).actualMin;
  return <Page>
    <View style={{ alignItems: 'center', gap: flach ? 8 : 14, paddingVertical: flach ? 0 : 8 }}>
      <T v="muted" style={{ textAlign: 'center' }}>{run.category ?? 'Lernzeit'}{run.strict ? ' · Streng' : ''}</T>
      <View><View accessible accessibilityRole="image" accessibilityLabel={komplett ? 'Dein Garten ist komplett' : `Hier wächst: ${art.name}`} style={{ width: 270 * k, height: 270 * k, borderRadius: 135 * k, backgroundColor: c.wiese, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
        <View style={{ position: 'absolute', bottom: -350 * k, width: 420 * k, height: 420 * k, borderRadius: 210 * k, backgroundColor: '#7A5038' }} />
        <Bild name={q < 0.2 ? 'keimling' : art.bild} size={(q < 0.2 ? 54 + q * 220 : 84 + q * 116) * k} style={{ marginBottom: 40 * k }} />
      </View><Bild name="schlaf" size={104 * k} style={{ position: 'absolute', right: -34 * k, bottom: -26 * k }} /></View>
      <T v="muted" style={{ marginTop: 8, textAlign: 'center' }}>{komplett ? 'Dein Garten ist komplett' : (schon > 0 ? `${schon} ${schon === 1 ? 'Blume' : 'Blumen'} schon gewachsen, jetzt: ` : 'Hier wächst: ') + art.name}</T>
      <T accessibilityRole="timer" maxFontSizeMultiplier={1.4} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 66, lineHeight: 76, fontFamily: F.m, fontVariant: ['tabular-nums'] }}>{C.formatClock(C.runRemaining(run as any, now))}</T>
      {ph && <T style={{ textAlign: 'center' }}>{ph.phase === 'focus' ? 'Lernen' : 'Pause'}, noch {C.formatClock(ph.remainingMs)}</T>}
      <View style={{ width: '100%' }}><Bar value={C.runProgress(run as any, now)} /></View>
      <T style={{ textAlign: 'center', color: c.muted, paddingHorizontal: 20 }}>{C.messageAt(state.messageIndex, state.settings.name)}</T>
    </View>
    <Btn title="Nachrichten ohne Reels" kind="soft" onPress={() => router.push('/social')} />
    <Btn title="Beenden" kind="plain" onPress={() => { setWait(run.strict ? state.settings.strictWaitSec : 0); setAsk(true); }} />
    {stumm && <T v="muted" style={{ textAlign: 'center' }}>Mitteilungen sind aus. Am Ende erscheint keine, deine Zeit zählt trotzdem. Erlauben kannst du sie in den iPhone-Einstellungen.</T>}
    <Modal aria-label="Jetzt beenden?" visible={ask} transparent animationType="fade" onRequestClose={() => setAsk(false)}>
      {ask && <Rand vorn farbe={gedimmt(c.bg)} />}
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'center', padding: 24 }}><View style={[s.card, { width: '100%', maxWidth: 420, alignSelf: 'center', padding: 20 }]}>
        <T v="head">Jetzt beenden?</T>
        <T>{elapsed === 1 ? 'Deine Minute zählt trotzdem.' : elapsed > 1 ? `Deine ${elapsed} Min. zählen trotzdem.` : 'Unter einer Minute wird nichts gespeichert.'}</T>
        <Btn title="Weiterlernen" onPress={() => setAsk(false)} />
        <Btn title={wait > 0 ? `Beenden in ${wait} Sek.` : 'Beenden'} kind="soft" disabled={wait > 0} onPress={() => { setAsk(false); stop(); }} />
        {run.strict && wait > 0 && <Btn title="Notfall: sofort beenden" kind="plain" onPress={() => { setAsk(false); stop(); }} />}
      </View></View>
    </Modal>
  </Page>;
}

function Done() {
  const { finished, closeFinished, state } = useStore();
  const { c } = useUI(), schmal = useWindowDimensions().width < 350;
  const f = finished!;
  const total = C.sumMinutes(state.sessions as any);
  const vorher = C.gardenPlants(total - f.session.actualMin).length, grown = [...ARTEN.slice(vorher, C.gardenPlants(total).length)], einzug = C.MEILENSTEINE.filter((m) => m.min > total - f.session.actualMin && m.min <= total);
  return <Page><View style={{ alignItems: 'center', gap: 14, paddingVertical: 32 }}>
    <T v="title">{f.session.completed ? 'Geschafft!' : 'Gut gemacht!'}</T>
    <T style={{ textAlign: 'center' }}>{C.formatDuration(f.session.actualMin)} gelernt{f.session.category ? `: ${f.session.category}` : ''}</T>
    {grown.length > 0 && <><View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>{grown.slice(0, 6).map((a, i) => <Bild key={i} name={BLUME[a].bild} size={grown.length > 2 ? 96 : grown.length === 2 && schmal ? 128 : 150} />)}</View><T v="head" style={{ textAlign: 'center' }}>Neu in deinem Garten: {grown.length === 1 ? BLUME[grown[0]].name : `${grown.length} Blumen`}</T></>}
    {einzug.map((m) => <T key={m.min} v="head" style={{ color: c.blatt, textAlign: 'center' }}>{m.text}</T>)}
    {f.fresh.map((id) => <T key={id} v="head" style={{ textAlign: 'center' }}>Erfolg: {C.ACHIEVEMENTS.find((a) => a.id === id)?.title}</T>)}
  </View><Btn title="Im Garten ansehen" onPress={() => { closeFinished(); router.push('/garten'); }} /><Btn title="Fertig" kind="soft" onPress={closeFinished} /></Page>;
}

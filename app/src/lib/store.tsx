import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import * as C from './core.js';
import { cancelEnd, scheduleEnd } from './notify';

export type Service = 'instagram' | 'youtube' | 'tiktok';
export type Session = { id: string; start: number; plannedMin: number; actualMin: number; completed: boolean; category: string | null; strict: boolean; pomodoro: boolean; endedAt: number };
export type Run = { id: string; start: number; endAt: number; plannedMin: number; category: string | null; strict: boolean; pomodoro: { focusMin: number; breakMin: number } | null };
export type Item = { id: string; text: string; day?: string | null; done?: boolean; ts?: number };
export type State = {
  settings: { name: string; dailyGoalMin: number; categories: string[]; pomodoro: { focusMin: number; breakMin: number }; lastDuration: number; lastCategory: string | null; strictWaitSec: number; allowLearningVideos: boolean; blockWhen: 'always' | 'focus'; allowedVideos: string[] };
  sessions: Session[]; activeRun: Run | null; tasks: Item[]; exams: Item[]; deadlines: Item[]; notes: string; breaksTaken: number; unlocked: string[]; messageIndex: number; blockedCount: number; garten: { funde: string[]; federn: string[] };
};
export type Finished = { session: Session; fresh: string[] } | null;

const KEY = 'luisa-focus-v1';
export function load(raw: unknown): State {
  return C.mergeState(raw) as unknown as State;
}

type Ctx = {
  /** Zählt hoch, wenn alle Daten ersetzt wurden. Als key benutzt, laden Eingabefelder ihren Inhalt neu. */
  fassung: number; state: State; finished: Finished;
  /** Uhrzeit, auf etwa eine halbe Minute genau. Für Sekunden gibt es useSekunde(). */
  now: number;
  /** Speichern oder Lesen auf diesem Gerät klappt gerade nicht. */
  speicherFehler: boolean;
  update: (fn: (s: State) => State) => void; setSettings: (p: Partial<State['settings']>) => void;
  start: (o: { minutes: number; category: string | null; strict: boolean; pomodoro: boolean }) => void;
  stop: () => void; closeFinished: () => void; replaceAll: (raw: unknown) => void;
};
const StoreContext = createContext<Ctx | null>(null), SekundeContext = createContext(0);
/** Jede Sekunde neu, solange eine Lernzeit läuft. Eigener Kontext, damit nicht die ganze App im Sekundentakt neu gezeichnet wird. */
export const useSekunde = () => useContext(SekundeContext);
export const useStore = () => { const c = useContext(StoreContext); if (!c) throw new Error('Store fehlt'); return c; };
export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const [sekunde, setSekunde] = useState(() => Date.now()), [now, setNow] = useState(sekunde);
  const [speicherFehler, setSpeicherFehler] = useState(false);
  const [finished, setFinished] = useState<Finished>(null);
  const [fassung, setFassung] = useState(0);
  const ref = useRef<State | null>(null), nurLesen = useRef(false), zuletzt = useRef<string | null>(null);

  const update = useCallback((fn: (s: State) => State) => {
    if (!ref.current) return;
    ref.current = fn(ref.current);
    setState(ref.current);
    if (!nurLesen.current) AsyncStorage.setItem(KEY, (zuletzt.current = JSON.stringify(ref.current))).then(() => setSpeicherFehler(false), () => setSpeicherFehler(true));
  }, []);

  const finish = useCallback((at: number) => {
    const s = ref.current, run = s?.activeRun;
    if (!s || !run) return;
    const session = C.finishRun(run as any, at) as Session;
    const cycle = run.pomodoro ? (run.pomodoro.focusMin + run.pomodoro.breakMin) * 60000 : 0;
    const breaks = cycle ? Math.floor((Math.min(at, run.endAt) - run.start) / cycle) : 0;
    const next: State = { ...s, activeRun: null, breaksTaken: s.breaksTaken + breaks, sessions: session.actualMin >= 1 && !s.sessions.some((x) => x.id === session.id) ? [...s.sessions, session] : s.sessions };
    next.unlocked = [...new Set([...s.unlocked, ...C.unlockedAchievements(next as any, at)])];
    update(() => next);
    setFinished(session.actualMin >= 1 ? { session, fresh: next.unlocked.filter((u) => !s.unlocked.includes(u)) } : null);
    if (!session.completed) cancelEnd();
  }, [update]);

  const tick = useCallback(() => {
    const t = Date.now();
    setSekunde(t); setNow((n) => (Math.abs(t - n) >= 25000 ? t : n));
    const run = ref.current?.activeRun;
    if (run && t >= run.endAt) finish(t);
  }, [finish]);

  useEffect(() => {
    const lies = async () => {
      let text: string | null = null, raw: unknown = null;
      // Lässt sich der Speicher nicht lesen, wird nichts geschrieben: sonst wären die alten Daten weg.
      for (let n = 0; ; n++) try { text = await AsyncStorage.getItem(KEY); break; } catch { if (n >= 2) { nurLesen.current = true; setSpeicherFehler(true); break; } await new Promise((r) => setTimeout(r, 200)); }
      try { raw = text ? JSON.parse(text) : null; } catch { raw = undefined; }
      const s = load(raw);
      if (text && C.hasLoss(raw, s)) await AsyncStorage.setItem(KEY + '-defekt', text).catch(() => {});
      zuletzt.current = text; ref.current = s; setState(s); tick();
    };
    lies();
    // Web: Schlafende Fenster verpassen die Meldung eines anderen Fensters. Beim Aufwachen deshalb nachsehen.
    const nachsehen = async () => { if (Platform.OS !== 'web' || !ref.current || nurLesen.current) return; const text = await AsyncStorage.getItem(KEY).catch(() => null); if (text && text !== zuletzt.current) uebernimm(text); };
    const uebernimm = (text: string) => { try { ref.current = load(JSON.parse(text)); zuletzt.current = text; setState(ref.current); } catch {} };
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') nachsehen().then(tick); });
    // Web: Ein zweites offenes Fenster hat gespeichert. Dessen Stand übernehmen, statt ihn später zu überschreiben.
    const fremd = (e: StorageEvent) => { if (e.key === KEY && e.newValue) uebernimm(e.newValue); };
    if (Platform.OS === 'web') window.addEventListener('storage', fremd);
    return () => { sub.remove(); if (Platform.OS === 'web') window.removeEventListener('storage', fremd); };
  }, [tick]);

  const running = !!state?.activeRun;
  useEffect(() => { const i = setInterval(tick, running ? 1000 : 30000); return () => clearInterval(i); }, [running, tick]);

  const value = useMemo<Ctx | null>(() => state && ({
    fassung, state, now, finished, speicherFehler, update,
    setSettings: (p) => update((s) => ({ ...s, settings: { ...s.settings, ...p } })),
    start: ({ minutes, category, strict, pomodoro }) => {
      if (ref.current?.activeRun) return; // Doppeltipp
      const t = Date.now();
      const run = C.createRun({ now: t, plannedMin: minutes, category: category as any, strict, pomodoro: pomodoro ? { ...state.settings.pomodoro } as any : null }) as unknown as Run;
      setSekunde(t); setNow(t); setFinished(null);
      update((s) => ({ ...s, activeRun: run, messageIndex: s.messageIndex + 1, settings: { ...s.settings, lastDuration: minutes, lastCategory: category } }));
      scheduleEnd(run, state.settings.name);
    },
    stop: () => finish(Date.now()),
    closeFinished: () => setFinished(null),
    replaceAll: (raw) => { cancelEnd(); setFinished(null); update(() => load(raw)); setFassung((n) => n + 1); },
  }), [fassung, state, now, finished, speicherFehler, update, finish]);

  return value ? <StoreContext.Provider value={value}><SekundeContext.Provider value={sekunde}>{children}</SekundeContext.Provider></StoreContext.Provider> : null;
}

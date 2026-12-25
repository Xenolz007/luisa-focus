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
  const s = C.mergeState(raw) as any;
  return { ...s, blockedCount: s.blockedCount ?? 0, garten: { funde: s.garten?.funde ?? [], federn: s.garten?.federn ?? [] }, settings: { ...s.settings, blockWhen: s.settings.blockWhen ?? 'always', allowedVideos: s.settings.allowedVideos ?? [] } };
}

type Ctx = {
  state: State; now: number; finished: Finished;
  update: (fn: (s: State) => State) => void; setSettings: (p: Partial<State['settings']>) => void;
  start: (o: { minutes: number; category: string | null; strict: boolean; pomodoro: boolean }) => void;
  stop: () => void; closeFinished: () => void; replaceAll: (raw: unknown) => void;
};
const StoreContext = createContext<Ctx | null>(null);
export const useStore = () => { const c = useContext(StoreContext); if (!c) throw new Error('Store fehlt'); return c; };
export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [finished, setFinished] = useState<Finished>(null);
  const ref = useRef<State | null>(null);

  const update = useCallback((fn: (s: State) => State) => {
    if (!ref.current) return;
    ref.current = fn(ref.current);
    setState(ref.current);
    AsyncStorage.setItem(KEY, JSON.stringify(ref.current)).catch(() => {});
  }, []);

  const finish = useCallback((at: number) => {
    const s = ref.current, run = s?.activeRun;
    if (!s || !run) return;
    const session = C.finishRun(run as any, at) as Session;
    const cycle = run.pomodoro ? (run.pomodoro.focusMin + run.pomodoro.breakMin) * 60000 : 0;
    const breaks = cycle ? Math.floor((Math.min(at, run.endAt) - run.start) / cycle) : 0;
    const next: State = { ...s, activeRun: null, breaksTaken: s.breaksTaken + breaks, sessions: session.actualMin >= 1 ? [...s.sessions, session] : s.sessions };
    next.unlocked = [...new Set([...s.unlocked, ...C.unlockedAchievements(next as any, at)])];
    update(() => next);
    setFinished(session.actualMin >= 1 ? { session, fresh: next.unlocked.filter((u) => !s.unlocked.includes(u)) } : null);
    if (!session.completed) cancelEnd();
  }, [update]);

  const tick = useCallback(() => {
    const t = Date.now();
    setNow(t);
    const run = ref.current?.activeRun;
    if (run && t >= run.endAt) finish(t);
  }, [finish]);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => (v ? JSON.parse(v) : null)).catch(() => null).then((raw) => { ref.current = load(raw); setState(ref.current); tick(); });
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') tick(); });
    return () => sub.remove();
  }, [tick]);

  const running = !!state?.activeRun;
  useEffect(() => { const i = setInterval(tick, running ? 1000 : 30000); return () => clearInterval(i); }, [running, tick]);

  const value = useMemo<Ctx | null>(() => state && ({
    state, now, finished, update,
    setSettings: (p) => update((s) => ({ ...s, settings: { ...s.settings, ...p } })),
    start: ({ minutes, category, strict, pomodoro }) => {
      const t = Date.now();
      const run = C.createRun({ now: t, plannedMin: minutes, category: category as any, strict, pomodoro: pomodoro ? { ...state.settings.pomodoro } as any : null }) as unknown as Run;
      setNow(t); setFinished(null);
      update((s) => ({ ...s, activeRun: run, messageIndex: s.messageIndex + 1, settings: { ...s.settings, lastDuration: minutes, lastCategory: category } }));
      scheduleEnd(run, state.settings.name);
    },
    stop: () => finish(Date.now()),
    closeFinished: () => setFinished(null),
    replaceAll: (raw) => { cancelEnd(); setFinished(null); update(() => load(raw)); },
  }), [state, now, finished, update, finish]);

  return value ? <StoreContext.Provider value={value}>{children}</StoreContext.Provider> : null;
}

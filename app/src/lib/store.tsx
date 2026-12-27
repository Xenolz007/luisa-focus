import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import * as C from './core.js';
import { cancelEnd, refreshEnd, scheduleEnd } from './notify';

export type Service = 'instagram' | 'youtube' | 'tiktok';
export type Session = { id: string; start: number; plannedMin: number; actualMin: number; completed: boolean; category: string | null; strict: boolean; pomodoro: boolean; endedAt: number };
export type Run = { id: string; start: number; endAt: number; plannedMin: number; category: string | null; strict: boolean; pomodoro: { focusMin: number; breakMin: number } | null; verschoben?: number };
export type Item = { id: string; text: string; day?: string | null; done?: boolean; ts?: number };
export type State = {
  settings: { name: string; dailyGoalMin: number; categories: string[]; pomodoro: { focusMin: number; breakMin: number }; lastDuration: number; lastCategory: string | null; strictWaitSec: number; allowLearningVideos: boolean; blockWhen: 'always' | 'focus'; allowedVideos: string[] };
  sessions: Session[]; activeRun: Run | null; tasks: Item[]; exams: Item[]; deadlines: Item[]; notes: string; breaksTaken: number; unlocked: string[]; messageIndex: number; blockedCount: number; garten: { funde: string[]; federn: string[] };
};
export type Finished = { session: Session; fresh: string[] } | null;

const KEY = 'luisa-focus-v1';
/** Beschädigtes Original beiseitelegen. Eine frühere Kopie bleibt erhalten. */
async function kopiere(text: string) { const da = await AsyncStorage.getItem(KEY + '-defekt'); if (da !== text) await AsyncStorage.setItem(KEY + '-defekt' + (da ? '-2' : ''), text); }
export function load(raw: unknown): State {
  return C.mergeState(raw) as unknown as State;
}

type Ctx = {
  /** Zählt hoch, wenn alle Daten ersetzt wurden. Als key benutzt, laden Eingabefelder ihren Inhalt neu. */
  fassung: number; state: State; finished: Finished;
  /** Uhrzeit, auf etwa eine halbe Minute genau. Für Sekunden gibt es useSekunde(). */
  now: number;
  /** Speichern klappt gerade nicht (wird weiter versucht), oder die Daten ließen sich beim Start nicht lesen oder sichern (dann wird nichts geschrieben). */
  speicherFehler: false | 'schreiben' | 'lesen';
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
  const [speicherFehler, setSpeicherFehler] = useState<false | 'schreiben' | 'lesen'>(false);
  const [finished, setFinished] = useState<Finished>(null);
  const [fassung, setFassung] = useState(0);
  const ref = useRef<State | null>(null), nurLesen = useRef(false), zuletzt = useRef<string | null>(null), gesehen = useRef(0), offen = useRef(false), ungesichert = useRef<string | null>(null); // offen: Das letzte Speichern ist gescheitert. ungesichert: beschädigtes Original, dessen Kopie noch fehlt
  const geschrieben = useRef<Promise<unknown>>(Promise.resolve()); // letztes Speichern, auch wenn es scheitert

  const uebernimm = useCallback((text: string) => { try { const alt = ref.current?.activeRun?.verschoben; ref.current = load(JSON.parse(text)); if (ref.current.activeRun?.verschoben !== alt) gesehen.current = Date.now(); /* das andere Fenster hat die Uhr schon ausgeglichen */ zuletzt.current = text; setState(ref.current); } catch {} }, []);
  // Web: Hat ein anderes Fenster gespeichert und dieses die Meldung verpasst (etwa im Schlaf), gilt dessen Stand.
  const abgleich = useCallback(() => { if (Platform.OS !== 'web' || !ref.current || nurLesen.current) return; let text: string | null = null; try { text = window.localStorage.getItem(KEY); } catch {} if (text && text !== zuletzt.current) uebernimm(text); }, [uebernimm]);

  const update = useCallback((fn: (s: State) => State) => {
    if (!ref.current) return;
    abgleich();
    ref.current = fn(ref.current);
    setState(ref.current);
    if (nurLesen.current) return;
    // Erst nach dem Speichern merken: Was nicht gespeichert wurde, darf der Abgleich nicht für veraltet halten.
    const j = JSON.stringify(ref.current), gut = () => { zuletzt.current = j; offen.current = false; setSpeicherFehler(false); }, schlecht = () => { offen.current = true; setSpeicherFehler('schreiben'); };
    if (Platform.OS === 'web') { try { window.localStorage.setItem(KEY, j); gut(); } catch { schlecht(); } } else geschrieben.current = AsyncStorage.setItem(KEY, j).then(gut, schlecht);
  }, [abgleich]);

  const finish = useCallback((at: number) => {
    abgleich();
    const s = ref.current, run = s?.activeRun;
    if (!s || !run) return;
    const session = C.finishRun(run as any, at) as Session;
    if (!session.completed) cancelEnd(); // vor dem Speichern: Stürzt die App dazwischen ab, läuft die Lernzeit weiter und plant beim Start neu
    const cycle = run.pomodoro ? (run.pomodoro.focusMin + run.pomodoro.breakMin) * 60000 : 0;
    const breaks = cycle ? Math.floor((Math.min(at, run.endAt) - run.start) / cycle) : 0;
    const next: State = { ...s, activeRun: null, breaksTaken: s.breaksTaken + breaks, sessions: session.actualMin >= 1 && !s.sessions.some((x) => x.id === session.id) ? [...s.sessions, session] : s.sessions };
    next.unlocked = [...new Set([...s.unlocked, ...C.unlockedAchievements(next as any, at)])];
    update(() => next);
    setFinished(session.actualMin >= 1 ? { session, fresh: next.unlocked.filter((u) => !s.unlocked.includes(u)) } : null);
    // Die Mitteilung am Ende darf noch erscheinen. Danach aufräumen: Wurde die Uhr vorgestellt, käme sonst später noch eine.
    if (session.completed) setTimeout(() => { if (!ref.current?.activeRun) cancelEnd(); }, 5000);
  }, [update, abgleich]);

  const tick = useCallback(() => {
    const t = Date.now();
    abgleich();
    if (ungesichert.current) kopiere(ungesichert.current).then(() => { if (!ungesichert.current) return; ungesichert.current = null; nurLesen.current = false; update((s) => s); }, () => {}); // wieder Platz: erst die Kopie, dann darf gespeichert werden
    if (offen.current) update((s) => s); // Nicht Gespeichertes nachholen, auch wenn niemand mehr etwas ändert
    // Uhr zurückgestellt: Die laufende Lernzeit wandert mit, sonst ginge Gelerntes verloren.
    // Geschah das bei geschlossener App, ist der letzte Zeitpunkt unbekannt: Dann beginnt die Lernzeit jetzt, statt Stunden zu lange zu laufen.
    const r = ref.current?.activeRun, um = !gesehen.current && r && t < r.start ? t - r.start : t - gesehen.current; gesehen.current = t;
    if (r && um < -60000) { const neu = { ...r, start: r.start + um, endAt: r.endAt + um, verschoben: t }; update((s) => ({ ...s, activeRun: neu })); refreshEnd(neu, ref.current!.settings.name); }
    else if (r && um > 60000 && t < r.endAt) refreshEnd(r, ref.current!.settings.name); // Neustart, lange Pause oder Uhr vorgestellt
    setSekunde(t); setNow((n) => (Math.abs(t - n) >= 25000 ? t : n));
    const run = ref.current?.activeRun;
    if (run && t >= run.endAt) finish(t);
  }, [finish, abgleich, update]);

  useEffect(() => {
    const lies = async () => {
      let text: string | null = null, raw: unknown = null;
      // Lässt sich der Speicher nicht lesen, wird nichts geschrieben: sonst wären die alten Daten weg.
      for (let n = 0; ; n++) try { text = await AsyncStorage.getItem(KEY); break; } catch { if (n >= 2) { nurLesen.current = true; setSpeicherFehler('lesen'); break; } await new Promise((r) => setTimeout(r, 200)); }
      try { raw = text ? JSON.parse(text) : null; } catch { raw = undefined; }
      const s = load(raw);
      if (text && C.hasLoss(raw, s)) try { await kopiere(text); } catch { ungesichert.current = text; nurLesen.current = true; setSpeicherFehler('lesen'); } // ohne Kopie wird das Original nicht angerührt
      zuletzt.current = text; ref.current = s; setState(s); tick();
      if (!s.activeRun && !(nurLesen.current && !ungesichert.current)) cancelEnd(); // Reste einer Lernzeit, die es nicht mehr gibt
    };
    lies();
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') return; tick(); const r = ref.current?.activeRun; if (r) refreshEnd(r, ref.current!.settings.name); }); // vielleicht sind Mitteilungen inzwischen erlaubt
    // Web: Ein zweites offenes Fenster hat gespeichert. Dessen Stand übernehmen, statt ihn später zu überschreiben.
    const fremd = (e: StorageEvent) => { if (e.key === KEY && e.newValue) uebernimm(e.newValue); };
    if (Platform.OS === 'web') window.addEventListener('storage', fremd);
    return () => { sub.remove(); if (Platform.OS === 'web') window.removeEventListener('storage', fremd); };
  }, [tick, uebernimm]);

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
      scheduleEnd(run, state.settings.name, geschrieben.current);
    },
    stop: () => finish(Date.now()),
    closeFinished: () => setFinished(null),
    replaceAll: (raw) => { ungesichert.current = null; nurLesen.current = false; /* Ersetzen ist ausdrücklich bestätigt */ if (raw === null) for (const k of ['-defekt', '-defekt-2']) AsyncStorage.removeItem(KEY + k).catch(() => {}); /* „Alles löschen“ meint auch Kopien */ cancelEnd(); setFinished(null); update(() => load(raw)); setFassung((n) => n + 1); },
  }), [fassung, state, now, finished, speicherFehler, update, finish]);

  return value ? <StoreContext.Provider value={value}><SekundeContext.Provider value={sekunde}>{children}</SekundeContext.Provider></StoreContext.Provider> : null;
}

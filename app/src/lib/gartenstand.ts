import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as C from './core.js';
import { useStore, type State } from './store';

/** aktiv: nur dann läuft die Animation. Ist ein anderer Tab offen, steht der Garten still und behält Bilder und Ausschnitt. */
export type GartenProps = { mini?: boolean; aktiv?: boolean };
// Wie dunkel der Garten gerade ist: 0 Tag, 1 Nacht. Er meldet es selbst, auch wenn man den Lichtschalter benutzt.
let nacht = 0; const hoerer = new Set<() => void>(), abo = (f: () => void) => { hoerer.add(f); return () => { hoerer.delete(f); }; };
export const useNacht = () => useSyncExternalStore(abo, () => nacht, () => 0);
/** Alles, was die Garten-Seite wissen muss. Lernminuten, Tage, ob gerade gelernt wird, und der Vorname für Garfields Sprüche, keine Fächer oder Notizen. Die Seite schickt nichts ins Netz. */
export function useGarten(nativ: boolean) {
  const { state, update } = useStore();
  const { top: oben, left: links, right: rechts } = useSafeAreaInsets();
  const heute = new Date().toDateString(); // der Garten bleibt über Mitternacht bestehen, die Tage in Folge müssen dann neu zählen
  const stand = useMemo(() => JSON.stringify({ stand: { minuten: C.sumMinutes(state.sessions as any), daten: C.gardenDates(state.sessions as any), serie: C.streak(state.sessions as any, Date.now()), funde: state.garten.funde, federn: state.garten.federn, nativ, oben, links, rechts, name: state.settings.name, laeuft: !!state.activeRun } }), [state.sessions, state.garten, state.settings.name, !!state.activeRun, nativ, oben, links, rechts, heute]);
  const nachricht = useCallback((roh: unknown): string | null => {
    let m: any; try { m = JSON.parse(String(roh)); } catch { return null; }
    if (m?.quelle !== 'garten') return null;
    const dazu = (k: 'funde' | 'federn', v: unknown) => { if (typeof v === 'string' && v.length < 20) update((s: State) => { if (s.garten[k].includes(v)) return s; const n = { ...s, garten: { ...s.garten, [k]: [...s.garten[k], v] } }; return { ...n, unlocked: [...new Set([...n.unlocked, ...C.unlockedAchievements(n as any, Date.now())])] }; }); };
    if (m.typ === 'fund') dazu('funde', m.id);
    if (m.typ === 'feder') dazu('federn', m.tag);
    if (m.typ === 'licht' && m.nacht >= 0 && m.nacht <= 1 && m.nacht !== nacht) { nacht = m.nacht; hoerer.forEach((f) => f()); }
    return typeof m.typ === 'string' ? m.typ : null; // 'da': bereit für den Stand, 'haengt': Bilder kommen nicht
  }, [update]);
  return { stand, nachricht };
}

import * as Notifications from 'expo-notifications';
import type { Run } from './store';

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) });

// Aufträge laufen nacheinander. Start und Ende machen ältere Aufträge ungültig: Wer beendet, während iOS noch nach der Erlaubnis fragt, bekommt später keine falsche Mitteilung.
let kette: Promise<unknown> = Promise.resolve(), stand = 0;
const danach = (f: () => Promise<unknown>) => { kette = kette.then(f).catch(() => {}); };
const MEHR = 50; // iOS merkt sich höchstens 64 geplante Mitteilungen

/** Plant alle Mitteilungen einer Lernzeit. Die Kennungen sind fest: Erneutes Planen ersetzt, statt zu verdoppeln. */
async function plane(run: Run, name: string, gilt: () => boolean) {
  const jetzt = Date.now(), soll: [string, number, string, string][] = [[`${run.id}-ende`, run.endAt, `Geschafft, ${name}`, 'Deine Lernzeit ist vorbei.']]; // das Wichtigste zuerst
  if (run.pomodoro) {
    const f = run.pomodoro.focusMin * 60000, b = run.pomodoro.breakMin * 60000, min = run.pomodoro.breakMin;
    for (let i = Math.max(0, Math.floor((jetzt - run.start) / (f + b))); soll.length <= MEHR; i++) {
      const t = run.start + i * (f + b); if (t + f >= run.endAt) break;
      soll.push([`${run.id}-pause${i}`, t + f, 'Pause', `${min} ${min === 1 ? 'Minute' : 'Minuten'} durchatmen.`]);
      if (t + f + b < run.endAt) soll.push([`${run.id}-weiter${i}`, t + f + b, 'Weiter geht’s', 'Die nächste Runde beginnt.']);
    }
  }
  // Fremdes und Überholtes weg, etwa Reste einer alten Lernzeit. Was in diesem Augenblick fällig ist, darf noch erscheinen.
  const behalten = new Set(soll.filter(([, t]) => t > jetzt - 3000).map(([id]) => id));
  for (const n of await Notifications.getAllScheduledNotificationsAsync()) if (!behalten.has(n.identifier)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  for (const [identifier, date, title, body] of soll) {
    if (!gilt()) return;
    if (date > Date.now() + 1000) await Notifications.scheduleNotificationAsync({ identifier, content: { title, body, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date } }).catch(() => {}); // die Frage nach der Erlaubnis kann lange offen sein
  }
}

// Lokale Mitteilungen: iOS zeigt sie auch bei gesperrtem Bildschirm oder geschlossener App.
/** Neue Lernzeit. gespeichert: Erst planen, wenn sie gespeichert ist, sonst käme nach einem Absturz eine Mitteilung ohne Lernzeit. */
export function scheduleEnd(run: Run, name: string, gespeichert?: Promise<unknown>) {
  const nr = ++stand, gilt = () => nr === stand;
  danach(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
    await Promise.race([gespeichert, new Promise((r) => setTimeout(r, 3000))]);
    if (!gilt()) return;
    let p = await Notifications.getPermissionsAsync();
    if (!p.granted && p.canAskAgain) p = await Notifications.requestPermissionsAsync();
    if (p.granted && gilt()) await plane(run, name, gilt);
  });
}
/** Laufende Lernzeit nach Neustart, Rückkehr oder verstellter Uhr: Mitteilungen berichtigen, ohne nach der Erlaubnis zu fragen. */
export function refreshEnd(run: Run, name: string) {
  const nr = stand, gilt = () => nr === stand;
  danach(async () => { if (gilt() && (await Notifications.getPermissionsAsync()).granted && gilt()) await plane(run, name, gilt); });
}
/** Nichts mehr melden. Sofort, falls die App gleich beendet wird, und noch einmal, wenn ein laufender Auftrag durch ist. */
export function cancelEnd() {
  stand++;
  const weg = () => Notifications.cancelAllScheduledNotificationsAsync();
  weg().catch(() => {}); danach(weg);
}
/** Hat Isi Mitteilungen abgelehnt? Dann kommt am Ende keine, und iOS fragt nicht noch einmal. */
export const abgelehnt = () => Notifications.getPermissionsAsync().then((p) => !p.granted && !p.canAskAgain, () => false);

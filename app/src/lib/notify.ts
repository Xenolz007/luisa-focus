import * as Notifications from 'expo-notifications';
import type { Run } from './store';

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) });

// Aufträge laufen nacheinander. Wer beendet, während iOS noch nach der Erlaubnis fragt, bekommt später keine falsche Mitteilung.
let kette: Promise<unknown> = Promise.resolve();
const danach = (f: () => Promise<unknown>) => { kette = kette.then(f).catch(() => {}); };

// Lokale Mitteilungen: iOS zeigt sie auch bei gesperrtem Bildschirm oder geschlossener App.
export function scheduleEnd(run: Run, name: string) {
  danach(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    let p = await Notifications.getPermissionsAsync();
    if (!p.granted && p.canAskAgain) p = await Notifications.requestPermissionsAsync();
    if (!p.granted) return;
    const at = (date: number, title: string, body: string) => Notifications.scheduleNotificationAsync({ content: { title, body, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date } }).catch(() => {});
    const kommt = (t: number) => t > Date.now() + 1000; // die Frage nach der Erlaubnis kann lange offen sein
    if (kommt(run.endAt)) await at(run.endAt, `Geschafft, ${name}`, 'Deine Lernzeit ist vorbei.'); // das Wichtigste zuerst
    if (run.pomodoro) {
      const f = run.pomodoro.focusMin * 60000, b = run.pomodoro.breakMin * 60000;
      for (let t = run.start, i = 0; t < run.endAt && i < 25; t += f + b, i++) {
        if (t + f < run.endAt && kommt(t + f)) await at(t + f, 'Pause', `${run.pomodoro.breakMin} ${run.pomodoro.breakMin === 1 ? 'Minute' : 'Minuten'} durchatmen.`);
        if (t + f + b < run.endAt && kommt(t + f + b)) await at(t + f + b, 'Weiter geht’s', 'Die nächste Runde beginnt.');
      }
    }
  });
}
export function cancelEnd() { danach(() => Notifications.cancelAllScheduledNotificationsAsync()); }

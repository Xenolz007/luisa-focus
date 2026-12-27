// Isi Focus – reine Logik (ohne DOM). Wird von der App und von den Node-Tests genutzt.

import { ARTEN } from './gartenarten.js';

export const DEFAULT_CATEGORIES = [
  'Pädagogik', 'Didaktik', 'Bildungswissenschaften', 'Psychologie', 'Unterrichtsvorbereitung',
  'Hausarbeiten', 'Prüfungsvorbereitung', 'Praktikum', 'Vorlesungen',
];

export const MESSAGES = [
  '{name}, die Reels laufen dir nicht weg. Dein Traum wartet auf dich.',
  'Kleine Schritte machen große Lehrerinnen.',
  'Dein zukünftiges Ich wird dir dafür danken.',
  'Noch ein bisschen Fokus, {name}. Du schaffst das!',
  'Deine zukünftigen Schülerinnen und Schüler können sich auf dich freuen.',
  'Instagram kann warten. Deine Ziele nicht.',
  'Du musst nicht perfekt sein. Nur dranbleiben.',
  'Heute Studentin, morgen Lieblingslehrerin.',
  'Ein ruhiger Moment für dich und deine Gedanken.',
  'Jede Minute, die du lernst, zahlt sich später aus.',
  'Du bist klüger, als du manchmal denkst.',
  'Atme tief durch – du bist genau da, wo du sein sollst.',
  'Ein Kind wird sich eines Tages an dich erinnern. Lern für dieses Kind.',
  'Fokus ist ein Muskel. Heute trainierst du ihn.',
  'Du machst das wirklich gut, {name}.',
  'Erst die Zeit für dich, dann der Rest der Welt.',
  'Die besten Lehrerinnen haben auch mal angefangen. So wie du jetzt.',
  'Ein Kapitel nach dem anderen.',
  'Es muss nicht heute alles fertig werden. Nur der nächste Schritt.',
  'Du lernst nicht für eine Note, sondern für Menschen, die dich brauchen werden.',
  'Tee holen, Buch aufschlagen, loslegen.',
  'Mach es dir gemütlich und bleib bei der Sache.',
  'Stell dir vor, wie stolz du in einem Jahr zurückblickst.',
  'Ablenkung ist nur ein Gedanke – der Fokus ist deine Entscheidung.',
  'Du hast schon so viel geschafft. Weiter geht’s, sanft und stetig.',
  'Dein Garten wächst mit jeder Minute.',
  'Konzentration ist eine Form von Selbstfürsorge.',
  'Das Handy kann kurz warten.',
  'Schritt für Schritt wird aus einem Traum ein Beruf.',
  'Gute Lehrerinnen sind neugierig. Bleib neugierig!',
  'Du darfst stolz auf dich sein – gerade jetzt.',
  'Nur dieses eine Thema, dann gönnst du dir eine Pause.',
  'Ruhe im Kopf, Klarheit im Plan.',
  'Du bist auf dem richtigen Weg, {name}.',
  'Lernen darf auch schön sein.',
  'Was du heute verstehst, erklärst du morgen mit Leichtigkeit.',
  'Eine Klasse voller Kinder wartet auf deine Geduld und dein Wissen.',
  'Bleib dran – die Pause hast du dir gleich verdient.',
  'Eine Sache nach der anderen.',
  'Du bist nicht allein auf diesem Weg. Aber der Weg ist deiner.',
  'Heute ein bisschen mehr als gestern – das reicht völlig.',
  'Mit jedem Absatz wirst du sicherer.',
  'Dein Traum vom Klassenzimmer fängt genau hier an.',
];

export const NAME = 'Isi';

export function greeting(date = new Date(), name = NAME) {
  const h = date.getHours();
  let g;
  if (h >= 5 && h < 11) g = 'Guten Morgen';
  else if (h >= 11 && h < 17) g = 'Hallo';
  else g = 'Guten Abend';
  return `${g}, ${name}`;
}

export function messageAt(index, name = NAME) {
  const n = MESSAGES.length;
  return MESSAGES[((index % n) + n) % n].replace('{name}', name);
}

// ---------- Zeit-Helfer ----------
export function dayKey(ts) {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// Tagesgrenzen immer aus dem Kalendertag bilden: In manchen Ländern (etwa Ägypten) beginnt der Tag der Zeitumstellung erst um 1 Uhr.
export function startOfWeek(ts) { // Montag
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7).getTime();
}

export function startOfMonth(ts) {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}

export function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatDuration(minutes) {
  const m = Math.round(minutes);
  if (m < 60) return `${m} Min.`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} Std. ${r} Min.` : `${h} Std.`;
}

// ---------- Sessions ----------
// Eine Session: { id, start, plannedMin, actualMin, completed, category, strict, pomodoro, endedAt }
export function createRun({ now, plannedMin, category, strict = false, pomodoro = null, allowLearningVideos = false }) {
  return {
    id: `s${now}`,
    start: now,
    endAt: now + plannedMin * 60000,
    plannedMin,
    category: category || null,
    strict,
    pomodoro, // { focusMin, breakMin } oder null
    allowLearningVideos,
  };
}

export function runRemaining(run, now) {
  return Math.max(0, run.endAt - now);
}

export function runProgress(run, now) {
  const total = run.endAt - run.start;
  return Math.min(1, Math.max(0, (now - run.start) / total));
}

// Pomodoro-Phase: Fokus/Pause im Wechsel innerhalb der Gesamtdauer.
export function pomodoroPhase(run, now) {
  if (!run.pomodoro) return null;
  const f = run.pomodoro.focusMin * 60000;
  const b = run.pomodoro.breakMin * 60000;
  const cycle = f + b;
  const elapsed = Math.max(0, Math.min(now, run.endAt) - run.start);
  const inCycle = elapsed % cycle;
  const cycleIndex = Math.floor(elapsed / cycle);
  if (inCycle < f) return { phase: 'focus', cycleIndex, remainingMs: f - inCycle };
  return { phase: 'break', cycleIndex, remainingMs: cycle - inCycle };
}

// Reine Lernzeit eines Laufs in Millisekunden: Pomodoro-Pausen zählen nicht mit.
export function learnedMs(run, now) {
  const ms = Math.max(0, Math.min(now, run.endAt) - run.start);
  if (!run.pomodoro) return ms;
  const f = run.pomodoro.focusMin * 60000, cycle = f + run.pomodoro.breakMin * 60000;
  return Math.floor(ms / cycle) * f + Math.min(ms % cycle, f);
}

// Beendet einen Lauf. Vorzeitiges Beenden wird NIE bestraft: volle Minuten zählen.
export function finishRun(run, now) {
  const end = Math.max(run.start, Math.min(now, run.endAt));
  const actualMin = Math.floor(learnedMs(run, now) / 60000);
  return {
    id: run.id,
    start: run.start,
    plannedMin: run.plannedMin,
    actualMin,
    completed: now >= run.endAt,
    category: run.category,
    strict: run.strict,
    pomodoro: !!run.pomodoro,
    endedAt: end,
  };
}

// ---------- Auswertung ----------
export function sumMinutes(sessions, from = -Infinity, to = Infinity) {
  return sessions.reduce((a, s) => (s.start >= from && s.start < to ? a + s.actualMin : a), 0);
}

export function totals(sessions, now) {
  const dayStart = startOfDay(now), m = new Date(dayStart), morgen = new Date(m.getFullYear(), m.getMonth(), m.getDate() + 1).getTime(); // nach vorn verstellte Uhr: Künftiges zählt nicht zu heute
  return {
    today: sumMinutes(sessions, dayStart, morgen),
    week: sumMinutes(sessions, startOfWeek(now), morgen),
    month: sumMinutes(sessions, startOfMonth(now), morgen),
    total: sumMinutes(sessions),
    count: sessions.filter((s) => s.completed).length,
    avg: sessions.length ? Math.round(sessions.reduce((a, s) => a + s.actualMin, 0) / sessions.length) : 0,
  };
}

export function byCategory(sessions) {
  const map = {};
  for (const s of sessions) {
    const k = s.category || 'Ohne Fach';
    map[k] = (map[k] || 0) + s.actualMin;
  }
  return Object.entries(map).map(([name, minutes]) => ({ name, minutes })).sort((a, b) => b.minutes - a.minutes);
}

export function lastDays(sessions, now, n = 7) {
  const out = [];
  const base = new Date(now);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    const from = d.getTime();
    const to = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
    out.push({ key: dayKey(from), ts: from, minutes: sumMinutes(sessions, from, to) });
  }
  return out;
}

// Lernserie: aufeinanderfolgende Tage mit Lernzeit. Heute noch ohne Lernzeit unterbricht die Serie nicht.
export function streak(sessions, now) {
  const days = new Set(sessions.filter((s) => s.actualMin > 0).map((s) => dayKey(s.start)));
  let count = 0;
  const d = new Date(startOfDay(now));
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d.getTime()))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

export function bests(sessions) {
  if (!sessions.length) return { longest: 0, bestDay: { key: null, minutes: 0 } };
  const perDay = {};
  for (const s of sessions) perDay[dayKey(s.start)] = (perDay[dayKey(s.start)] || 0) + s.actualMin;
  let best = { key: null, minutes: 0 };
  for (const [key, minutes] of Object.entries(perDay)) if (minutes > best.minutes) best = { key, minutes };
  return { longest: Math.max(...sessions.map((s) => s.actualMin)), bestDay: best };
}

// ---------- Garten ----------
export const GARDEN_STEP_MIN = 20; // alle 20 Minuten Lernzeit wächst etwas Neues
const ZEICHEN = { r: '🌹', o: '🌸', s: '🌻', t: '🌷', g: '🌼', l: '🪻' };

export function gardenPlants(totalMinutes) {
  const n = Math.min(ARTEN.length, Math.floor(totalMinutes / GARDEN_STEP_MIN)); // mehr Plätze hat der Garten nicht
  return Array.from({ length: n }, (_, i) => ZEICHEN[ARTEN[i]]);
}

// Tag, an dem jede Blume gewachsen ist
export function gardenDates(sessions) {
  const out = []; let sum = 0;
  for (const s of [...sessions].sort((a, b) => a.endedAt - b.endedAt)) { sum += s.actualMin; while (out.length < ARTEN.length && (out.length + 1) * GARDEN_STEP_MIN <= sum) out.push(s.endedAt); }
  return out;
}

// Was außer Blumen dazukommt. Die Minuten gelten auch in public/lerngarten/garten.js und kunst/plan.py.
export const MEILENSTEINE = [
  { min: 60, bild: 'taubenhaus', text: 'Taubenhaus und die ersten zwei Tauben' }, { min: 120, bild: 'taubegrau', text: 'Zwei weitere Tauben' }, { min: 300, bild: 'katze', text: 'Katze Florence zieht mit ihrem Körbchen ein' },
  { min: 480, bild: 'kirschbaum', text: 'Ein Kirschbaum am Ostweg' }, { min: 600, bild: 'bogen', text: 'Der Rosenbogen' }, { min: 900, bild: 'katze2', text: 'Katze Nebel kommt dazu' }, { min: 1200, bild: 'pavillon', text: 'Der Rosenpavillon' },
  { min: 1500, bild: 'garfield', text: 'Garfield zieht ein. Er hat Hunger' }, { min: 1800, bild: 'taube', text: 'Der ganze Taubenschwarm' }, { min: 2400, bild: 'schlaf', text: 'Katze Amy findet den Garten' }, { min: 3000, bild: 'vogel', text: 'Der goldene Vogel' },
];
export const GEHEIMNISSE = 9;

export function gardenNext(totalMinutes) {
  const into = totalMinutes % GARDEN_STEP_MIN;
  return { minutesLeft: GARDEN_STEP_MIN - into, progress: into / GARDEN_STEP_MIN };
}

// ---------- Erfolge ----------
export const ACHIEVEMENTS = [
  { id: 'first', title: 'Der erste Schritt', text: 'Erste Lernzeit abgeschlossen', test: (c) => c.completedCount >= 1 },
  { id: 'ten', title: 'Kleine Schritte, große Ziele', text: '10 Lernzeiten abgeschlossen', test: (c) => c.completedCount >= 10 },
  { id: 'five_h', title: 'Fokus-Queen', text: '5 Stunden konzentriert gelernt', test: (c) => c.totalMin >= 300 },
  { id: 'twentyfive_h', title: 'Zukünftige Lieblingslehrerin', text: '25 Stunden gelernt', test: (c) => c.totalMin >= 1500 },
  { id: 'fifty_h', title: 'Bibliotheksprofi', text: '50 Stunden gelernt', test: (c) => c.totalMin >= 3000 },
  { id: 'hundred_h', title: 'Wissensgärtnerin', text: '100 Stunden gelernt', test: (c) => c.totalMin >= 6000 },
  { id: 'break', title: 'Zeit für dich', text: 'Eine Lernpause bewusst eingehalten', test: (c) => c.breaksTaken >= 1 },
  { id: 'streak3', title: 'Dranbleiberin', text: '3 Tage in Folge gelernt', test: (c) => c.bestStreak >= 3 },
  { id: 'streak7', title: 'Wochenheldin', text: '7 Tage in Folge gelernt', test: (c) => c.bestStreak >= 7 },
  { id: 'long', title: 'Tiefes Eintauchen', text: 'Eine Lernzeit von mindestens 90 Minuten abgeschlossen', test: (c) => c.longestCompleted >= 90 },
  { id: 'garden10', title: 'Grüner Daumen', text: '10 Blumen im Garten', test: (c) => Math.floor(c.totalMin / GARDEN_STEP_MIN) >= 10 },
  { id: 'cats3', title: 'Vielseitig interessiert', text: 'In 3 verschiedenen Fächern gelernt', test: (c) => c.categories >= 3 },
  { id: 'goal', title: 'Ziel erreicht', text: 'Ein Tagesziel erreicht', test: (c) => c.goalReached },
  { id: 'todo', title: 'Aufgaben erledigt', text: '5 Aufgaben abgehakt', test: (c) => c.tasksDone >= 5 },
  { id: 'early', title: 'Frühstarterin', text: 'Vor 8 Uhr eine Lernzeit gestartet', test: (c) => c.early },
  { id: 'geheim3', title: 'Neugierige Nase', text: '3 Geheimnisse im Garten entdeckt', test: (c) => c.funde >= 3 },
  { id: 'geheim9', title: 'Kennt jeden Winkel', text: 'Alle Geheimnisse im Garten entdeckt', test: (c) => c.funde >= GEHEIMNISSE },
  { id: 'feder5', title: 'Federleicht', text: '5 goldene Federn gefunden', test: (c) => c.federn >= 5 },
  { id: 'night', title: 'Nachteule', text: 'Nach 21 Uhr eine Lernzeit abgeschlossen', test: (c) => c.late },
];

export function achievementContext(state, now = Date.now()) {
  const sessions = state.sessions;
  const completed = sessions.filter((s) => s.completed);
  const perDay = {};
  for (const s of sessions) perDay[dayKey(s.start)] = (perDay[dayKey(s.start)] || 0) + s.actualMin;
  // bester Streak aller Zeiten
  const keys = Object.keys(perDay).filter((k) => perDay[k] > 0).sort();
  let best = 0, cur = 0, prev = null;
  for (const k of keys) {
    const [y, m, d] = k.split('-').map(Number);
    const t = new Date(y, m - 1, d).getTime();
    if (prev !== null) {
      const nd = new Date(prev);
      cur = new Date(nd.getFullYear(), nd.getMonth(), nd.getDate() + 1).getTime() === t ? cur + 1 : 1;
    } else cur = 1;
    best = Math.max(best, cur);
    prev = t;
  }
  return {
    completedCount: completed.length,
    totalMin: sumMinutes(sessions),
    breaksTaken: state.breaksTaken || 0,
    bestStreak: best,
    longestCompleted: completed.reduce((a, s) => Math.max(a, s.plannedMin), 0),
    categories: new Set(sessions.filter((s) => s.category && s.actualMin > 0).map((s) => s.category)).size,
    goalReached: Object.values(perDay).some((m) => m >= (state.settings.dailyGoalMin || 120)),
    funde: state.garten?.funde?.length || 0,
    federn: state.garten?.federn?.length || 0,
    tasksDone: state.tasks.filter((t) => t.done).length,
    early: sessions.some((s) => new Date(s.start).getHours() < 8),
    late: completed.some((s) => new Date(s.endedAt).getHours() >= 21),
  };
}

export function unlockedAchievements(state, now) {
  const ctx = achievementContext(state, now);
  return ACHIEVEMENTS.filter((a) => a.test(ctx)).map((a) => a.id);
}

// ---------- Zustand ----------
export function defaultState() {
  return {
    version: 2,
    settings: {
      name: NAME,
      dailyGoalMin: 120,
      theme: 'auto',
      haptics: true,
      categories: [...DEFAULT_CATEGORIES],
      pomodoro: { focusMin: 25, breakMin: 5 },
      lastDuration: 25,
      lastCategory: null,
      strictWaitSec: 15,
      platforms: { instagram: true, tiktok: true, youtube: true, snapchat: true, facebook: false, reddit: false, pinterest: false, x: false, threads: false },
      allowLearningVideos: false,
      allowedVideos: [],
      blockWhen: 'always',
    },
    sessions: [],
    activeRun: null,
    tasks: [],
    exams: [],
    deadlines: [],
    notes: '',
    breaksTaken: 0,
    unlocked: [],
    garten: { funde: [], federn: [] },
    messageIndex: 0,
    blockedCount: 0,
  };
}

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const zeitpunkt = (v) => Number.isFinite(v) && Math.abs(v) <= 8.64e15; // weiter reicht kein Datum
const tagEcht = (v) => { const m = typeof v === 'string' && /^(\d{4})-(\d\d)-(\d\d)$/.exec(v); if (!m) return false; const d = new Date(+m[1], +m[2] - 1, +m[3], 12); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]; }; // den 30. Februar gibt es nicht
const zahl = (v, sonst, lo = 0, hi = Infinity) => (Number.isFinite(v) && v >= lo && v <= hi ? v : sonst);
const texte = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
const pomo = (v, sonst) => (zahl(obj(v).focusMin, 0, 1) && zahl(obj(v).breakMin, 0, 1) ? { focusMin: v.focusMin, breakMin: v.breakMin } : sonst);
const LISTEN = ['sessions', 'tasks', 'exams', 'deadlines'];

// Baut aus gespeicherten Daten einen gültigen Zustand. Unbrauchbare Einträge fallen weg, statt die App abstürzen zu lassen.
export function mergeState(saved) {
  const d = defaultState();
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return d;
  const st = obj(saved.settings), g = obj(saved.garten), r = obj(saved.activeRun), liste = (v) => (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object');
  // Bis Version 1 war „Luisa“ voreingestellt; ein selbst gewählter Name bleibt.
  const name = (saved.version ?? 1) < 2 && st.name === 'Luisa' ? NAME : typeof st.name === 'string' && st.name.trim() ? st.name : NAME;
  const eintraege = (v) => { const ids = new Set(); return liste(v).filter((x) => typeof x.text === 'string').map((x, i) => { let id = String(x.id ?? 'e' + i); while (ids.has(id)) id += '-' + i; ids.add(id); return { ...x, id }; }); }; // doppelte Kennung: sonst löscht ein Tipp beide
  return {
    ...d,
    ...saved,
    version: d.version,
    settings: {
      ...d.settings, ...st, name,
      dailyGoalMin: zahl(st.dailyGoalMin, d.settings.dailyGoalMin, 1), lastDuration: zahl(st.lastDuration, d.settings.lastDuration, 1, 600), strictWaitSec: zahl(st.strictWaitSec, d.settings.strictWaitSec),
      categories: Array.isArray(st.categories) ? texte(st.categories) : d.settings.categories, lastCategory: typeof st.lastCategory === 'string' ? st.lastCategory : null, pomodoro: pomo(st.pomodoro, d.settings.pomodoro),
      allowLearningVideos: st.allowLearningVideos === true, allowedVideos: texte(st.allowedVideos), blockWhen: st.blockWhen === 'focus' ? 'focus' : 'always',
      platforms: { ...d.settings.platforms, ...obj(st.platforms) },
    },
    sessions: liste(saved.sessions).filter((s) => zeitpunkt(s.start) && zahl(s.actualMin, -1, 0, 6000) >= 0).map((s, i) => ({ ...s, id: String(s.id ?? 's' + i), plannedMin: zahl(s.plannedMin, s.actualMin), completed: !!s.completed, category: typeof s.category === 'string' ? s.category : null, endedAt: zahl(s.endedAt, s.start + s.actualMin * 60000, 0, 8.64e15) })),
    activeRun: zeitpunkt(r.start) && zeitpunkt(r.endAt) && r.endAt > r.start && zahl(r.plannedMin, 0) ? { ...r, id: String(r.id ?? 's' + r.start), category: typeof r.category === 'string' ? r.category : null, strict: !!r.strict, pomodoro: pomo(r.pomodoro, null) } : null,
    tasks: eintraege(saved.tasks).map((x) => ({ ...x, day: tagEcht(x.day) ? x.day : null })),
    exams: eintraege(saved.exams).filter((x) => zeitpunkt(x.ts)), deadlines: eintraege(saved.deadlines).filter((x) => zeitpunkt(x.ts)),
    notes: typeof saved.notes === 'string' ? saved.notes : '', unlocked: [...new Set(texte(saved.unlocked))],
    breaksTaken: zahl(saved.breaksTaken, 0), messageIndex: Math.floor(zahl(saved.messageIndex, 0)), blockedCount: zahl(saved.blockedCount, 0),
    garten: { funde: [...new Set(texte(g.funde))], federn: [...new Set(texte(g.federn))] },
  };
}

// Ist beim Einlesen etwas weggefallen? Dann hebt der Speicher das Original auf.
export function hasLoss(saved, merged) {
  if (!saved || typeof saved !== 'object') return saved !== null;
  return LISTEN.some((k) => saved[k] !== undefined && (!Array.isArray(saved[k]) || saved[k].length !== merged[k].length)) || (!!saved.activeRun && !merged.activeRun)
    || (saved.notes !== undefined && typeof saved.notes !== 'string') || ['garten', 'settings'].some((k) => saved[k] !== undefined && obj(saved[k]) !== saved[k]) || (saved.unlocked !== undefined && !Array.isArray(saved.unlocked));
}

// Erkennt eine eigene Sicherung (Einstellungen, „Daten exportieren“).
export const istNeuer = (b) => Number(b?.version) > defaultState().version;
export function parseBackup(text) {
  try { const v = JSON.parse(text); return v && Array.isArray(v.sessions) && v.settings && typeof v.settings === 'object' ? { ...v, activeRun: null } : null; } catch { return null; }
}

export function daysUntil(ts, now) {
  return Math.round((startOfDay(ts) - startOfDay(now)) / 86400000); // runden: Tage der Zeitumstellung haben 23 oder 25 Stunden
}

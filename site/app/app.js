import * as C from './core.js';

const KEY = 'luisa-focus-v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Zustand ----------
let state;
try { state = C.mergeState(JSON.parse(localStorage.getItem(KEY))); } catch { state = C.defaultState(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Speichern nicht möglich – ist der Speicher voll?'); } }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

const ui = { tab: 'today', plan: 'tasks', more: null, sel: null, finished: null };
function sel() {
  if (!ui.sel) ui.sel = {
    dur: state.settings.lastDuration, custom: false, cat: state.settings.lastCategory,
    strict: false, pomo: false, vids: state.settings.allowLearningVideos,
  };
  return ui.sel;
}

// ---------- Helfer ----------
function haptic(ms = 12) { if (state.settings.haptics && navigator.vibrate) try { navigator.vibrate(ms); } catch {} }
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); }
function applyTheme() { document.documentElement.dataset.theme = state.settings.theme; }
function openSheet(html, onMount) {
  const root = $('#sheet-root');
  root.innerHTML = `<div class="scrim" data-close><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  root.querySelector('.scrim').addEventListener('click', (e) => { if (e.target.dataset.close !== undefined) closeSheet(); });
  if (onMount) onMount(root);
}
function closeSheet() { $('#sheet-root').innerHTML = ''; }
const fmtDate = (ts) => new Date(ts).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
const iconFor = { first: '🌱', ten: '👣', five_h: '👑', twentyfive_h: '🍎', fifty_h: '📚', hundred_h: '🏛️', break: '🍵', streak3: '🔥', streak7: '🌈', long: '🌊', garden10: '🌿', cats3: '🧭', goal: '🎯', todo: '✅', early: '🌅', night: '🦉' };

// ---------- Fokus-Lauf ----------
function startRun() {
  const s = sel();
  const run = C.createRun({
    now: Date.now(), plannedMin: s.dur, category: s.cat, strict: s.strict,
    pomodoro: s.pomo ? { ...state.settings.pomodoro } : null, allowLearningVideos: s.vids,
  });
  state.activeRun = run;
  state.settings.lastDuration = s.dur;
  state.settings.lastCategory = s.cat;
  state.messageIndex = (state.messageIndex + 1) % C.MESSAGES.length;
  run.noted = { reminder: 0 };
  save(); haptic(20); requestWake(); render();
}

function endRun(now = Date.now()) {
  const run = state.activeRun; if (!run) return;
  const rec = C.finishRun(run, now);
  if (run.pomodoro) { // abgeschlossene Pausen zählen
    const cycle = (run.pomodoro.focusMin + run.pomodoro.breakMin) * 60000;
    state.breaksTaken += Math.floor((Math.min(now, run.endAt) - run.start) / cycle);
  }
  if (rec.actualMin >= 1) state.sessions.push(rec);
  state.activeRun = null;
  const before = new Set(state.unlocked);
  state.unlocked = C.unlockedAchievements(state, now);
  const fresh = state.unlocked.filter((id) => !before.has(id));
  ui.finished = { rec, fresh, plantsBefore: C.gardenPlants(C.sumMinutes(state.sessions) - rec.actualMin).length, plantsAfter: C.gardenPlants(C.sumMinutes(state.sessions)).length };
  save(); releaseWake(); haptic(30); render();
}

let wake = null;
async function requestWake() { try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch {} }
function releaseWake() { try { wake && wake.release(); } catch {} wake = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (state.activeRun) requestWake(); tick(); } });

function notify(title, body) {
  try {
    if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
      navigator.serviceWorker.ready.then((r) => r.showNotification(title, { body, icon: 'icons/icon-192.png', tag: 'luisa-focus' }));
    }
  } catch {}
}

let lastPhase = null;
function tick() {
  const run = state.activeRun; if (!run) return;
  const now = Date.now();
  if (now >= run.endAt) { notify('Geschafft, Luisa ♡', 'Deine Fokuszeit ist vorbei.'); endRun(now); return; }
  const rem = C.runRemaining(run, now);
  const t = $('#f-time'); if (!t) return;
  t.textContent = C.formatClock(rem);
  $('#f-ring').setAttribute('stroke-dashoffset', String(PERI * (1 - C.runProgress(run, now))));
  $('#f-prog').textContent = `${Math.round(C.runProgress(run, now) * 100)} % geschafft`;
  const ph = C.pomodoroPhase(run, now);
  if (ph) {
    const label = $('#f-phase');
    label.textContent = ph.phase === 'focus' ? `Fokus · noch ${C.formatClock(ph.remainingMs)}` : `Pause · noch ${C.formatClock(ph.remainingMs)}`;
    const key = `${ph.cycleIndex}-${ph.phase}`;
    if (lastPhase && lastPhase !== key) {
      if (ph.phase === 'break') { toast('Zeit für eine kleine Pause ☕'); notify('Pause ☕', 'Steh kurz auf, trink etwas.'); }
      else { toast('Weiter geht’s – du schaffst das!'); }
      haptic(25); render();
    }
    lastPhase = key;
  } else {
    const mins = Math.floor((now - run.start) / 60000);
    const n = Math.floor(mins / 50);
    if (n > (run.noted?.reminder || 0)) { run.noted = { reminder: n }; save(); toast('Du lernst schon lange – kurz Wasser trinken? 💧'); haptic(25); }
  }
}
setInterval(tick, 500);

const PERI = 2 * Math.PI * 108;

// ---------- Views ----------
function viewFocus() {
  const run = state.activeRun, now = Date.now();
  const rem = C.runRemaining(run, now);
  const ph = C.pomodoroPhase(run, now);
  lastPhase = ph ? `${ph.cycleIndex}-${ph.phase}` : null;
  const msg = C.messageAt(state.messageIndex);
  const platforms = Object.entries(PLATFORMS).filter(([k]) => state.settings.platforms[k]).map(([, p]) => p.name);
  return `<section class="focus ${ph && ph.phase === 'break' ? 'breaking' : ''}">
    <p class="muted">${esc(run.category || 'Fokuszeit')} · ${run.strict ? 'Strenger Fokus' : 'Normaler Fokus'}${run.pomodoro ? ' · Pomodoro' : ''}</p>
    <div class="ring"><svg viewBox="0 0 240 240" aria-hidden="true">
      <circle cx="120" cy="120" r="108" fill="none" stroke="var(--beige)" stroke-width="14"/>
      <circle id="f-ring" cx="120" cy="120" r="108" fill="none" stroke="var(--accent)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${PERI}" stroke-dashoffset="${PERI * (1 - C.runProgress(run, now))}"/>
    </svg><div class="center"><div class="time" id="f-time" role="timer" aria-label="Verbleibende Zeit">${C.formatClock(rem)}</div><div class="lbl" id="f-prog"></div></div></div>
    ${ph ? `<p id="f-phase" class="chip on" style="display:inline-block"></p>` : ''}
    <p class="msg">„${esc(msg)}“</p>
    ${platforms.length ? `<p class="muted small">Du verzichtest gerade auf: ${esc(platforms.join(', '))}.<br>Die Web-App kann andere Apps nicht sperren – das ist deine bewusste Entscheidung. ♡</p>` : ''}
    <div style="height:14px"></div>
    <button class="btn secondary" data-act="end-early">Session beenden</button>
  </section>`;
}

function viewFinished() {
  const { rec, fresh, plantsBefore, plantsAfter } = ui.finished;
  const grew = plantsAfter - plantsBefore;
  const done = rec.completed;
  return `<section class="focus"><div style="font-size:3.5rem">${done ? '🌸' : '🌱'}</div>
    <h1>${done ? 'Geschafft, Luisa!' : 'Gut gemacht, Luisa!'}</h1>
    <p class="sub">${done ? 'Du hast deine Fokuszeit abgeschlossen.' : 'Auch kürzere Zeiten zählen – kein Druck, nie.'}<br><b>${C.formatDuration(rec.actualMin)}</b> ${rec.category ? 'für ' + esc(rec.category) : ''} sind in deinem Garten angekommen.</p>
    ${grew > 0 ? `<div class="card"><div class="garden" style="min-height:0">${C.gardenPlants(C.sumMinutes(state.sessions)).slice(-grew).map((p) => `<span>${p}</span>`).join('')}</div><p class="muted" style="margin-top:8px">${grew === 1 ? 'Eine neue Pflanze' : grew + ' neue Pflanzen'} in deinem Lerngarten!</p></div>` : ''}
    ${fresh.map((id) => { const a = C.ACHIEVEMENTS.find((x) => x.id === id); return `<div class="card"><div class="ach"><div class="ic">${iconFor[id] || '⭐'}</div><div><b>Neuer Erfolg: ${esc(a.title)}</b><div class="muted small">${esc(a.text)}</div></div></div></div>`; }).join('')}
    <button class="btn" data-act="finish-ok">Weiter</button></section>`;
}

function viewToday() {
  const now = Date.now(), s = sel(), st = state.settings;
  const tot = C.totals(state.sessions, now);
  const goal = st.dailyGoalMin, pct = Math.min(100, Math.round((tot.today / goal) * 100));
  const last = state.sessions[state.sessions.length - 1];
  const sp = st.socialPause && st.socialPause.until > now ? st.socialPause : null;
  const enabled = Object.entries(PLATFORMS).filter(([k]) => st.platforms[k]).map(([, p]) => p.name);
  const sub = C.GREETING_SUBTITLES[new Date(now).getDate() % C.GREETING_SUBTITLES.length];
  return `
  <div class="hero"><span class="deco" aria-hidden="true">☕</span><h1>${esc(C.greeting(new Date(now), st.name))}</h1><p class="sub" style="margin:0">${esc(sub)}</p>
    <p class="quote">„${esc(C.messageAt(state.messageIndex))}“</p></div>

  <div class="card"><div class="grid2">
    <div class="stat"><b>${C.formatDuration(tot.today)}</b><span>Heutige Lernzeit</span></div>
    <div class="stat"><b>${C.streak(state.sessions, now)} 🔥</b><span>Tage in Folge</span></div></div>
    <div style="margin-top:12px"><div class="row between small"><span>Tagesziel: ${C.formatDuration(goal)}</span><span>${pct} %</span></div>
    <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div></div></div>

  <div class="card"><h3>Lernsession starten</h3>
    <div class="chips" role="group" aria-label="Fokuszeit">${C.DURATIONS.map((d) => `<button class="chip" aria-pressed="${!s.custom && s.dur === d}" data-dur="${d}">${d} Min.</button>`).join('')}<button class="chip" aria-pressed="${s.custom}" data-dur="custom">Eigene</button></div>
    ${s.custom ? `<label for="cd">Eigene Dauer (Minuten, 1–600)</label><input id="cd" type="number" inputmode="numeric" min="1" max="600" value="${s.dur}">` : ''}
    <label>Kategorie</label>
    <div class="chips" role="group" aria-label="Kategorie"><button class="chip" aria-pressed="${!s.cat}" data-cat="">Ohne</button>${st.categories.map((c) => `<button class="chip" aria-pressed="${s.cat === c}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <label>Modus</label>
    <div class="seg" role="group"><button aria-pressed="${!s.strict}" data-mode="normal">Normaler Fokus</button><button aria-pressed="${s.strict}" data-mode="strict">Strenger Fokus</button></div>
    <div class="row between" style="margin-top:12px"><span>Pomodoro (${st.pomodoro.focusMin}/${st.pomodoro.breakMin} Min.)</span><button class="chip ${s.pomo ? 'on' : ''}" data-toggle="pomo" aria-pressed="${s.pomo}">${s.pomo ? 'An' : 'Aus'}</button></div>
    <div class="row between" style="margin-top:8px"><span>Lernvideos erlauben</span><button class="chip ${s.vids ? 'on' : ''}" data-toggle="vids" aria-pressed="${s.vids}">${s.vids ? 'Ja' : 'Nein'}</button></div>
    <div style="height:14px"></div><button class="btn" data-act="start">Lernsession starten</button>
    ${last ? `<button class="link" data-act="repeat" style="margin-top:8px">Letzte Session wiederholen (${last.plannedMin} Min.${last.category ? ', ' + esc(last.category) : ''})</button>` : ''}
  </div>

  <div class="card"><div class="row between"><h3>Meine Ablenkungsliste</h3><button class="link small" data-more="blocks" data-tab="more">Details</button></div>
    <p class="muted small" style="margin:0">${enabled.length ? esc(enabled.join(' · ')) : 'Noch nichts ausgewählt.'}</p>
    <div class="note">Ehrlich gesagt: Die Web-App erinnert dich an deine Entscheidung. Echte Sperren anderer Apps braucht eine native iOS-App (siehe „Sperren &amp; Grenzen“).</div>
    ${sp ? `<p><span class="badge part">Social-Pause</span> bis ${new Date(sp.until).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' })} – ${esc(sp.label)}</p><button class="link small" data-act="pause-clear">Pause beenden</button>` : `<button class="btn secondary small" data-act="pause-open">Social-Pause festlegen</button>`}
  </div>`;
}

function viewPlan() {
  const now = Date.now(), p = ui.plan;
  const seg = `<div class="seg" role="group">${[['tasks', 'Aufgaben'], ['exams', 'Prüfungen'], ['deadlines', 'Fristen'], ['week', 'Woche']].map(([k, l]) => `<button aria-pressed="${p === k}" data-plan="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (p === 'tasks') {
    const open = state.tasks.filter((t) => !t.done), done = state.tasks.filter((t) => t.done);
    body = `<div class="card"><form data-form="task"><label for="nt">Neue Aufgabe oder Lernziel</label><input id="nt" name="text" placeholder="z. B. Kapitel 3 zusammenfassen" required maxlength="140"><label for="nd">Geplant für (optional)</label><input id="nd" name="day" type="date"><div style="height:10px"></div><button class="btn small">Hinzufügen</button></form></div>
    <div class="card">${open.length ? open.map(taskRow).join('') : '<p class="muted">Keine offenen Aufgaben – genieße den Moment. ♡</p>'}${done.length ? `<h3 style="margin-top:14px">Erledigt</h3>${done.map(taskRow).join('')}` : ''}</div>`;
  } else if (p === 'exams' || p === 'deadlines') {
    const list = state[p], what = p === 'exams' ? 'Prüfung' : 'Abgabe';
    body = `<div class="card"><form data-form="${p}"><label for="en">${what}</label><input id="en" name="text" placeholder="${p === 'exams' ? 'z. B. Klausur Pädagogik' : 'z. B. Hausarbeit Didaktik'}" required maxlength="100"><label for="ed">Datum</label><input id="ed" name="date" type="date" required><div style="height:10px"></div><button class="btn small">Hinzufügen</button></form></div>
    <div class="card">${list.length ? [...list].sort((a, b) => a.ts - b.ts).map((e) => { const d = C.daysUntil(e.ts, now); return `<div class="item"><div class="grow"><b>${esc(e.text)}</b><div class="muted small">${fmtDate(e.ts)}</div></div><span class="badge ${d < 0 ? '' : d <= 7 ? 'no' : 'ok'}">${d < 0 ? 'vorbei' : d === 0 ? 'heute' : 'noch ' + d + ' Tg.'}</span><button class="x" data-del="${p}:${e.id}" aria-label="Löschen">✕</button></div>`; }).join('') : `<p class="muted">Noch nichts eingetragen.</p>`}</div>`;
  } else {
    const days = C.lastDays(state.sessions, now, 1).length && Array.from({ length: 7 }, (_, i) => { const d = new Date(C.startOfDay(now)); d.setDate(d.getDate() + i); return d.getTime(); });
    body = `<div class="card">${days.map((d) => {
      const k = C.dayKey(d);
      const items = [...state.tasks.filter((t) => !t.done && t.day === k).map((t) => '📝 ' + t.text), ...state.exams.filter((e) => C.dayKey(e.ts) === k).map((e) => '🎓 ' + e.text), ...state.deadlines.filter((e) => C.dayKey(e.ts) === k).map((e) => '📬 ' + e.text)];
      const mins = C.sumMinutes(state.sessions, d, d + 86400000);
      return `<div class="item"><div style="width:64px"><b>${new Date(d).toLocaleDateString('de-DE', { weekday: 'short' })}</b><div class="muted small">${new Date(d).getDate()}.${new Date(d).getMonth() + 1}.</div></div><div class="grow">${items.length ? items.map((i) => `<div>${esc(i)}</div>`).join('') : '<span class="muted small">Nichts geplant</span>'}</div>${mins ? `<span class="badge ok">${C.formatDuration(mins)}</span>` : ''}</div>`;
    }).join('')}</div><p class="muted small">Tipp: Gib Aufgaben ein Datum, dann erscheinen sie hier.</p>`;
  }
  return `<h1>Planer</h1><p class="sub">Dein ruhiger Überblick.</p>${seg}<div style="height:14px"></div>${body}`;
}
function taskRow(t) {
  return `<div class="item"><button class="check ${t.done ? 'on' : ''}" data-task="${t.id}" role="checkbox" aria-checked="${t.done}" aria-label="${esc(t.text)}">${t.done ? '✓' : ''}</button><div class="grow"><span class="${t.done ? 'done' : ''}">${esc(t.text)}</span>${t.day ? `<div class="muted small">${fmtDate(new Date(t.day + 'T12:00').getTime())}</div>` : ''}</div><button class="x" data-del="tasks:${t.id}" aria-label="Löschen">✕</button></div>`;
}

function viewGarden() {
  const total = C.sumMinutes(state.sessions), plants = C.gardenPlants(total), nx = C.gardenNext(total);
  const unlocked = new Set(state.unlocked);
  return `<h1>Dein Lerngarten</h1><p class="sub">Jede ${C.GARDEN_STEP_MIN}. Minute Lernzeit lässt etwas Neues wachsen. Nichts verwelkt – nie.</p>
  <div class="garden" aria-label="${plants.length} Pflanzen">${plants.length ? plants.map((p, i) => `<span style="animation-delay:${Math.min(i, 30) * 25}ms">${p}</span>`).join('') : '<span style="font-size:1rem;color:var(--muted)">Dein Garten wartet auf die erste Lernminute. 🌱</span>'}</div>
  <div class="card" style="margin-top:14px"><div class="row between small"><span>Bis zur nächsten Pflanze</span><span>${nx.minutesLeft} Min.</span></div><div class="progress"><i style="width:${Math.round(nx.progress * 100)}%"></i></div></div>
  <h2>Erfolge (${unlocked.size}/${C.ACHIEVEMENTS.length})</h2><div class="card">${C.ACHIEVEMENTS.map((a) => `<div class="ach ${unlocked.has(a.id) ? '' : 'lock'}"><div class="ic">${iconFor[a.id] || '⭐'}</div><div><b>${esc(a.title)}</b><div class="muted small">${esc(a.text)}</div></div></div>`).join('')}</div>`;
}

function viewStats() {
  const now = Date.now(), t = C.totals(state.sessions, now), b = C.bests(state.sessions);
  const days = C.lastDays(state.sessions, now, 7), maxD = Math.max(30, ...days.map((d) => d.minutes));
  const cats = C.byCategory(state.sessions), maxC = Math.max(1, ...cats.map((c) => c.minutes));
  const month30 = C.lastDays(state.sessions, now, 30), maxM = Math.max(30, ...month30.map((d) => d.minutes));
  const d0 = new Date(now), first = new Date(d0.getFullYear(), d0.getMonth(), 1), nDays = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  let cal = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((x) => `<div class="head">${x}</div>`).join('') + '<div style="background:none"></div>'.repeat(offset);
  for (let i = 1; i <= nDays; i++) {
    const s = new Date(d0.getFullYear(), d0.getMonth(), i).getTime(), m = C.sumMinutes(state.sessions, s, s + 86400000);
    cal += `<div class="${m ? m >= 90 ? 'h3' : m >= 45 ? 'h2' : 'h1' : ''} ${i === d0.getDate() ? 'today' : ''}" title="${m} Min." aria-label="${i}. ${m} Minuten">${i}</div>`;
  }
  return `<h1>Dein Fortschritt</h1><p class="sub">Nur echte, gemessene Zeiten.</p>
  <div class="card"><div class="grid2"><div class="stat"><b>${C.formatDuration(t.today)}</b><span>Heute</span></div><div class="stat"><b>${C.formatDuration(t.week)}</b><span>Diese Woche</span></div><div class="stat"><b>${C.formatDuration(t.month)}</b><span>Diesen Monat</span></div><div class="stat"><b>${C.formatDuration(t.total)}</b><span>Insgesamt</span></div><div class="stat"><b>${t.count}</b><span>Abgeschlossene Sessions</span></div><div class="stat"><b>${C.formatDuration(t.avg)}</b><span>Ø Fokusdauer</span></div></div></div>
  <h2>Letzte 7 Tage</h2><div class="card"><div class="bars" role="img" aria-label="Lernzeit der letzten 7 Tage">${days.map((d, i) => `<div class="${i === 6 ? 'today' : ''}"><i style="height:${Math.round((d.minutes / maxD) * 100)}%" title="${d.minutes} Min."></i>${new Date(d.ts).toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}<br>${d.minutes}′</div>`).join('')}</div></div>
  <h2>Entwicklung (30 Tage)</h2><div class="card"><svg viewBox="0 0 300 80" width="100%" role="img" aria-label="Lernzeit der letzten 30 Tage"><polyline fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${month30.map((d, i) => `${(i / 29) * 296 + 2},${76 - (d.minutes / maxM) * 70}`).join(' ')}"/></svg></div>
  <h2>Nach Fach</h2><div class="card">${cats.length ? cats.map((c) => `<div class="hbar"><div class="row between small"><span>${esc(c.name)}</span><span>${C.formatDuration(c.minutes)}</span></div><div class="t"><i style="width:${Math.round((c.minutes / maxC) * 100)}%"></i></div></div>`).join('') : '<p class="muted">Noch keine Daten.</p>'}</div>
  <h2>Bestleistungen</h2><div class="card"><div class="grid2"><div class="stat"><b>${C.formatDuration(b.longest)}</b><span>Längste Session</span></div><div class="stat"><b>${C.formatDuration(b.bestDay.minutes)}</b><span>Bester Tag${b.bestDay.key ? ' (' + b.bestDay.key.split('-').reverse().join('.') + ')' : ''}</span></div></div></div>
  <h2>${d0.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</h2><div class="card"><div class="cal">${cal}</div></div>
  <p class="muted small">Verhinderte Ablenkungsversuche werden nicht angezeigt: Die Web-App kann sie technisch nicht messen – und wir erfinden keine Zahlen.</p>`;
}

const PLATFORMS = {
  instagram: { name: 'Instagram', allow: 'DMs, Profile, Suche, Fotos & Beiträge', block: 'Reels, Explore', native: 'Nur die ganze App sperrbar (Screen Time). Reels allein: nicht möglich.', web: 'In Safari: instagram.com/reels per Content-Blocker/Web-Extension sperrbar (nicht auf Gerät getestet).' },
  tiktok: { name: 'TikTok', allow: 'Nachrichten, Profile, Suche', block: 'For-You-Feed', native: 'Nur die ganze App sperrbar. Einzelner Feed: nicht möglich.', web: 'In Safari: tiktok.com/foryou sperrbar (nicht auf Gerät getestet).' },
  youtube: { name: 'YouTube', allow: 'freigegebene Lernvideos', block: 'Shorts, Empfehlungen, Autoplay', native: 'Nur die ganze App sperrbar.', web: 'In Safari: youtube.com/shorts sperrbar; Empfehlungen/Autoplay nur per eigener Web-Extension.' },
  snapchat: { name: 'Snapchat', allow: 'Chats, persönliche Snaps', block: 'Spotlight, Discover', native: 'Nur die ganze App sperrbar. Spotlight allein: nicht möglich.', web: 'Web-Version von Snapchat ist stark eingeschränkt.' },
  facebook: { name: 'Facebook', allow: '–', block: 'Feed, Reels', native: 'Nur die ganze App sperrbar.', web: 'In Safari über Content-Blocker möglich.' },
  reddit: { name: 'Reddit', allow: '–', block: 'Feed', native: 'Nur die ganze App sperrbar.', web: 'In Safari über Content-Blocker möglich.' },
  pinterest: { name: 'Pinterest', allow: '–', block: 'Endloser Feed', native: 'Nur die ganze App sperrbar.', web: 'In Safari über Content-Blocker möglich.' },
  x: { name: 'X', allow: '–', block: 'Feed', native: 'Nur die ganze App sperrbar.', web: 'In Safari über Content-Blocker möglich.' },
  threads: { name: 'Threads', allow: '–', block: 'Feed', native: 'Nur die ganze App sperrbar.', web: 'In Safari über Content-Blocker möglich.' },
};

function viewMore() {
  const m = ui.more, st = state.settings;
  if (m === 'blocks') {
    return `<button class="link" data-more="">‹ Zurück</button><h1>Sperren &amp; Grenzen</h1><p class="sub">Was wirklich geht – und was nicht.</p>
    <div class="card"><h3>Diese Web-App (PWA)</h3><p><span class="badge no">Keine Sperren</span></p><p class="small">Eine installierte Web-App darf andere Apps auf dem iPhone weder sperren noch überwachen. Sie bietet Fokus-Timer, Garten, Planer und Statistik – und deine Ablenkungsliste als bewusste Selbstverpflichtung.</p></div>
    <div class="card"><h3>Native iOS-App (Quellcode im Repository)</h3><p><span class="badge part">Teilweise</span></p><p class="small">Mit Apple Screen Time (FamilyControls, ManagedSettings, DeviceActivity) lassen sich ganze Apps und Web-Domains zeitgesteuert abschirmen – mit eigenem Sperrbildschirm. Funktionen <i>innerhalb</i> einer App (nur Reels, nur Shorts) kann iOS nicht trennen. Dafür braucht es ein bezahltes Apple-Developer-Konto (99 €/Jahr).</p></div>
    <div class="card"><h3>Safari</h3><p><span class="badge part">Teilweise</span></p><p class="small">Content-Blocker/Web-Extensions können in Safari einzelne Bereiche wie /reels oder /shorts blocken – aber nicht in den nativen Apps.</p></div>
    <h2>Meine Ablenkungsliste</h2><div class="card">${Object.entries(PLATFORMS).map(([k, p]) => `<div class="item"><div class="grow"><b>${p.name}</b><div class="muted small">Erlaubt bleibt: ${esc(p.allow)}<br>Ziel: ${esc(p.block)} pausieren</div><div class="muted small" style="margin-top:4px">Native App: ${esc(p.native)}<br>Safari: ${esc(p.web)}</div></div><button class="chip ${st.platforms[k] ? 'on' : ''}" data-plat="${k}" aria-pressed="${!!st.platforms[k]}">${st.platforms[k] ? 'Ja' : 'Nein'}</button></div>`).join('')}</div>
    <div class="card"><h3>Kurzbefehle-Idee (kostenlos, ohne Programmierung)</h3><p class="small">In der Kurzbefehle-App → Automation → „App“ → z. B. Instagram „wird geöffnet“ → Aktion „App öffnen: Luisa Focus“. Das ist eine sanfte Erinnerung, keine Sperre, und lässt sich jederzeit abschalten. Auf einem echten iPhone noch nicht von uns getestet.</p></div>`;
  }
  if (m === 'settings') {
    return `<button class="link" data-more="">‹ Zurück</button><h1>Einstellungen</h1>
    <div class="card"><label for="sn">Dein Name</label><input id="sn" data-set="name" value="${esc(st.name)}" maxlength="30">
    <label for="sg">Tagesziel (Minuten)</label><input id="sg" data-set="dailyGoalMin" type="number" inputmode="numeric" min="10" max="900" value="${st.dailyGoalMin}">
    <label>Design</label><div class="seg">${[['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([k, l]) => `<button aria-pressed="${st.theme === k}" data-theme="${k}">${l}</button>`).join('')}</div>
    <label for="pf">Pomodoro: Fokus / Pause (Min.)</label><div class="row"><input id="pf" data-pomo="focusMin" type="number" min="5" max="120" value="${st.pomodoro.focusMin}"><input data-pomo="breakMin" aria-label="Pausenlänge" type="number" min="1" max="60" value="${st.pomodoro.breakMin}"></div>
    <label for="sw">Strenger Fokus: Wartezeit beim vorzeitigen Beenden (Sek.)</label><input id="sw" data-set="strictWaitSec" type="number" min="5" max="120" value="${st.strictWaitSec}">
    <div class="row between" style="margin-top:12px"><span>Haptisches Feedback</span><button class="chip ${st.haptics ? 'on' : ''}" data-haptics aria-pressed="${st.haptics}">${st.haptics ? 'An' : 'Aus'}</button></div>
    ${'Notification' in window ? `<div class="row between" style="margin-top:8px"><span>Benachrichtigungen (nur während die App geöffnet ist)</span><button class="chip" data-notif>${Notification.permission === 'granted' ? 'Erlaubt' : 'Erlauben'}</button></div>` : ''}</div>
    <h2>Fächer &amp; Kategorien</h2><div class="card">${st.categories.map((c, i) => `<div class="item"><div class="grow">${esc(c)}</div><button class="x" data-delcat="${i}" aria-label="${esc(c)} löschen">✕</button></div>`).join('')}<form data-form="cat" class="row" style="margin-top:10px"><input name="text" placeholder="Neues Fach" required maxlength="40"><button class="btn small">+</button></form></div>
    <h2>Deine Daten</h2><div class="card"><p class="small">Alles bleibt auf diesem Gerät. Kein Konto, kein Tracking, keine Cloud.</p><button class="btn secondary" data-act="export">Daten exportieren (JSON)</button><div style="height:8px"></div><label class="btn secondary" style="margin:0">Daten importieren<input type="file" accept="application/json" data-import hidden></label><div style="height:8px"></div><button class="btn rose" data-act="wipe">Alle Daten löschen</button></div>`;
  }
  if (m === 'notes') return `<button class="link" data-more="">‹ Zurück</button><h1>Notizen</h1><p class="sub">Nur für dich, nur auf diesem Gerät.</p><textarea id="notes" aria-label="Notizen" placeholder="Gedanken, Ideen, Merksätze …">${esc(state.notes)}</textarea>`;
  if (m === 'about') return `<button class="link" data-more="">‹ Zurück</button><h1>Über Luisa Focus</h1><div class="card"><p>Ein persönliches Geschenk – gemacht für Luisa, ihren Weg zur Lehrerin und ihre Konzentration.</p><p class="small">Keine Werbung, keine Tracker, keine Konten, keine In-App-Käufe. Alle Daten bleiben lokal auf deinem Gerät. Die App funktioniert offline.</p><p class="small muted">Version 1.0.0 (Web-App)</p></div>`;
  return `<h1>Mehr</h1><p class="sub">Alles, was dir gehört.</p>
  <div class="card">${[['blocks', '🛡️', 'Sperren & Grenzen', 'Was technisch möglich ist'], ['notes', '📝', 'Notizen', 'Gedanken festhalten'], ['settings', '⚙️', 'Einstellungen', 'Name, Ziele, Fächer, Daten'], ['about', '♡', 'Über die App', 'Datenschutz & Version']].map(([k, ic, t, d]) => `<button class="item" style="width:100%;text-align:left" data-more="${k}"><div class="ach"><div class="ic">${ic}</div><div><b>${t}</b><div class="muted small">${d}</div></div></div></button>`).join('')}</div>`;
}

// ---------- Render ----------
const TABS = [['today', '🏠', 'Heute'], ['plan', '🗓️', 'Planer'], ['garden', '🌸', 'Garten'], ['stats', '📊', 'Statistik'], ['more', '☰', 'Mehr']];
function render() {
  applyTheme();
  const app = $('#app'), bar = $('#tabbar');
  const focusing = !!state.activeRun || !!ui.finished;
  bar.classList.toggle('hidden', focusing);
  bar.innerHTML = TABS.map(([k, ic, l]) => `<button data-tab="${k}" ${ui.tab === k ? 'aria-current="page"' : ''}><span aria-hidden="true">${ic}</span>${l}</button>`).join('');
  const views = { today: viewToday, plan: viewPlan, garden: viewGarden, stats: viewStats, more: viewMore };
  app.innerHTML = state.activeRun ? viewFocus() : ui.finished ? viewFinished() : views[ui.tab]();
  if (state.activeRun) tick();
  const notes = $('#notes'); if (notes) notes.addEventListener('input', () => { state.notes = notes.value; save(); });
}

// ---------- Aktionen ----------
function earlyEnd() {
  const run = state.activeRun, elapsed = Math.floor((Date.now() - run.start) / 60000);
  if (!run.strict) {
    openSheet(`<h2 style="margin-top:0">Wirklich beenden?</h2><p>Kein Problem, Luisa. Deine bisherigen <b>${elapsed} Minuten</b> zählen trotzdem.</p><button class="btn" data-act="sheet-close">Weiterlernen</button><div style="height:8px"></div><button class="btn secondary" data-act="end-now">Jetzt beenden</button>`);
    return;
  }
  let left = state.settings.strictWaitSec;
  openSheet(`<h2 style="margin-top:0">Strenger Fokus</h2><p>Du hast dir vorgenommen durchzuhalten. Atme einmal tief durch. Wenn du wirklich beenden möchtest, kannst du das gleich bestätigen.</p><p class="note" id="sw-t">Noch ${left} Sekunden …</p><button class="btn" data-act="sheet-close">Ich bleibe dran ♡</button><div style="height:8px"></div><button class="btn secondary" id="sw-b" disabled data-act="end-now">Trotzdem beenden</button><div style="height:14px"></div><button class="link small" data-act="end-now">Das ist ein Notfall – sofort beenden</button>`);
  const iv = setInterval(() => {
    const t = $('#sw-t'); if (!t) return clearInterval(iv);
    left--; if (left <= 0) { clearInterval(iv); t.textContent = 'Du entscheidest. Beenden ist jederzeit möglich.'; $('#sw-b').disabled = false; } else t.textContent = `Noch ${left} Sekunden …`;
  }, 1000);
}

function strictInfo(cont) {
  openSheet(`<h2 style="margin-top:0">Strenger Fokus – was gilt?</h2><ul><li>Vorzeitiges Beenden ist erschwert: kurze Wartezeit (${state.settings.strictWaitSec} Sek.) und eine zusätzliche Bestätigung.</li><li>Ein <b>Notfall-Knopf</b> beendet die Session jederzeit sofort.</li><li>Telefon, Notrufe, Nachrichten und andere Apps werden <b>nicht</b> beeinträchtigt – diese Web-App kann das technisch auch gar nicht.</li><li>Du behältst immer die volle Kontrolle über dein Gerät.</li></ul><button class="btn" data-act="strict-go">Verstanden, los geht’s</button><div style="height:8px"></div><button class="btn secondary" data-act="sheet-close">Abbrechen</button>`);
}

function socialPauseSheet() {
  const endAt = (h, plusDay = 0) => { const d = new Date(); d.setDate(d.getDate() + plusDay); d.setHours(h, 0, 0, 0); return d.getTime(); };
  const opts = [['Bis heute Abend', () => { let t = endAt(20); if (t < Date.now() + 600000) t = endAt(23); return t; }], ['Bis morgen früh', () => endAt(7, 1)], ['Während einer Vorlesung (90 Min.)', () => Date.now() + 90 * 60000], ['Ganzer Lerntag (bis 22 Uhr)', () => { let t = endAt(22); if (t < Date.now()) t = endAt(22, 1); return t; }]];
  window.__sp = opts;
  openSheet(`<h2 style="margin-top:0">Social-Pause</h2><p class="small muted">Eine Selbstverpflichtung: Die Web-App zeigt sie dir an, sperrt aber keine Apps.</p>${opts.map(([l], i) => `<button class="btn secondary" style="margin-bottom:8px" data-sp="${i}">${l}</button>`).join('')}<label for="spx">Bis zu einem Datum (z. B. Prüfungsphase)</label><input id="spx" type="datetime-local"><div style="height:10px"></div><button class="btn small" data-act="sp-custom">Übernehmen</button>`);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-tab],[data-dur],[data-cat],[data-mode],[data-toggle],[data-act],[data-plan],[data-task],[data-del],[data-more],[data-plat],[data-theme],[data-haptics],[data-notif],[data-delcat],[data-sp]');
  if (!el) return;
  const d = el.dataset, s = sel();
  if (d.act === 'sheet-close') return closeSheet();
  if (d.tab && !d.more && d.more !== '') { ui.tab = d.tab; if (d.tab === 'more') ui.more = null; ui.finished = null; haptic(8); return render(); }
  if (d.more !== undefined) { if (d.tab) ui.tab = d.tab; ui.more = d.more || null; return render(); }
  if (d.dur) { if (d.dur === 'custom') { s.custom = true; } else { s.custom = false; s.dur = +d.dur; } haptic(8); return render(); }
  if (d.cat !== undefined && el.matches('[data-cat]')) { s.cat = d.cat || null; return render(); }
  if (d.mode) { s.strict = d.mode === 'strict'; return render(); }
  if (d.toggle) { s[d.toggle] = !s[d.toggle]; return render(); }
  if (d.plan) { ui.plan = d.plan; return render(); }
  if (d.task) { const t = state.tasks.find((x) => x.id === d.task); t.done = !t.done; state.unlocked = C.unlockedAchievements(state, Date.now()); save(); return render(); }
  if (d.del) { const [k, id] = d.del.split(':'); state[k] = state[k].filter((x) => x.id !== id); save(); return render(); }
  if (d.plat) { state.settings.platforms[d.plat] = !state.settings.platforms[d.plat]; save(); return render(); }
  if (d.theme) { state.settings.theme = d.theme; save(); return render(); }
  if (el.matches('[data-haptics]')) { state.settings.haptics = !state.settings.haptics; save(); return render(); }
  if (el.matches('[data-notif]')) { Notification.requestPermission().then(render); return; }
  if (d.delcat !== undefined) { state.settings.categories.splice(+d.delcat, 1); save(); return render(); }
  if (d.sp !== undefined) { const o = window.__sp[+d.sp]; state.settings.socialPause = { until: o[1](), label: o[0] }; save(); closeSheet(); return render(); }
  switch (d.act) {
    case 'start': if (s.strict) return strictInfo(); if (!(s.dur >= 1 && s.dur <= 600)) return toast('Bitte eine Dauer zwischen 1 und 600 Minuten wählen.'); return startRun();
    case 'strict-go': closeSheet(); return startRun();
    case 'repeat': { const l = state.sessions[state.sessions.length - 1]; s.dur = l.plannedMin; s.cat = l.category; s.custom = !C.DURATIONS.includes(l.plannedMin); return startRun(); }
    case 'end-early': return earlyEnd();
    case 'end-now': closeSheet(); return endRun();
    case 'finish-ok': ui.finished = null; ui.tab = 'today'; return render();
    case 'pause-open': return socialPauseSheet();
    case 'pause-clear': state.settings.socialPause = null; save(); return render();
    case 'sp-custom': { const v = $('#spx').value; if (!v) return toast('Bitte Datum und Uhrzeit wählen.'); state.settings.socialPause = { until: new Date(v).getTime(), label: 'Eigener Zeitraum' }; save(); closeSheet(); return render(); }
    case 'export': { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); a.download = 'luisa-focus-daten.json'; a.click(); return; }
    case 'wipe': return openSheet(`<h2 style="margin-top:0">Alles löschen?</h2><p>Sessions, Garten, Aufgaben und Notizen werden unwiderruflich von diesem Gerät gelöscht.</p><button class="btn secondary" data-act="sheet-close">Abbrechen</button><div style="height:8px"></div><button class="btn rose" data-act="wipe-yes">Ja, alles löschen</button>`);
    case 'wipe-yes': localStorage.removeItem(KEY); state = C.defaultState(); ui.sel = null; closeSheet(); toast('Alle Daten wurden gelöscht.'); return render();
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  const fd = Object.fromEntries(new FormData(f)), text = (fd.text || '').trim(); if (!text) return;
  const id = 'i' + Date.now() + Math.random().toString(36).slice(2, 6);
  switch (f.dataset.form) {
    case 'task': state.tasks.push({ id, text, day: fd.day || null, done: false }); break;
    case 'exams': case 'deadlines': state[f.dataset.form].push({ id, text, ts: new Date(fd.date + 'T12:00').getTime() }); break;
    case 'cat': if (!state.settings.categories.includes(text)) state.settings.categories.push(text); break;
  }
  save(); render();
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'cd') { const v = Math.round(+t.value); if (v >= 1 && v <= 600) { sel().dur = v; } else toast('Bitte 1–600 Minuten.'); return; }
  if (t.dataset.set) { const v = t.type === 'number' ? Math.max(+t.min || 0, Math.min(+t.max || 9999, +t.value || 0)) : t.value.trim() || 'Luisa'; state.settings[t.dataset.set] = v; save(); return; }
  if (t.dataset.pomo) { state.settings.pomodoro[t.dataset.pomo] = Math.max(1, Math.round(+t.value) || 1); save(); return; }
  if (t.dataset.import !== undefined) {
    const file = t.files[0]; if (!file) return;
    file.text().then((txt) => { try { state = C.mergeState(JSON.parse(txt)); save(); toast('Daten importiert.'); render(); } catch { toast('Die Datei konnte nicht gelesen werden.'); } });
  }
});

// ---------- Start ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
// Lauf, der abgelaufen ist, während die App geschlossen war (auch nach Neustart), wird jetzt korrekt abgeschlossen.
if (state.activeRun && Date.now() >= state.activeRun.endAt) { endRun(Date.now()); } else render();
window.__luisa = { get state() { return state; } };

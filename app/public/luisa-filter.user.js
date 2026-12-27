// ==UserScript==
// @name         Isi Focus: ohne Reels & Shorts
// @namespace    luisa-focus
// @version      2.4.0
// @description  Sperrt Instagram Reels, YouTube Shorts und den TikTok-Feed. Nachrichten, Profile und Suche bleiben.
// @match        https://*.instagram.com/*
// @match        https://*.youtube.com/*
// @match        https://*.tiktok.com/*
// @run-at       document-start
// @noframes
// @updateURL    https://xenolz007.github.io/luisa-focus/app/luisa-filter.user.js
// @downloadURL  https://xenolz007.github.io/luisa-focus/app/luisa-filter.user.js
// ==/UserScript==
(function () {
/* Isi Focus – Filter für Instagram, YouTube und TikTok.
 * Läuft unverändert an zwei Stellen: im WebView der App und als Nutzerskript in Safari.
 * Liest keine Nachrichten, Eingaben oder Zugangsdaten. Prüft nur Adresse und Seitenstruktur. */

// Einheitlicher Pfad: entschlüsselt (Stück für Stück, ein kaputtes Stück verdeckt so keine Sperre), ohne doppelte und letzte Schrägstriche.
function luisaPfad(p) {
  return p.replace(/(%[0-9a-f]{2})+/gi, (t) => { try { return decodeURIComponent(t); } catch (e) { return t; } }).replace(/\/{2,}/g, '/').replace(/\/$/, '') || '/';
}
function luisaHost(h) { return h.toLowerCase().replace(/\.$/, '').replace(/^(www|m|music)\./, ''); }

// Entscheidet anhand der Adresse: null = erlaubt, sonst { service, reason }.
function luisaDecide(href, opts) {
  if (!opts || !opts.active) return null;
  let u;
  try { u = new URL(href); } catch (e) { return null; }
  const host = luisaHost(u.hostname), path = luisaPfad(u.pathname);

  if (host === 'instagram.com' || host === 'instagr.am') {
    if (/^\/((u|explore)\/)?(reels?|tv)(\/|$)/i.test(path)) return { service: 'instagram', reason: 'reels' };
    if (/^\/[^/]+\/reels?(\/|$)/i.test(path) && !/^\/(direct|accounts|explore|stories|p)\//i.test(path)) return { service: 'instagram', reason: 'reels' };
    return null;
  }
  // Facebook ist für die Anmeldung bei Instagram offen, seine Reels bleiben ebenfalls zu.
  if (host === 'fb.watch') return { service: 'instagram', reason: 'reels' };
  if (/(^|\.)facebook\.com$/.test(host)) return /^\/(reels?|watch|share\/[rv]|[^/]+\/(reels|videos))(\/|$)/i.test(path) ? { service: 'instagram', reason: 'reels' } : null;
  if (host === 'youtube.com' || host === 'youtu.be') {
    // Auch die Shorts-Seite eines Kanals und Shorts zu einem Ton.
    if (/^\/(@[^/]+\/|(c|channel|user|source)\/[^/]+\/)?shorts(\/|$)/i.test(path)) return { service: 'youtube', reason: 'shorts' };
    if (/^\/feed\/(trending|explore)/i.test(path)) return { service: 'youtube', reason: 'feed' };
    const id = host === 'youtu.be' ? path.slice(1) : /^\/watch(_popup)?$/i.test(path) ? u.searchParams.get('v') : (path.match(/^\/(?:embed|live|v|e|clip|watch)\/([\w-]+)/i) || [])[1];
    if (id && opts.focus && !opts.learnVideos && (opts.allowedVideos || []).indexOf(id) < 0) return { service: 'youtube', reason: 'video' };
    return null;
  }
  if (host === 'tiktok.com') {
    // Positivliste: alles, was kein Feed ist.
    const p = path.replace(/^\/[a-z]{2}(-[a-z]{2,4})*(?=\/|$)/i, '') || '/';
    // /t/… ist ein Kurzlink und /link/… der Weg nach draußen: Beide leiten nur weiter, das Ziel wird wieder geprüft.
    if (/^\/(t|link)\/./i.test(p)) return null;
    if (/^\/(login|signup|logout|inbox|messages|profile|search|setting|settings|legal|business|passport|about|community-guidelines)(\/|$)/i.test(p)) return null;
    if (/^\/@[^/]+$/.test(p)) return null;
    return { service: 'tiktok', reason: 'feed' };
  }
  return null;
}

function luisaInstall(initial) {
  if (window.__luisaFilter) { window.__luisaFilter.update(initial); return; }
  let opts = initial, last = '', blocked = null, overlay = null, style = null, grund = '', rest = null;
  const TEXT = {
    reels: ['Reels sind gesperrt', 'Nachrichten, Profile und Beiträge kannst du ganz normal nutzen.'],
    shorts: ['Shorts sind gesperrt', 'Über die Suche findest du weiterhin normale Videos.'],
    video: ['Während der Lernzeit gesperrt', 'Lernvideos kannst du in den Einstellungen freigeben.'],
    feed: ['Der Feed ist gesperrt', 'Profile und Suche bleiben offen.'],
  };
  const HOME = {
    instagram: ['Zu den Nachrichten', 'https://www.instagram.com/direct/inbox/'],
    youtube: ['Zur Suche', 'https://m.youtube.com/'],
    tiktok: ['Zur Suche', 'https://www.tiktok.com/search'],
  };
  const H = 'html[data-luisa]';
  const CSS = [
    // Instagram: Reels-Tab, Reels im Feed, Empfehlungsraster unter „Suche“
    H + ' a[href="/reels/"]', H + ' a[href^="/reels/?"]', H + ' a[href$="instagram.com/reels/"]', H + ' a[href*="applink.instagram.com"]',
    H + '[data-luisa="ig-feed"] article:has(a[href*="/reel/"])', H + '[data-luisa="ig-feed"] article:has(video)',
    H + '[data-luisa="ig-explore"] a[href*="/p/"]', H + '[data-luisa="ig-explore"] a[href*="/reel/"]', H + '[data-luisa="ig-explore"] video',
    // Ergebnisse zu Hashtag, Ort oder Stichwort: gesucht statt empfohlen, nur Reels und Videos bleiben weg
    H + '[data-luisa="ig-suche"] a[href*="/reel/"]', H + '[data-luisa="ig-suche"] video',
    H + '[data-luisa^="ig"]:not([data-luisa="ig-chat"]) a[href$="/reels/"]',
    // YouTube: Shorts überall, Startseiten-Feed, Vorschläge neben/unter Videos
    H + ' ytm-shorts-lockup-view-model', H + ' ytm-reel-shelf-renderer', H + ' ytd-reel-shelf-renderer', H + ' grid-shelf-view-model:has(a[href^="/shorts"])',
    H + ' ytm-pivot-bar-item-renderer:has(.pivot-shorts)', H + ' ytm-video-with-context-renderer:has(a[href^="/shorts"])',
    H + ' ytd-guide-entry-renderer:has(a[title="Shorts"])', H + ' ytd-mini-guide-entry-renderer:has(a[title="Shorts"])',
    H + '[data-luisa="yt-home"] ytm-rich-grid-renderer', H + '[data-luisa="yt-home"] ytd-rich-grid-renderer',
    H + '[data-luisa="yt-watch"] ytm-item-section-renderer[section-identifier="related-items"]',
    H + '[data-luisa="yt-watch"] ytm-single-column-watch-next-results-renderer ytm-video-with-context-renderer',
    H + '[data-luisa="yt-watch"] ytd-watch-next-secondary-results-renderer', H + ' .ytp-endscreen-content', H + ' .ytp-ce-element',
  ].map((s) => s + '{display:none!important}').join('\n');

  function kind() {
    if (!opts.active) return null;
    const h = luisaHost(location.hostname), p = luisaPfad(location.pathname).toLowerCase();
    if (h === 'instagram.com') return p === '/' ? 'ig-feed' : /^\/explore\/(tags\/|locations\/|search\/keyword)/.test(p) ? 'ig-suche' : /^\/explore(\/|$)/.test(p) ? 'ig-explore' : /^\/direct(\/|$)/.test(p) ? 'ig-chat' : 'ig';
    if (h === 'youtube.com') return p === '/' ? 'yt-home' : /^\/(watch|live\/.+)$/.test(p) ? 'yt-watch' : 'yt';
    if (h === 'tiktok.com') return 'tt';
    return null;
  }
  // Ein Reel kann auch unter der Adresse eines Beitrags (/p/…) stehen. Verrät die Seite es selbst, gilt die Sperre. Der Code muss zur Adresse passen, sonst sind die Angaben noch von der vorigen Seite.
  function reelAlsBeitrag() {
    if (!opts.active || luisaHost(location.hostname) !== 'instagram.com') return false;
    const id = (luisaPfad(location.pathname).match(/^\/(?:[^/]+\/)?p\/([\w-]+)/i) || [])[1];
    return !!id && [...document.querySelectorAll('link[rel="canonical"],meta[property="og:url"]')].some((n) => new RegExp('/reels?/' + id + '(/|\\?|$)', 'i').test(n.href || n.content || ''));
  }
  // Hält alles an und verlässt Vollbild und Bild-in-Bild, die sonst über dem Hinweis lägen.
  function pauseAll() {
    document.querySelectorAll('video,audio').forEach((v) => {
      try { v.pause(); } catch (e) {}
      try { if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen(); if (v.webkitPresentationMode === 'picture-in-picture') v.webkitSetPresentationMode('inline'); } catch (e) {}
    });
    try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (document.webkitFullscreenElement) document.webkitExitFullscreen(); } catch (e) {}
  }
  function el(tag, css, text) { const n = document.createElement(tag); n.style.cssText = css; if (text) n.textContent = text; return n; }
  function restzeit() {
    if (!rest) return;
    const m = opts.endAt ? Math.ceil((opts.endAt - Date.now()) / 60000) : 0, t = m > 0 ? 'Noch ' + m + ' Min. Lernzeit' : '';
    if (rest.textContent !== t) rest.textContent = t;
  }
  function show(b) {
    if (overlay && grund === b.service + b.reason) return; // gleicher Grund: Spruch nicht mitten im Lesen wechseln
    if (overlay) overlay.remove();
    grund = b.service + b.reason;
    const t = TEXT[b.reason], home = HOME[b.service], font = 'font-family:-apple-system,system-ui,sans-serif;';
    overlay = el('div', 'position:fixed;inset:0;z-index:2147483647;background:#FFF6F1;color:#3A2A35;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px;box-sizing:border-box;' + font);
    overlay.id = 'luisa-block';
    overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', t[0]);
    overlay.appendChild(el('div', 'font-size:24px;font-weight:700;margin-bottom:10px;', t[0]));
    const msgs = opts.messages || [];
    if (msgs.length) overlay.appendChild(el('div', 'font-size:17px;line-height:1.45;max-width:300px;margin-bottom:10px;', msgs[Math.floor(Math.random() * msgs.length)]));
    overlay.appendChild(el('div', 'font-size:15px;line-height:1.45;color:#75616E;max-width:300px;margin-bottom:24px;', t[1]));
    rest = el('div', 'font-size:15px;color:#75616E;margin-bottom:24px;');
    overlay.appendChild(rest); restzeit();
    const go = el('button', 'border:0;border-radius:22px;background:#C93F6D;color:#fff;font-size:17px;font-weight:600;padding:15px 26px;min-width:240px;' + font, home[0]);
    go.addEventListener('click', () => { location.replace(home[1]); /* „Zurück“ führt so nicht wieder in die Sperre */ });
    overlay.appendChild(go);
    overlay.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    document.documentElement.appendChild(overlay);
    try { go.focus({ preventScroll: true }); } catch (e) {} // nimmt der Seite dahinter Tastatur und Vorlesefunktion
  }
  function check(force) {
    const root = document.documentElement;
    if (!root) return;
    if (!style || !style.isConnected) { style = document.createElement('style'); style.textContent = CSS; root.appendChild(style); }
    const k = kind();
    if (k) { if (root.dataset.luisa !== k) root.dataset.luisa = k; } else if (root.dataset.luisa) delete root.dataset.luisa;
    const changed = location.href !== last;
    let b = changed || force ? luisaDecide(location.href, opts) : blocked;
    if (!b && reelAlsBeitrag()) b = { service: 'instagram', reason: 'reels' };
    if (changed || force || b !== blocked) {
      last = location.href;
      if (b) {
        const fresh = !blocked; blocked = b; show(b);
        if (fresh && window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'blocked', service: b.service, reason: b.reason }));
      } else { blocked = null; if (overlay) { overlay.remove(); overlay = null; } }
    }
    if (blocked) { pauseAll(); restzeit(); if (overlay && !overlay.isConnected) root.appendChild(overlay); }
  }
  ['pushState', 'replaceState'].forEach((n) => {
    const orig = history[n];
    history[n] = function () { const r = orig.apply(this, arguments); check(); return r; };
  });
  window.addEventListener('popstate', () => check());
  // „Zurück“ holt Seiten samt altem Stand aus dem Seitenspeicher: Die App schickt dann, was jetzt gilt.
  window.addEventListener('pageshow', (e) => { if (e.persisted && window.ReactNativeWebView) window.ReactNativeWebView.postMessage('{"type":"optionen"}'); });
  document.addEventListener('play', (e) => { if (blocked) { try { e.target.pause(); } catch (x) {} } }, true);
  // Verhindert das automatische nächste Video.
  // Werbung ausgenommen: Ihr Ende braucht der Player, um das eigentliche Video zu starten.
  window.addEventListener('ended', (e) => { if (e.target && e.target.closest && e.target.closest('.ad-showing,.ad-interrupting')) return; if (opts.active && /youtube\.com$/.test(location.hostname)) e.stopImmediatePropagation(); }, true);
  setInterval(check, 250); // Netz, falls die Seite ohne History-API umschaltet
  window.__luisaFilter = { update(o) { opts = o; check(true); }, state: () => blocked };
  check();
  // Gibt es die Seite noch gar nicht, sofort prüfen, sobald sie entsteht.
  if (!document.documentElement) { const o = new MutationObserver(() => { if (document.documentElement) { o.disconnect(); check(); } }); o.observe(document, { childList: true }); }
}


luisaInstall({"active":true,"focus":false,"learnVideos":true,"allowedVideos":[],"messages":["Isi, die Reels laufen dir nicht weg. Dein Traum wartet auf dich.","Kleine Schritte machen große Lehrerinnen.","Dein zukünftiges Ich wird dir dafür danken.","Noch ein bisschen Fokus, Isi. Du schaffst das!","Deine zukünftigen Schülerinnen und Schüler können sich auf dich freuen.","Instagram kann warten. Deine Ziele nicht.","Du musst nicht perfekt sein. Nur dranbleiben.","Heute Studentin, morgen Lieblingslehrerin.","Ein ruhiger Moment für dich und deine Gedanken.","Jede Minute, die du lernst, zahlt sich später aus.","Du bist klüger, als du manchmal denkst.","Atme tief durch – du bist genau da, wo du sein sollst.","Ein Kind wird sich eines Tages an dich erinnern. Lern für dieses Kind.","Fokus ist ein Muskel. Heute trainierst du ihn.","Du machst das wirklich gut, Isi.","Erst die Zeit für dich, dann der Rest der Welt.","Die besten Lehrerinnen haben auch mal angefangen. So wie du jetzt.","Ein Kapitel nach dem anderen.","Es muss nicht heute alles fertig werden. Nur der nächste Schritt.","Du lernst nicht für eine Note, sondern für Menschen, die dich brauchen werden."]});
})();

import type { Service } from './store';
// Neue Dienste: hier eintragen und in filter/engine.js eine Regel ergänzen.
export const SERVICES: { id: Service; name: string; icon: string; info: string; url: string; hosts: string[] }[] = [
  { id: 'instagram', name: 'Instagram', icon: 'logo-instagram', info: 'Ohne Reels und Empfehlungen', url: 'https://www.instagram.com/direct/inbox/', hosts: ['instagram.com', 'instagr.am', 'ig.me', 'fb.watch', 'facebook.com', 'fbsbx.com', 'meta.com'] },
  { id: 'youtube', name: 'YouTube', icon: 'logo-youtube', info: 'Ohne Shorts und Vorschläge', url: 'https://m.youtube.com/', hosts: ['youtube.com', 'youtu.be', 'google.com', 'google.de', 'google.at', 'google.ch'] },
  { id: 'tiktok', name: 'TikTok', icon: 'logo-tiktok', info: 'Nur Suche und Profile. Nachrichten bietet TikTok im mobilen Web oft nicht an.', url: 'https://www.tiktok.com/search', hosts: ['tiktok.com', 'tiktokv.com', 'tiktokcdn.com'] },
];
// Adressen mit Benutzerteil (https://instagram.com:x@fremd.de) passen bewusst nicht.
/** Weiterleitungen, über die Instagram und YouTube fremde Links öffnen. */
export const istWeiterleitung = (url: string) => /^https:\/\/(l\.(instagram|facebook)\.com\/|(www|m)\.youtube\.com\/redirect|www\.tiktok\.com\/link\/)/i.test(url);
export const hostAllowed = (url: string, hosts: string[]) => { const m = /^https:\/\/([\w.-]+)(?::\d+)?(?:[/?#]|$)/i.exec(url); return !!m && hosts.some((h) => m[1].toLowerCase() === h || m[1].toLowerCase().endsWith('.' + h)); };
/** Führt ein Link zu einem unserer Dienste, öffnet er dort mit Filter. In Safari oder der normalen App wären Reels und Shorts offen. */
export const dienstFuer = (url: string) => { const h = /^https?:\/\/([\w.-]+)(?::\d+)?(?:[/?#]|$)/i.exec(url)?.[1].toLowerCase(); return h ? SERVICES.find((x) => ({ instagram: ['instagram.com', 'instagr.am', 'ig.me'], youtube: ['youtube.com', 'youtu.be'], tiktok: ['tiktok.com'] })[x.id].some((d) => h === d || h.endsWith('.' + d))) : undefined; };
/** Startadresse des Filter-Browsers: ein Pfad oder eine ganze Adresse, aber nur auf den Seiten des Dienstes. */
export const startAdresse = (x: { url: string; hosts: string[] }, path?: string) => {
  const p = path && /^https%3A/i.test(path) ? decodeURIComponent(path) : path;
  return !p ? x.url : hostAllowed(p, x.hosts) ? p : /^\/(?!\/)/.test(p) ? new URL(x.url).origin + p : x.url;
};
/** App-Links und App-Store-Seiten, die nur in die normalen Apps führen. Zählt nur im Namen der Seite, nicht irgendwo in der Adresse. */
export const istAppWerbung = (url: string) => /^https?:\/\/([\w-]+\.)*(applink\.|apps\.apple\.com|onelink\.)/i.test(url);

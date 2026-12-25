import type { Service } from './store';
// Neue Dienste: hier eintragen und in filter/engine.js eine Regel ergänzen.
export const SERVICES: { id: Service; name: string; icon: string; info: string; url: string; hosts: string[] }[] = [
  { id: 'instagram', name: 'Instagram', icon: 'logo-instagram', info: 'Ohne Reels und Empfehlungen', url: 'https://www.instagram.com/direct/inbox/', hosts: ['instagram.com', 'facebook.com', 'fbsbx.com', 'meta.com'] },
  { id: 'youtube', name: 'YouTube', icon: 'logo-youtube', info: 'Ohne Shorts und Vorschläge', url: 'https://m.youtube.com/', hosts: ['youtube.com', 'youtu.be', 'google.com', 'google.de', 'google.at', 'google.ch'] },
  { id: 'tiktok', name: 'TikTok', icon: 'logo-tiktok', info: 'Nur Suche und Profile. Nachrichten bietet TikTok im mobilen Web oft nicht an.', url: 'https://www.tiktok.com/search', hosts: ['tiktok.com', 'tiktokv.com', 'tiktokcdn.com'] },
];
// Adressen mit Benutzerteil (https://instagram.com:x@fremd.de) passen bewusst nicht.
/** Weiterleitungen, über die Instagram und YouTube fremde Links öffnen. */
export const istWeiterleitung = (url: string) => /^https:\/\/(l\.(instagram|facebook)\.com\/|(www|m)\.youtube\.com\/redirect)/i.test(url);
export const hostAllowed = (url: string, hosts: string[]) => { const m = /^https:\/\/([\w.-]+)(?::\d+)?(?:[/?#]|$)/i.exec(url); return !!m && hosts.some((h) => m[1].toLowerCase() === h || m[1].toLowerCase().endsWith('.' + h)); };

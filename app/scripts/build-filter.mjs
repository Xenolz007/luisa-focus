// Erzeugt aus filter/engine.js den WebView-Text und das Safari-Nutzerskript.
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const src = readFileSync(new URL('filter/engine.js', root), 'utf8').replace(/\r\n/g, '\n').replace(/\nmodule\.exports[^\n]*\n/, '\n');
writeFileSync(new URL('src/lib/engineSource.ts', root), '// Automatisch erzeugt: npm run build:filter\nexport const ENGINE_SOURCE = ' + JSON.stringify(src) + ';\n');
const { MESSAGES, messageAt } = await import(new URL('src/lib/core.js', root));
const opts = { active: true, focus: false, learnVideos: true, allowedVideos: [], messages: MESSAGES.slice(0, 20).map((_, i) => messageAt(i)) };
writeFileSync(new URL('public/luisa-filter.user.js', root), `// ==UserScript==
// @name         Isi Focus: ohne Reels & Shorts
// @namespace    luisa-focus
// @version      2.2.0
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
${src}
luisaInstall(${JSON.stringify(opts)});
})();
`);
console.log('Filter erzeugt');

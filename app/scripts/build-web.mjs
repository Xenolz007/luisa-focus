// Web-Fassung für GitHub Pages: Expo-Export + PWA-Kopfzeilen + Offline-Dateiliste.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import subsetFont from 'subset-font';
import { packe } from './garten-offline.mjs';
const app = fileURLToPath(new URL('..', import.meta.url)), dist = join(app, 'dist'), site = process.env.SITE ?? join(app, '..', 'site'), out = join(site, 'app'); // SITE=Ordner baut woandershin
execSync('node scripts/build-filter.mjs && npx expo export --platform web --clear --output-dir dist', { cwd: app, stdio: 'inherit', env: { ...process.env, LUISA_WEB: '1' } });
const B = '/luisa-focus/app/';
// Ohne apple-mobile-web-app-status-bar-style: black-translucent ist veraltet, hat immer weiße Symbole, lässt ab iOS 26 unten eine Lücke und gilt erst nach neuem Hinzufügen zum Homescreen.
// Mit dem Standard nimmt die Statusleiste die Farbe der Seite an: ab iOS 26 von der festen Kante #rand, davor von theme-color. Farben wie bg in src/lib/theme.ts.
const [HELL, DUNKEL] = [...readFileSync(join(app, 'src/lib/theme.ts'), 'utf8').matchAll(/bg: '(#\w{6})'/g)].map((m) => m[1]);
const rand = `<meta name="color-scheme" content="light dark"><meta name="theme-color" content="${HELL}" media="(prefers-color-scheme: light)"><meta name="theme-color" content="${DUNKEL}" media="(prefers-color-scheme: dark)"><style>html,body,.rand{background-color:${HELL}}@media(prefers-color-scheme:dark){html,body,.rand{background-color:${DUNKEL}}}html,body{overscroll-behavior:none}.rand{position:fixed;top:0;left:0;right:0;height:16px;z-index:0}#root{position:relative;z-index:1}</style>`;
// Das Homescreen-Symbol startet index.html (start_url im Manifest). Die App-Navigation kennt nur den Ordner und zeigte sonst „Nicht gefunden“.
// Hier statt im Manifest gelöst, weil vorhandene Symbole ihre alte Startadresse behalten.
const start = `<script>/\\/index\\.html$/.test(location.pathname)&&history.replaceState(null,'',location.pathname.slice(0,-10)+location.search+location.hash)</script>`;
const head = rand + start + `<link rel="manifest" href="${B}manifest.webmanifest"><link rel="apple-touch-icon" href="${B}icons/apple-touch-icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Isi Focus"><meta name="robots" content="noindex"><script>navigator.serviceWorker&&navigator.serviceWorker.register('${B}sw.js').catch(function(){})</script><style>:focus-visible{outline:3px solid #C83D6B!important;outline-offset:2px}@media(prefers-color-scheme:dark){:focus-visible{outline-color:#FF9DBB!important}}a[aria-label="Zurück, back"]{min-width:44px;min-height:44px}</style></head>`;
const idx = join(dist, 'index.html');
const schriften = readdirSync(dist, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => /(Fredoka_\w+|Ionicons)\.\w+\.ttf$/.test(f)).map((f) => `<link rel="preload" as="font" type="font/ttf" crossorigin href="${B}${f}">`).join('');
const html = readFileSync(idx, 'utf8').replace('</head>', schriften + head).replace(/You need to enable JavaScript[^<]*/, 'Bitte aktiviere JavaScript, um Isi Focus zu nutzen.').replace('<div id="root">', '<div id="rand" class="rand" aria-hidden="true"></div><div id="root">').replace('<html lang="en"', '<html lang="de"').replace('initial-scale=1,', 'initial-scale=1, viewport-fit=cover,');
writeFileSync(idx, html);
// Symbolschrift auf die benutzten Symbole kürzen: jeder Text im Quellcode, der ein Symbolname ist, bleibt drin.
const zeichen = JSON.parse(readFileSync(join(app, 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json'), 'utf8'));
const code = readdirSync(join(app, 'src'), { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(join(app, 'src', f), 'utf8')).join('\n'), namen = [...new Set(code.match(/(?<=')[a-z][a-z0-9-]+(?=')|(?<=")[a-z][a-z0-9-]+(?=")/g))].filter((n) => zeichen[n]);
for (const f of readdirSync(dist, { recursive: true }).filter((f) => /Ionicons\.\w+\.ttf$/.test(f))) writeFileSync(join(dist, f), await subsetFont(readFileSync(join(dist, f)), namen.map((n) => String.fromCodePoint(zeichen[n])).join(''), { targetFormat: 'truetype' }));
console.log(`Symbolschrift: ${namen.length} Symbole`);
const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => './' + relative(dist, join(f.parentPath, f.name)).replaceAll('\\', '/')).filter((f) => !/sw\.js|metadata|\.map$|lerngarten\/offline\./.test(f) && (!/\.ttf$/.test(f) || /Ionicons|[Ff]redoka/.test(f)));
const bilder = files.filter((f) => f.startsWith('./lerngarten/bild/')), kern = files.filter((f) => !bilder.includes(f));
const hash = (l) => { const h = createHash('sha1'); for (const f of l) h.update(f).update(readFileSync(join(dist, f))); return h.digest('hex').slice(0, 10); };
writeFileSync(join(dist, 'sw.js'), `self.__FILES__=${JSON.stringify(['./', ...kern])};self.__BILDER__=${JSON.stringify(bilder)};self.__V__='${hash(kern)}';self.__VB__='${hash(bilder)}';\n` + readFileSync(join(dist, 'sw.js'), 'utf8'));
packe(join(dist, 'lerngarten')); // nach der Dateiliste: Der Browser braucht sie nicht, er hat die einzelnen Bilder
rmSync(out, { recursive: true, force: true }); cpSync(dist, out, { recursive: true });
writeFileSync(join(site, '404.html'), html); // Unterseiten direkt aufrufbar
console.log('Fertig: site/app');

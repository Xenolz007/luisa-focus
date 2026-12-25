// Web-Fassung für GitHub Pages: Expo-Export + PWA-Kopfzeilen + Offline-Dateiliste.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
const app = fileURLToPath(new URL('..', import.meta.url)), dist = join(app, 'dist'), out = join(app, '..', 'site', 'app');
execSync('node scripts/build-filter.mjs && npx expo export --platform web --output-dir dist', { cwd: app, stdio: 'inherit', env: { ...process.env, LUISA_WEB: '1' } });
const B = '/luisa-focus/app/';
const head = `<link rel="manifest" href="${B}manifest.webmanifest"><link rel="apple-touch-icon" href="${B}icons/apple-touch-icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Luisa Focus"><meta name="robots" content="noindex"><script>navigator.serviceWorker&&navigator.serviceWorker.register('${B}sw.js').catch(function(){})</script></head>`;
const idx = join(dist, 'index.html');
const html = readFileSync(idx, 'utf8').replace('</head>', head).replace('<html lang="en"', '<html lang="de"').replace('initial-scale=1,', 'initial-scale=1, viewport-fit=cover,');
writeFileSync(idx, html);
const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => './' + relative(dist, join(f.parentPath, f.name)).replaceAll('\\', '/')).filter((f) => !/sw\.js|metadata|\.map$/.test(f) && (!/\.ttf$/.test(f) || /Ionicons|[Ff]redoka/.test(f)));
const bilder = files.filter((f) => f.startsWith('./lerngarten/bild/')), kern = files.filter((f) => !bilder.includes(f));
const hash = (l) => { const h = createHash('sha1'); for (const f of l) h.update(f).update(readFileSync(join(dist, f))); return h.digest('hex').slice(0, 10); };
writeFileSync(join(dist, 'sw.js'), `self.__FILES__=${JSON.stringify(['./', ...kern])};self.__BILDER__=${JSON.stringify(bilder)};self.__V__='${hash(kern)}';self.__VB__='${hash(bilder)}';\n` + readFileSync(join(dist, 'sw.js'), 'utf8'));
rmSync(out, { recursive: true, force: true }); cpSync(dist, out, { recursive: true });
writeFileSync(join(app, '..', 'site', '404.html'), html); // Unterseiten direkt aufrufbar
console.log('Fertig: site/app');

// Veröffentlicht für die SDK-Version des Projekts: npm run publish:expo
// Zusätzlich für eine andere Expo-Go-Version (wird in einer Kopie gebaut): npm run publish:expo -- 59 expo@next
// Vorschau für den Simulator-Test, ohne die veröffentlichte Fassung zu ändern: VORSCHAU=1 npm run publish:expo
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
const app = fileURLToPath(new URL('..', import.meta.url)), [sdk, pkg] = process.argv.slice(2);
const vorschau = process.env.VORSCHAU === '1';
let cwd = app;
const run = (c) => execSync(c, { cwd, stdio: 'inherit', env: { ...process.env, EAS_NO_VCS: '1', EXPO_PUBLIC_GARTEN: vorschau ? 'http://localhost:8088/luisa-focus/app/lerngarten/index.html' : '' } });
run('node scripts/build-filter.mjs');
if (sdk) {
  if (!/^\d+$/.test(sdk) || !/^expo@[\w.~^-]+$/.test(pkg ?? '')) throw new Error('Aufruf: npm run publish:expo -- 59 expo@next');
  cwd = process.env.LUISA_COPY || mkdtempSync(join(tmpdir(), 'luisa-sdk-'));
  cpSync(app, cwd, { recursive: true, filter: (f) => !/^(node_modules|dist|\.expo)([\\/]|$)/.test(relative(app, f)) && !(relative(app, f) === 'package.json' && existsSync(join(cwd, 'node_modules'))) && !/package-lock/.test(f) });
  if (!existsSync(join(cwd, 'node_modules'))) { run(`npm i ${pkg} --no-audit --no-fund --legacy-peer-deps`); run('npx expo install --fix -- --legacy-peer-deps'); }
  const p = join(cwd, 'app.json'), j = JSON.parse(readFileSync(p, 'utf8')); j.expo.runtimeVersion = `exposdk:${sdk}.0.0`; writeFileSync(p, JSON.stringify(j, null, 2));
}
run('npx tsc --noEmit');
run(`npx eas-cli@latest update --channel ${vorschau ? 'vorschau' : 'main'} --environment ${vorschau ? 'preview' : 'production'} --platform ios --message "Isi Focus${sdk ? ' SDK ' + sdk : ''}" --clear-cache --non-interactive`);

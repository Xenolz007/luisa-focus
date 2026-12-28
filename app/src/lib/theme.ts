import { useColorScheme } from 'react-native';
const light = { dunkel: false, bg: '#FFF6F1', card: '#FFFFFF', soft: '#FFE6EC', ink: '#3A2A35', muted: '#75616E', accent: '#C83D6B', aus: '#9A8794', kante: '#9E2B53', onAccent: '#FFFFFF', line: '#F7DDE2', rose: '#B8335F', blatt: '#3F7F3A', wiese: '#DDF0C8', sonne: '#FFC94D', flieder: '#EADFFB' };
const dark: typeof light = { dunkel: true, bg: '#221823', card: '#2F2330', soft: '#46323F', ink: '#FFF1F3', muted: '#CDB6C4', accent: '#FF9DBB', aus: '#8A7482', kante: '#C96A8A', onAccent: '#3A1224', line: '#46343F', rose: '#FFB3C8', blatt: '#A6DB8A', wiese: '#2F4530', sonne: '#FFD978', flieder: '#43365A' };
export type Colors = typeof light;
export const useColors = () => (useColorScheme() === 'dark' ? dark : light);
export const GARTEN = '#5fa443'; // Rasen am Rand der Gartenkarte
/** Derselbe Rasen bei Dunkelheit (0 bis 1), gefärbt wie in zeichne() in public/lerngarten/garten.js. */
export const rasen = (nacht: number) => '#' + [[95, 150], [164, 128], [67, 62]].map(([f, ab]) => Math.round(f * (1 - ab / 255 * nacht)).toString(16).padStart(2, '0')).join('');
/** Farbe unter dem Schleier eines Dialogs (45 % Schwarz). */
export const gedimmt = (hex: string) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.55).toString(16).padStart(2, '0')).join('');
export const F = { n: 'Fredoka_400Regular', m: 'Fredoka_500Medium', b: 'Fredoka_600SemiBold' };

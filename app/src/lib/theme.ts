import { useColorScheme } from 'react-native';
const light = { bg: '#FFF6F1', card: '#FFFFFF', soft: '#FFE6EC', ink: '#3A2A35', muted: '#75616E', accent: '#C83D6B', aus: '#9A8794', kante: '#9E2B53', onAccent: '#FFFFFF', line: '#F7DDE2', rose: '#B8335F', blatt: '#3F7F3A', wiese: '#DDF0C8', sonne: '#FFC94D', flieder: '#EADFFB' };
const dark: typeof light = { bg: '#221823', card: '#2F2330', soft: '#46323F', ink: '#FFF1F3', muted: '#CDB6C4', accent: '#FF9DBB', aus: '#8A7482', kante: '#C96A8A', onAccent: '#3A1224', line: '#46343F', rose: '#FFB3C8', blatt: '#A6DB8A', wiese: '#2F4530', sonne: '#FFD978', flieder: '#43365A' };
export type Colors = typeof light;
export const useColors = () => (useColorScheme() === 'dark' ? dark : light);
export const F = { n: 'Fredoka_400Regular', m: 'Fredoka_500Medium', b: 'Fredoka_600SemiBold' };

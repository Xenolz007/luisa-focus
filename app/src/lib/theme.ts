import { useColorScheme } from 'react-native';
const light = { bg: '#FAF7F2', card: '#FFFFFF', soft: '#EFE8DE', ink: '#34343A', muted: '#66666E', accent: '#5E7059', onAccent: '#FFFFFF', line: '#E6DFD5', rose: '#9A4F62' };
const dark: typeof light = { bg: '#1C1C20', card: '#27272C', soft: '#35353B', ink: '#F3EEE8', muted: '#B2B0B8', accent: '#A8B5A2', onAccent: '#1C1C20', line: '#3A3A41', rose: '#EBC1CA' };
export type Colors = typeof light;
export const useColors = () => (useColorScheme() === 'dark' ? dark : light);

import { Fredoka_400Regular } from '@expo-google-fonts/fredoka/400Regular';
import { Fredoka_500Medium } from '@expo-google-fonts/fredoka/500Medium';
import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import { useMemo } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { Rand } from '../lib/rand';
import { StoreProvider } from '../lib/store';
import { F, GARTEN, useColors } from '../lib/theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function Layout() {
  const c = useColors(), garten = usePathname() === '/garten';
  const thema = useMemo(() => { const t = c.dunkel ? DarkTheme : DefaultTheme; return { ...t, colors: { ...t.colors, primary: c.accent, background: c.bg, card: c.bg, text: c.ink, border: c.bg } }; }, [c]); // sonst scheinen beim Seitenwechsel die grauen Grundfarben durch
  const [ok, fehler] = useFonts({ Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold });
  if (!ok && !fehler) return <View style={{ flex: 1, backgroundColor: c.bg }} />; // sonst blitzt es beim Öffnen weiß
  return <SafeAreaProvider><StoreProvider><StatusBar style="auto" /><Rand farbe={garten ? GARTEN : c.bg} />
    <ThemeProvider value={thema}><Stack screenOptions={{ headerStyle: { backgroundColor: c.bg }, headerTintColor: c.accent, headerTitleStyle: { color: c.ink, fontFamily: F.m }, headerShadowVisible: false, headerBackTitle: 'Zurück', contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Isi Focus' }} />
      <Stack.Screen name="settings" options={{ title: 'Einstellungen' }} />
      <Stack.Screen name="+not-found" options={{ title: 'Nicht gefunden' }} />
      <Stack.Screen name="setup" options={{ title: 'Apps sperren' }} />
      <Stack.Screen name="browser/[service]" options={{ headerShown: false, gestureEnabled: false }} />
    </Stack></ThemeProvider></StoreProvider></SafeAreaProvider>;
}

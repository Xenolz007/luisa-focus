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
import { useNacht } from '../lib/gartenstand';
import { F, rasen, useColors } from '../lib/theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

// Eigenes Bauteil: Wird es im Garten dunkler, zeichnet sich nur die Leiste neu, nicht die ganze App.
function Leiste() { const c = useColors(), garten = usePathname() === '/garten', nacht = useNacht(); return <Rand farbe={garten ? rasen(nacht) : c.bg} />; }

export default function Layout() {
  const c = useColors();
  const thema = useMemo(() => { const t = c.dunkel ? DarkTheme : DefaultTheme; return { ...t, colors: { ...t.colors, primary: c.accent, background: c.bg, card: c.bg, text: c.ink, border: c.bg } }; }, [c]); // sonst scheinen beim Seitenwechsel die grauen Grundfarben durch
  const [ok, fehler] = useFonts({ Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold });
  if (!ok && !fehler) return <View style={{ flex: 1, backgroundColor: c.bg }} />; // sonst blitzt es beim Öffnen weiß
  return <SafeAreaProvider><StoreProvider><StatusBar style="auto" /><Leiste />
    <ThemeProvider value={thema}><Stack screenOptions={{ headerStyle: { backgroundColor: c.bg }, headerTintColor: c.accent, headerTitleStyle: { color: c.ink, fontFamily: F.m }, headerShadowVisible: false, headerBackTitle: 'Zurück', contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Isi Focus' }} />
      <Stack.Screen name="settings" options={{ title: 'Einstellungen' }} />
      <Stack.Screen name="+not-found" options={{ title: 'Nicht gefunden' }} />
      <Stack.Screen name="setup" options={{ title: 'Apps sperren' }} />
      <Stack.Screen name="browser/[service]" options={{ headerShown: false, gestureEnabled: false }} />
    </Stack></ThemeProvider></StoreProvider></SafeAreaProvider>;
}

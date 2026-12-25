import { Fredoka_400Regular } from '@expo-google-fonts/fredoka/400Regular';
import { Fredoka_500Medium } from '@expo-google-fonts/fredoka/500Medium';
import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '../lib/store';
import { F, useColors } from '../lib/theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function Layout() {
  const c = useColors();
  const [ok, fehler] = useFonts({ Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold });
  if (!ok && !fehler) return null;
  return <SafeAreaProvider><StoreProvider><StatusBar style="auto" />
    <Stack screenOptions={{ headerStyle: { backgroundColor: c.bg }, headerTintColor: c.accent, headerTitleStyle: { color: c.ink, fontFamily: F.m }, headerShadowVisible: false, headerBackTitle: 'Zurück', contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Isi Focus' }} />
      <Stack.Screen name="settings" options={{ title: 'Einstellungen' }} />
      <Stack.Screen name="+not-found" options={{ title: 'Nicht gefunden' }} />
      <Stack.Screen name="setup" options={{ title: 'Apps sperren' }} />
      <Stack.Screen name="browser/[service]" options={{ headerShown: false, gestureEnabled: false }} />
    </Stack></StoreProvider></SafeAreaProvider>;
}

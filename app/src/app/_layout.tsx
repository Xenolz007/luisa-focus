import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '../lib/store';
import { useColors } from '../lib/theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function Layout() {
  const c = useColors();
  return <SafeAreaProvider><StoreProvider><StatusBar style="auto" />
    <Stack screenOptions={{ headerStyle: { backgroundColor: c.bg }, headerTintColor: c.accent, headerTitleStyle: { color: c.ink }, headerShadowVisible: false, headerBackTitle: 'Zurück', contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Luisa Focus' }} />
      <Stack.Screen name="settings" options={{ title: 'Einstellungen' }} />
      <Stack.Screen name="setup" options={{ title: 'Apps sperren' }} />
      <Stack.Screen name="browser/[service]" options={{ headerShown: false, gestureEnabled: false }} />
    </Stack></StoreProvider></SafeAreaProvider>;
}

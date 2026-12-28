import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { F, useColors } from '../../lib/theme';

export default function TabLayout() {
  const c = useColors();
  const { bottom } = useSafeAreaInsets();
  const icon = (name: ComponentProps<typeof Ionicons>['name']) => ({ color, size }: { color: any; size: number }) => <Ionicons name={name} color={color} size={size} />;
  return <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg }, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.muted, tabBarLabelStyle: { fontFamily: F.m, fontSize: 11.5 }, tabBarAllowFontScaling: false, tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.line, ...(Platform.OS === 'web' ? { height: 56 + bottom, paddingBottom: 4 + bottom } : null) } }}>
    <Tabs.Screen name="index" options={{ title: 'Lernen', tabBarIcon: icon('timer-outline') }} />
    <Tabs.Screen name="social" options={{ title: 'Social', tabBarIcon: icon('chatbubble-outline') }} />
    <Tabs.Screen name="garten" options={{ title: 'Garten', tabBarIcon: icon('flower-outline') }} />
    <Tabs.Screen name="plan" options={{ title: 'Planer', tabBarIcon: icon('calendar-outline') }} />
    <Tabs.Screen name="progress" options={{ title: 'Erfolge', tabBarIcon: icon('trophy-outline') }} />
  </Tabs>;
}

import { useMemo, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { tap } from './store';
import { useColors, type Colors } from './theme';

export const make = (c: Colors) => StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  card: { backgroundColor: c.card, borderRadius: 18, padding: 16, gap: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { backgroundColor: c.bg, color: c.ink, borderRadius: 12, borderWidth: 1, borderColor: c.line, paddingHorizontal: 14, minHeight: 46, fontSize: 16 },
});
export function useUI() { const c = useColors(); const s = useMemo(() => make(c), [c]); return { c, s }; }

type V = 'title' | 'head' | 'body' | 'muted' | 'big';
export function T({ v = 'body', style, ...p }: TextProps & { v?: V }) {
  const c = useColors();
  const m = { title: { fontSize: 28, fontWeight: '700' }, head: { fontSize: 17, fontWeight: '600' }, body: { fontSize: 16, lineHeight: 23 }, muted: { fontSize: 14, lineHeight: 20, color: c.muted }, big: { fontSize: 19, fontWeight: '700' } } as const;
  return <Text accessibilityRole={v === 'title' || v === 'head' ? 'header' : undefined} {...p} style={[{ color: c.ink }, m[v], style]} />;
}
export function Page({ children, edges = ['top'] as const }: { children: ReactNode; edges?: readonly ('top' | 'bottom')[] }) {
  const { c, s } = useUI();
  return <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: c.bg }}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>{children}</ScrollView></SafeAreaView>;
}
export function Card({ children }: { children: ReactNode }) { const { s } = useUI(); return <View style={s.card}>{children}</View>; }
export function Btn({ title, onPress, kind = 'main', disabled }: { title: string; onPress: () => void; kind?: 'main' | 'soft' | 'plain'; disabled?: boolean }) {
  const { c } = useUI();
  const bg = kind === 'main' ? c.accent : kind === 'soft' ? c.soft : 'transparent';
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={() => { tap(); onPress(); }}
    style={({ pressed }) => ({ backgroundColor: bg, borderRadius: 14, minHeight: kind === 'plain' ? 44 : 52, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : pressed ? 0.75 : 1 })}>
    <Text style={{ color: kind === 'main' ? c.onAccent : kind === 'soft' ? c.ink : c.accent, fontSize: 17, fontWeight: '600', textAlign: 'center' }}>{title}</Text></Pressable>;
}
export function Chip({ label, on, onPress, disabled }: { label: string; on: boolean; onPress: () => void; disabled?: boolean }) {
  const { c } = useUI();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: on, disabled: !!disabled }} disabled={disabled} onPress={() => { tap(); onPress(); }}
    style={{ backgroundColor: on ? c.accent : c.soft, borderRadius: 999, minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}>
    <Text style={{ color: on ? c.onAccent : c.ink, fontSize: 15, fontWeight: '500' }}>{label}</Text></Pressable>;
}
export function Field(p: TextInputProps) { const { c, s } = useUI(); return <TextInput placeholderTextColor={c.muted} {...p} style={[s.input, p.style]} />; }
export function Bar({ value }: { value: number }) { const { c } = useUI(); return <View style={{ height: 8, borderRadius: 8, backgroundColor: c.soft, overflow: 'hidden' }}><View style={{ height: 8, borderRadius: 8, width: `${Math.round(Math.min(1, value) * 100)}%`, backgroundColor: c.accent }} /></View>; }

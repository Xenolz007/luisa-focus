import { type ComponentRef, type ReactNode, type Ref } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, useWindowDimensions, View, type ImageStyle, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { tap, useStore } from './store';
import { F, useColors, type Colors } from './theme';

export const make = (c: Colors) => StyleSheet.create({
  page: { padding: 16, paddingTop: 12, paddingBottom: 28, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  card: { backgroundColor: c.card, borderRadius: 26, padding: 16, gap: 12, borderWidth: 1, borderBottomWidth: 3, borderColor: c.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { backgroundColor: c.bg, color: c.ink, borderRadius: 18, borderWidth: 1, borderColor: c.line, paddingHorizontal: 16, minHeight: 48, fontSize: 16, fontFamily: F.n },
});
// Einmal je Farbwelt, nicht je Baustein: Lange Listen legten sonst Hunderte gleicher Vorlagen an.
const vorlagen = new Map<object, ReturnType<typeof make>>();
export function useUI() { const c = useColors(); let s = vorlagen.get(c); if (!s) vorlagen.set(c, (s = make(c))); return { c, s }; }

// Bilder aus kunst/packen.py, ausgetauscht wird nur dort
export const DEKO = {
  rose: require('../../assets/deko/rose.png'), orchidee: require('../../assets/deko/orchidee.png'), sonnenblume: require('../../assets/deko/sonnenblume.png'), tulpen: require('../../assets/deko/tulpen.png'), gaensebluemchen: require('../../assets/deko/gaensebluemchen.png'), lavendel: require('../../assets/deko/lavendel.png'), keimling: require('../../assets/deko/keimling.png'),
  katze: require('../../assets/deko/katze.png'), katze2: require('../../assets/deko/katze2.png'), garfield: require('../../assets/deko/garfield.png'), schlaf: require('../../assets/deko/schlaf.png'), taube: require('../../assets/deko/taube.png'), taubegrau: require('../../assets/deko/taubegrau.png'), taubenhaus: require('../../assets/deko/taubenhaus.png'), kirschbaum: require('../../assets/deko/kirschbaum.png'), bogen: require('../../assets/deko/bogen.png'), pavillon: require('../../assets/deko/pavillon.png'), vogel: require('../../assets/deko/vogel.png'),
};
export type Deko = keyof typeof DEKO;
export const BLUME: Record<string, { bild: Deko; name: string }> = { r: { bild: 'rose', name: 'Rote Rose' }, o: { bild: 'orchidee', name: 'Orchidee' }, s: { bild: 'sonnenblume', name: 'Sonnenblume' }, t: { bild: 'tulpen', name: 'Tulpen' }, g: { bild: 'gaensebluemchen', name: 'Gänseblümchen' }, l: { bild: 'lavendel', name: 'Lavendel' } };
export function Bild({ name, size, style }: { name: Deko; size: number; style?: StyleProp<ImageStyle> }) { return <Image source={DEKO[name]} resizeMode="contain" accessible={false} aria-hidden style={[{ width: size, height: size }, style]} />; }

type V = 'title' | 'head' | 'body' | 'muted' | 'big';
export function T({ v = 'body', style, ...p }: TextProps & { v?: V }) {
  const c = useColors();
  const m = { title: { fontSize: 27, lineHeight: 33, fontFamily: F.b }, head: { fontSize: 19, lineHeight: 25, fontFamily: F.m }, body: { fontSize: 16, lineHeight: 23, fontFamily: F.n }, muted: { fontSize: 14.5, lineHeight: 20, color: c.muted, fontFamily: F.n }, big: { fontSize: 21, fontFamily: F.b } } as const;
  return <Text accessibilityRole={v === 'title' || v === 'head' ? 'header' : undefined} {...p} style={[{ color: c.ink }, m[v], style]} />;
}
/** lesen: Seite ohne Bedienelemente; im Web lässt sie sich dann mit der Tastatur scrollen. */
export function Page({ children, edges = ['top'] as const, lesen }: { children: ReactNode; edges?: readonly ('top' | 'bottom')[]; lesen?: boolean }) {
  const { c, s } = useUI(), { speicherFehler } = useStore(), unten = useSafeAreaInsets().bottom, bisUnten = edges.includes('bottom'); // ohne Reiter: Der Inhalt läuft hinter den Home-Balken, nur das Ende hält Abstand
  return <SafeAreaView edges={edges.filter((e) => e !== 'bottom')} style={{ flex: 1, backgroundColor: c.bg }}><ScrollView {...(lesen && Platform.OS === 'web' ? { tabIndex: 0 } : null)} contentContainerStyle={[s.page, bisUnten && { paddingBottom: 28 + unten }]} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>{speicherFehler && <Card><T accessibilityLiveRegion="polite" style={{ color: c.rose }}>{speicherFehler === 'lesen' ? 'Deine Daten lassen sich gerade nicht lesen oder sichern. Damit nichts verloren geht, wird nichts überschrieben. Schaffe Speicherplatz und lass die App offen. Hilft das nicht, öffne sie neu.' : 'Gerade lässt sich nichts speichern. Schaffe Speicherplatz und lass die App offen, sie versucht es weiter.'}</T></Card>}{children}</ScrollView></SafeAreaView>;
}
/** Bunter Seitenkopf: Wiese mit Figuren, die über den Rand schauen. */
export function Kopf({ title, text, bilder, farbe }: { title: string; text?: string; bilder: [Deko, number][]; farbe?: string }) {
  const { c } = useUI(), k = useWindowDimensions().width < 350 ? 0.72 : 1; // schmale Geräte: Überschrift bleibt in einer Zeile
  return <View style={{ backgroundColor: farbe ?? c.wiese, borderRadius: 26, minHeight: 116, paddingVertical: 12, paddingLeft: 18, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    <View style={{ flex: 1, gap: 4 }}><T v="title" maxFontSizeMultiplier={1.3}>{title}</T>{!!text && <T>{text}</T>}</View>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>{bilder.map(([b, n], i) => <Bild key={b} name={b} size={n * k} style={{ marginLeft: i ? -n * k * 0.3 : 0 }} />)}</View>
  </View>;
}
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) { const { s } = useUI(); return <View style={[s.card, style]}>{children}</View>; }
export function Btn({ title, onPress, kind = 'main', disabled }: { title: string; onPress: () => void; kind?: 'main' | 'soft' | 'plain'; disabled?: boolean }) {
  const { c } = useUI();
  const bg = kind === 'main' ? c.accent : kind === 'soft' ? c.soft : 'transparent', dick = kind === 'plain' ? 0 : 4;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={() => { tap(); onPress(); }}
    style={({ pressed }) => ({ backgroundColor: bg, borderRadius: 18, minHeight: kind === 'plain' ? 44 : 52, paddingHorizontal: 18, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1, borderBottomWidth: pressed ? 0 : dick, marginTop: pressed ? dick : 0, borderColor: kind === 'main' ? c.kante : c.line })}>
    <Text style={{ color: kind === 'main' ? c.onAccent : kind === 'soft' ? c.ink : c.accent, fontSize: 18, fontFamily: F.m, textAlign: 'center' }}>{title}</Text></Pressable>;
}
export function Chip({ label, on, onPress, disabled }: { label: string; on: boolean; onPress: () => void; disabled?: boolean }) {
  const { c } = useUI();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: on, disabled: !!disabled }} {...(Platform.OS === 'web' ? { 'aria-pressed': on } : null)} disabled={disabled} onPress={() => { tap(); onPress(); }}
    style={{ backgroundColor: on ? c.accent : c.soft, borderRadius: 999, minHeight: 44, minWidth: 44, maxWidth: '100%', paddingHorizontal: 10, paddingVertical: 6, justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}>
    <Text style={{ color: on ? c.onAccent : c.ink, fontSize: 15, fontFamily: F.m }}>{label}</Text></Pressable>;
}
export function Schalter({ label, wert, on, disabled }: { label: string; wert: boolean; on: (v: boolean) => void; disabled?: boolean }) { const { c } = useUI(); return <Switch accessibilityLabel={label} disabled={disabled} value={wert} onValueChange={on} trackColor={{ true: c.accent, false: c.aus }} style={Platform.OS === 'web' ? { height: 26 } : undefined} />; }
/** Kreuz zum Entfernen, mit voller Tippfläche von 44 Punkten. */
export function Weg({ label, on }: { label: string; on: () => void }) { const { c } = useUI(); return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={on} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -12 }}><Ionicons name="close" size={20} color={c.muted} /></Pressable>; }
export function Field(p: TextInputProps & { ref?: Ref<ComponentRef<typeof TextInput>> }) { const { c, s } = useUI(); return <TextInput placeholderTextColor={c.muted} {...p} style={[s.input, p.style]} />; }
export function Bar({ value, farbe }: { value: number; farbe?: string }) { const { c } = useUI(); return <View style={{ height: 14, borderRadius: 14, backgroundColor: c.soft, overflow: 'hidden' }}><View style={{ height: 14, borderRadius: 14, width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, backgroundColor: farbe ?? c.accent }} /></View>; }

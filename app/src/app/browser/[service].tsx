import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as C from '../../lib/core.js';
import { ENGINE_SOURCE } from '../../lib/engineSource';
import { dienstFuer, hostAllowed, istAppWerbung, istWeiterleitung, SERVICES, startAdresse } from '../../lib/services';
import { useSekunde, useStore } from '../../lib/store';
import { Btn, T, useUI } from '../../lib/ui';

export default function Browser() {
  const { service, path } = useLocalSearchParams<{ service: string; path?: string }>();
  const x = SERVICES.find((e) => e.id === service) ?? SERVICES[0];
  // Optionaler Start per Link, z. B. aus einem Kurzbefehl oder einem anderen Dienst. Bleibt immer auf den Seiten des Dienstes.
  const uri = startAdresse(x, path);
  const { state, update } = useStore(), now = useSekunde();
  const { c, s } = useUI();
  const ref = useRef<WebView<{}>>(null);
  const absturz = useRef(0), raus = useRef(false); // letzter Aufruf war eine Weiterleitung nach draußen
  const [back, setBack] = useState(false);
  const [httpError, setHttpError] = useState(0);
  const run = state.activeRun, st = state.settings;
  const endAt = run?.endAt ?? 0;
  const opts = useMemo(() => JSON.stringify({ active: st.blockWhen === 'always' || endAt > 0, focus: endAt > 0, learnVideos: st.allowLearningVideos, allowedVideos: st.allowedVideos, endAt, messages: C.MESSAGES.map((_, i) => C.messageAt(i, st.name)) }).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ''), [st.blockWhen, st.allowLearningVideos, st.allowedVideos, st.name, endAt]);
  // Startet vor dem Laden jeder Seite, also bevor ein Reel spielen kann.
  const script = `(function(){${ENGINE_SOURCE}\nluisaInstall(${opts});})();true;`;
  const auffrischen = () => ref.current?.injectJavaScript(`window.__luisaFilter&&window.__luisaFilter.update(${opts});true;`);
  useEffect(auffrischen, [opts]);
  const btn = (icon: 'close' | 'chevron-back' | 'refresh', label: string, on: () => void, off = false) => <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={on} hitSlop={8} style={{ padding: 8, opacity: off ? 0.3 : 1 }}><Ionicons name={icon} size={24} color={c.ink} /></Pressable>;
  return <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: c.bg }}>
    <View style={[s.row, { paddingHorizontal: 10, minHeight: 48 }]}>
      {btn('close', 'Schließen', () => (router.canGoBack() ? router.back() : router.replace('/social')))}
      {btn('chevron-back', 'Eine Seite zurück', () => ref.current?.goBack(), !back)}
      {btn('refresh', 'Neu laden', () => ref.current?.reload())}
      <View style={{ flex: 1, paddingLeft: 4 }}><T v="head">{x.name}</T><T v="muted">{Platform.OS === 'web' ? 'Im Browser' : run ? `Noch ${C.formatClock(C.runRemaining(run as any, now))}` : st.blockWhen === 'always' ? 'Filter aktiv' : 'Filter nur beim Lernen aktiv'}</T></View>
    </View>
    {Platform.OS === 'web' ? <T style={{ padding: 20 }}>Nur in der iPhone-App verfügbar.</T> : <WebView<{}> ref={ref} source={{ uri }} style={{ flex: 1, backgroundColor: c.bg }}
      injectedJavaScriptBeforeContentLoaded={script} injectedJavaScript={script}
      onMessage={(e) => { try { const m = JSON.parse(e.nativeEvent.data); if (m?.type === 'optionen') auffrischen(); if (m?.type === 'blocked') update((p) => ({ ...p, blockedCount: p.blockedCount + 1 })); } catch {} }}
      onNavigationStateChange={(n) => setBack(n.canGoBack)}
      onLoadStart={() => setHttpError(0)}
      onHttpError={(e) => { const n = e.nativeEvent.statusCode; if (n !== 404 && n !== 410) setHttpError(n); /* gelöschte Seiten erklärt der Dienst selbst */ }}
      onContentProcessDidTerminate={() => { const t = Date.now(), wieder = t - absturz.current < 15000; absturz.current = t; if (wieder) setHttpError(-1); else ref.current?.reload(); }}
      originWhitelist={['*']} // sonst reicht WebView fremde App-Links (instagram://) selbst weiter, bevor die Prüfung unten greift
      onShouldStartLoadWithRequest={(r) => {
        if (r.url === 'about:blank' || r.isTopFrame === false) return true;
        const vorher = raus.current; raus.current = istWeiterleitung(r.url);
        if (hostAllowed(r.url, x.hosts)) return true;
        if (/^(mailto|tel):/i.test(r.url)) { if (r.navigationType === 'click') Linking.openURL(r.url).catch(() => {}); return false; }
        // Unverschlüsselte Links auf denselben Dienst bleiben hier beim Filter, statt nach Safari zu wandern.
        const sicher = r.url.replace(/^http:/i, 'https:'); if (hostAllowed(sicher, x.hosts)) { ref.current?.injectJavaScript(`location.href=${JSON.stringify(sicher).replace(/</g, '\\u003c')};true;`); return false; }
        // Fremde Links in Safari öffnen; App-Links (instagram://) werden bewusst ignoriert. Links zu einem anderen Dienst behalten den Filter.
        if (/^https?:\/\//i.test(r.url) && (r.navigationType === 'click' || vorher) && !istAppWerbung(r.url)) { const d = dienstFuer(sicher); if (d) router.push({ pathname: '/browser/[service]', params: { service: d.id, path: encodeURIComponent(sicher) } }); else Linking.openURL(r.url).catch(() => {}); }
        return false;
      }}
      setSupportMultipleWindows={false} sharedCookiesEnabled allowsBackForwardNavigationGestures allowsInlineMediaPlayback mediaPlaybackRequiresUserAction pullToRefreshEnabled startInLoadingState
      renderLoading={() => <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}><ActivityIndicator color={c.accent} /></View>}
      renderError={() => <View style={{ position: 'absolute', inset: 0, justifyContent: 'center', padding: 24, gap: 14, backgroundColor: c.bg }}><T style={{ textAlign: 'center' }}>Die Seite konnte nicht geladen werden. Prüfe deine Internetverbindung.</T><Btn title="Erneut versuchen" onPress={() => ref.current?.reload()} /></View>} />}
    {httpError !== 0 && <View style={{ position: 'absolute', top: 120, bottom: 0, left: 0, right: 0, justifyContent: 'center', padding: 24, gap: 14, backgroundColor: c.bg }}>
      <T style={{ textAlign: 'center' }}>{httpError < 0 ? 'Diese Seite braucht gerade zu viel Speicher. Schließe andere Apps und versuche es noch einmal.' : `${x.name} antwortet gerade nicht (Fehler ${httpError}). ${httpError === 429 ? 'Es gab zu viele Anfragen. Warte ein paar Minuten.' : 'Versuche es gleich noch einmal.'}`}</T>
      <Btn title="Erneut versuchen" onPress={() => ref.current?.reload()} />
    </View>}
  </SafeAreaView>;
}

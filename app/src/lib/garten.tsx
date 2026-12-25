import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useGarten, type GartenProps } from './gartenstand';
import { Btn, T, useUI } from './ui';

// Der Vorschaukanal zeigt den Garten aus dem geprüften Stand (scripts/publish-expo.mjs).
const SEITE = process.env.EXPO_PUBLIC_GARTEN || 'https://xenolz007.github.io/luisa-focus/app/lerngarten/index.html';
export function Garten({ mini }: GartenProps) {
  const { c } = useUI();
  const ref = useRef<WebView<{}>>(null), [da, setDa] = useState(false), [fehler, setFehler] = useState(false);
  const { stand, nachricht } = useGarten(true);
  useEffect(() => { if (da) ref.current?.injectJavaScript(`window.setzeStand&&setzeStand(${stand}.stand);true;`); }, [stand, da]);
  if (fehler) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, backgroundColor: c.wiese }}><T style={{ textAlign: 'center' }}>Der Garten braucht hier Internet. Deine Blumen sind sicher gespeichert.</T>{!mini && <Btn title="Nochmal versuchen" kind="soft" onPress={() => setFehler(false)} />}</View>;
  return <WebView<{}> ref={ref} source={{ uri: SEITE + (mini ? '#mini' : '') }} style={{ flex: 1, backgroundColor: '#5fa443' }} pointerEvents={mini ? 'none' : 'auto'} scrollEnabled={false} bounces={false} allowsInlineMediaPlayback
    onMessage={(e) => { if (nachricht(e.nativeEvent.data)) setDa(true); }} onLoadStart={() => setDa(false)} onError={() => setFehler(true)} onHttpError={(e) => { if (e.nativeEvent.url.includes('/lerngarten/index.html')) setFehler(true); }} onContentProcessDidTerminate={() => ref.current?.reload()}
    onShouldStartLoadWithRequest={(r) => r.url.startsWith(SEITE) || r.url === 'about:blank'} />;
}

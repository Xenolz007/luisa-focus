import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useGarten, type GartenProps } from './gartenstand';
import { Btn, T, useUI } from './ui';

// Der Vorschaukanal zeigt den Garten aus dem geprüften Stand (scripts/publish-expo.mjs).
const SEITE = process.env.EXPO_PUBLIC_GARTEN || 'https://xenolz007.github.io/luisa-focus/app/lerngarten/index.html';
export function Garten({ mini, aktiv = true }: GartenProps) {
  const { c } = useUI();
  const ref = useRef<WebView<{}>>(null), [da, setDa] = useState(false), [fehler, setFehler] = useState(false), [beendet, setBeendet] = useState(false), [runde, setRunde] = useState(0);
  const { stand, nachricht } = useGarten(true);
  // Neue Blumen kommen erst an, wenn der Garten zu sehen ist, sonst verpasst man, wie sie wachsen.
  useEffect(() => { if (da) ref.current?.injectJavaScript(`window.setzeAktiv&&setzeAktiv(${aktiv});${aktiv ? `window.setzeStand&&setzeStand(${stand}.stand);` : ''}true;`); }, [stand, da, aktiv]);
  useEffect(() => { if (aktiv) { setBeendet(false); setFehler(false); } /* nach einem Netzausfall beim nächsten Öffnen neu versuchen */ }, [aktiv]);
  // Das System brauchte den Speicher und hat die Seite beendet: neu aufbauen, wenn der Garten zu sehen ist, sonst erst beim nächsten Öffnen.
  const weg = () => { setDa(false); setRunde((n) => n + 1); if (!aktiv) setBeendet(true); };
  if (beendet && !aktiv) return <View style={{ flex: 1, backgroundColor: c.wiese }} />;
  if (fehler) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, backgroundColor: c.wiese }}><T style={{ textAlign: 'center' }}>Der Garten braucht hier Internet. Deine Blumen sind sicher gespeichert.</T>{!mini && <Btn title="Erneut versuchen" kind="soft" onPress={() => setFehler(false)} />}</View>;
  return <WebView<{}> key={runde} ref={ref} source={{ uri: SEITE + (mini ? '#mini' : '') }} style={{ flex: 1, backgroundColor: '#5fa443' }} pointerEvents={mini ? 'none' : 'auto'} scrollEnabled={false} bounces={false} allowsInlineMediaPlayback
    onMessage={(e) => { if (nachricht(e.nativeEvent.data)) setDa(true); }} onLoadStart={() => setDa(false)} onError={() => setFehler(true)} onHttpError={(e) => { if (e.nativeEvent.url.includes('/lerngarten/index.html')) setFehler(true); }} onContentProcessDidTerminate={weg} onRenderProcessGone={weg}
    onShouldStartLoadWithRequest={(r) => r.url.startsWith(SEITE) || r.url === 'about:blank'} />;
}

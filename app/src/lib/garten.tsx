import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { gartenAblegen, gartenDatei } from './gartendatei';
import { useGarten, type GartenProps } from './gartenstand';
import { Btn, T, useUI } from './ui';

// Der Vorschaukanal zeigt den Garten aus dem geprüften Stand (scripts/publish-expo.mjs).
const SEITE = process.env.EXPO_PUBLIC_GARTEN || 'https://xenolz007.github.io/luisa-focus/app/lerngarten/index.html';
const GEDULD = 8000; // so lange darf die Seite aus dem Netz brauchen, bevor der abgelegte Garten einspringt
let ohneNetz = false; // gilt für Vorschau und großen Garten, bis die App neu startet
export function Garten({ mini, aktiv = true }: GartenProps) {
  const { c } = useUI();
  const ref = useRef<WebView<{}>>(null), [da, setDa] = useState(false), [fehler, setFehler] = useState(false), [beendet, setBeendet] = useState(false), [runde, setRunde] = useState(0);
  const [lokal, setLokal] = useState(() => (ohneNetz ? gartenDatei() : null));
  const { stand, nachricht } = useGarten(true);
  // Neue Blumen kommen erst an, wenn der Garten zu sehen ist, sonst verpasst man, wie sie wachsen.
  useEffect(() => { if (da) ref.current?.injectJavaScript(`window.setzeAktiv&&setzeAktiv(${aktiv});${aktiv ? `window.setzeStand&&setzeStand(${stand}.stand);` : ''}true;`); }, [stand, da, aktiv]);
  useEffect(() => { if (aktiv) { setBeendet(false); setFehler(false); } /* nach einem Netzausfall beim nächsten Öffnen neu versuchen */ }, [aktiv]);
  // Kein Netz: den abgelegten Garten zeigen. Gibt es noch keinen, bleibt es beim Hinweis.
  const ohne = useCallback((sicher: boolean) => { const d = gartenDatei(), datei = d !== lokal ? d : null; if (datei) { ohneNetz = true; setDa(false); setLokal(datei); setRunde((n) => n + 1); } else if (sicher) { ohneNetz = false; setLokal(null); setFehler(true); /* nächster Versuch wieder über das Netz */ } }, [lokal]);
  useEffect(() => { if (da || lokal || !aktiv || fehler) return; const t = setTimeout(() => ohne(false), GEDULD); return () => clearTimeout(t); }, [da, lokal, aktiv, fehler, ohne]);
  useEffect(() => { if (!da || lokal) return; const t = setTimeout(() => gartenAblegen(SEITE), 10000); return () => clearTimeout(t); }, [da, lokal]);
  // Das System brauchte den Speicher und hat die Seite beendet: neu aufbauen, wenn der Garten zu sehen ist, sonst erst beim nächsten Öffnen.
  const weg = () => { setDa(false); setRunde((n) => n + 1); if (!aktiv) setBeendet(true); };
  if (beendet && !aktiv) return <View style={{ flex: 1, backgroundColor: c.wiese }} />;
  if (fehler) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, backgroundColor: c.wiese }}><T style={{ textAlign: 'center' }}>Der Garten braucht beim ersten Mal Internet. Deine Blumen sind sicher gespeichert.</T>{!mini && <Btn title="Erneut versuchen" kind="soft" onPress={() => setFehler(false)} />}</View>;
  return <WebView<{}> key={runde} ref={ref} source={{ uri: lokal ?? SEITE + (mini ? '#mini' : '') }} style={{ flex: 1, backgroundColor: '#5fa443' }} pointerEvents={mini ? 'none' : 'auto'} scrollEnabled={false} bounces={false} allowsInlineMediaPlayback
    originWhitelist={['http://*', 'https://*', 'file://*']} allowingReadAccessToURL={lokal ?? undefined} injectedJavaScriptBeforeContentLoaded={mini ? 'window.GARTEN_MINI=true;true;' : undefined}
    onMessage={(e) => { const m = nachricht(e.nativeEvent.data); if (m === 'da') setDa(true); if (m === 'haengt') ohne(false); }} onLoadStart={() => setDa(false)} onError={() => ohne(true)} onHttpError={(e) => { if (e.nativeEvent.url.includes('/lerngarten/index.html')) ohne(true); }} onContentProcessDidTerminate={weg} onRenderProcessGone={weg}
    onShouldStartLoadWithRequest={(r) => r.url.startsWith(lokal ?? SEITE) || r.url === 'about:blank'} />;
}

# Teststand 2.0 (24.12.2026)

| Prüfung | Ergebnis |
|---|---|
| Logik und Filterregeln (`npm test`) | 21 Tests bestanden |
| Typprüfung, Expo Doctor (SDK 58 und 59) | bestanden, 20/20 |
| Abläufe der Web-Fassung in WebKit: Timer, Neustart, strenger Modus, Notfall, Planer, Statistik, 320 px; offline in Chromium | bestanden |
| Filter an den echten Seiten in WebKit, ohne Anmeldung, mit Gegenprobe ohne Filter: Instagram, YouTube, TikTok | bestanden |
| Veröffentlichte Fassung ohne Anmeldung abrufbar (Expo Go 58 und 59) | bestanden |
| Start in Expo Go auf dem iOS-Simulator, Reels-Sperre im WebView | siehe Workflow „iOS-Simulator“ |

**Noch offen, nur auf einem iPhone mit eigenem Konto prüfbar:** Instagram-Anmeldung, Nachrichten senden, Feed und Suche nach der Anmeldung, TikTok-Nachrichten, Mitteilung bei gesperrtem Bildschirm, Kurzbefehl, Installation des Safari-Filters, VoiceOver.

# Teststand 2.0 (24.12.2026)

| Prüfung | Ergebnis |
|---|---|
| Logik und Filterregeln (`npm test`) | 21 Tests bestanden |
| Typprüfung, Expo Doctor (SDK 58 und 59) | bestanden, 20/20 |
| Abläufe der Web-Fassung in WebKit: Timer, Neustart, strenger Modus, Notfall, Planer, Statistik, 320 px; offline in Chromium | bestanden |
| Filter an den echten Seiten in WebKit, ohne Anmeldung, mit Gegenprobe ohne Filter: Instagram, YouTube, TikTok | bestanden |
| Veröffentlichte Fassung ohne Anmeldung abrufbar (Expo Go 58 und 59) | bestanden |
| iOS-Simulator (iOS 26.2) in Expo Go 58 und 59: Start, Timer, „Social“, Reels-Sperre | bestanden |
| iOS-Simulator, nur Expo Go 58: YouTube-Suche ohne Shorts-Tab, Meldung bei Serverfehler | bestanden |
| iOS-Simulator: Instagrams Anmeldeseite | nicht prüfbar, Instagram weist den Test-Mac ab (Status 429, auch mit curl; in Safari blieb die Seite leer) |

**Noch offen, nur auf einem iPhone mit eigenem Konto prüfbar:** Instagram-Anmeldung, Nachrichten senden, Feed und Suche nach der Anmeldung, TikTok-Nachrichten, Mitteilung bei gesperrtem Bildschirm, Kurzbefehl, Installation des Safari-Filters, VoiceOver.

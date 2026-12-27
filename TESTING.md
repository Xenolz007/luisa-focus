# Teststand 3.0 (25.12.2026)

Versionen 3.1 und 3.2: siehe [QUALITY_AUDIT_REPORT.md](QUALITY_AUDIT_REPORT.md). Version 3.8: siehe [QUALITY_AUDIT_3.8.md](QUALITY_AUDIT_3.8.md). Version 3.7: siehe [QUALITY_AUDIT_3.7.md](QUALITY_AUDIT_3.7.md) und [IPHONE_TEST_CHECKLIST.md](IPHONE_TEST_CHECKLIST.md). Version 3.3 und die Leistung des Gartens: siehe [GARDEN_PERFORMANCE_REPORT.md](GARDEN_PERFORMANCE_REPORT.md).

| Prüfung | Ergebnis |
|---|---|
| Logik und Filterregeln (`npm test`) | 22 Tests bestanden |
| Typprüfung, Expo Doctor (SDK 58 und 59) | bestanden, 20/20 |
| Abläufe der Web-Fassung in WebKit: Timer, Neustart, strenger Modus, Notfall, Planer, Statistik, 320 px; offline in Chromium | bestanden |
| Filter an den echten Seiten in WebKit, ohne Anmeldung, mit Gegenprobe ohne Filter: Instagram, YouTube, TikTok | bestanden |
| Veröffentlichte Fassung ohne Anmeldung abrufbar (Expo Go 58 und 59) | bestanden |
| Garten im Web (WebKit): Blumenzahl aus echter Lernzeit, Vorschau zählt nicht mit, alle neun Geheimnisse, goldene Feder, Foto 3840 × 2160, offline mit Bildern (Chromium) | bestanden |
| Garten: Bildrate am PC, Fenster in iPhone-Größe | Chrome mit Grafikkarte 29 Bilder/s bei voller Schärfe; WebKit ohne Grafikkarte 15 bis 27, dort sinkt die Schärfe automatisch |
| Fassung 3.0, iOS-Simulator, Expo Go 58: Start, Reels-Sperre, YouTube, Garten mit Vorschau | bestanden |
| Fassung 2.0, iOS-Simulator (iOS 26.2) in Expo Go 58 und 59: Start, Timer, „Social“, Reels-Sperre | bestanden |
| Fassung 2.0, iOS-Simulator, nur Expo Go 58: YouTube-Suche ohne Shorts-Tab, Meldung bei Serverfehler | bestanden |
| iOS-Simulator: Instagrams Anmeldeseite | nicht prüfbar, Instagram weist den Test-Mac ab (Status 429, auch mit curl; in Safari blieb die Seite leer) |

**Noch offen, nur auf einem iPhone mit eigenem Konto prüfbar:** Instagram-Anmeldung, Nachrichten senden, Feed und Suche nach der Anmeldung, TikTok-Nachrichten, Mitteilung bei gesperrtem Bildschirm, Garten (Flüssigkeit, Zoomen mit zwei Fingern, Foto speichern, Ton), Kurzbefehl, Installation des Safari-Filters, VoiceOver.

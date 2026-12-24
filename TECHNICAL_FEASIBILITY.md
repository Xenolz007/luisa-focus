# Was geht, was nicht

**Korrektur zu Version 1:** Dort stand, ein ablenkungsfreier Social-Browser sei nicht machbar. Das galt für eingebettete Seiten in einer Web-App. In einer nativen App mit WebView geht es, und so macht es Version 2.

| | In Luisa Focus | Safari mit Nutzerskript | Normale Apps |
|---|---|---|---|
| Instagram: nur Reels sperren | ja | ja | nein, nur die ganze App (Apples Bildschirmzeit) |
| YouTube: nur Shorts sperren | ja | ja | nein, nur die ganze App |
| TikTok: Feed sperren | ja | ja | nein, nur die ganze App |
| Snapchat | nein | nein | nur die ganze App |

## Grenzen
- Instagram, YouTube und TikTok können ihre Seiten ändern. Adressregeln (`/reels/`, `/shorts/`) sind stabil, das Ausblenden einzelner Elemente kann Nacharbeit brauchen.
- TikTok leitet Nachrichten im mobilen Web ohne Anmeldung auf den Feed um. Ob sie nach Anmeldung gehen, ist nicht geprüft.
- Keine Push-Mitteilungen von Instagram im Filter-Browser. Einzelne Funktionen der App (z. B. Anrufe) fehlen im Web.
- Dienste können eingebettete Browser ablehnen. Google-Anmeldung ist in WebViews gesperrt; YouTube funktioniert ohne Anmeldung.
- Der Filter ist eine Hilfe zur Selbstkontrolle, kein Kinderschutz.

## Verteilung
| Weg | Kosten | Haken |
|---|---|---|
| **Expo Go + EAS Update** (gewählt) | 0 € | Expo Go unterstützt immer nur eine SDK-Version. Bei jedem Wechsel im App Store muss eine passende Fassung veröffentlicht sein; 58 und 59 sind es. Expo empfiehlt Expo Go zum Testen, nicht als Dauerlösung. |
| Safari-Nutzerskript | 0 € | Nur Filter, kein Timer |
| Eigenes App-Symbol über TestFlight/App Store | 99 €/Jahr | Apple Developer Program; der Code ist dafür vorbereitet |

Quellen: docs.expo.dev (Expo Go sign-in, version mismatch, WebView, EAS Update), developer.apple.com (Family Controls).

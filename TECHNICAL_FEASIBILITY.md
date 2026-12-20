# Technische Machbarkeit

Stand: Dezember 2026. Quellen: Apple Developer Documentation und Developer Forums (siehe unten). Nicht alles konnte ohne Mac/iPhone praktisch geprüft werden – das ist jeweils vermerkt.

## Ergebnis in einer Tabelle

| Wunsch | Web-App (PWA) | Native App (Screen Time) | Safari-Erweiterung |
|---|---|---|---|
| Fokus-Timer, Garten, Statistik, Planer | ✅ umgesetzt & getestet (Browser) | ✅ (Quellcode-Gerüst) | – |
| Timer korrekt bei geschlossener App/Neustart | ✅ (Zeitstempel-basiert, Logik getestet) | ✅ | – |
| Andere Apps (Instagram, TikTok …) komplett sperren | ❌ technisch unmöglich | ✅ ganze App/Domain (ManagedSettings) – *nicht auf Gerät getestet* | – |
| **Nur Reels / For-You / Shorts / Spotlight innerhalb der nativen App sperren** | ❌ | ❌ **iOS bietet das nicht** (Shield gilt für die ganze App) | – |
| Reels/Shorts-**Webseiten** in Safari sperren | ❌ | – | ⚠️ Content Blocker / Web Extension möglich, nicht umgesetzt/getestet |
| Eigener Sperrbildschirm mit Nachricht | ❌ | ✅ ShieldConfiguration (Text/Icon/Farbe; **kein** freies Layout, keine Live-Timer-Animation) | – |
| Automatisches Entsperren nach Session | – | ✅ DeviceActivityMonitor | – |
| „Verhinderte Ablenkungsversuche“ zählen | ❌ | ⚠️ nur eingeschränkt (Shield-Action-Callbacks); daher nicht angezeigt | – |

## Kernaussage
iOS erlaubt es **keiner** App, Funktionen *innerhalb* einer fremden App (z. B. Instagram Reels) auszublenden. Möglich ist das Abschirmen ganzer Apps, App-Kategorien und Web-Domains per FamilyControls/ManagedSettings/DeviceActivity. Die gewünschte feinkörnige Sperre ist daher nativ **nicht** machbar; die ehrliche Alternative ist: App sperren + (optional) Safari-Erweiterung für die Webversion.

## Der Konflikt „kostenlos“ vs. „Sperren“
- Family Controls erfordert ein Entitlement. Für die Verteilung (TestFlight/App Store) muss es bei Apple gesondert beantragt werden (siehe Apple-Dokumentation „Configuring Family Controls“). Bearbeitungszeiten sind laut Forum unvorhersehbar.
- Kostenlose „Personal Team“-Konten unterstützen die Family-Controls-Capability laut Forenberichten nicht. Zusätzlich laufen Signaturen kostenloser Konten nach **7 Tagen** ab (max. 3 Apps).
- TestFlight und App Store erfordern das **Apple Developer Program (99 €/Jahr)**.
- Alternative Marktplätze in der EU: Konditionen konnten nicht verifiziert werden; Screen-Time-Entitlement dort ungeklärt → **nicht empfohlen/nicht getestet**.

**Darum:** dauerhaft kostenlos + per Link installierbar geht nur die **PWA** – ohne Sperren. Native Sperren sind nur mit bezahltem Konto realistisch (und selbst dann hängt es an Apples Entitlement-Freigabe). Die Entscheidung dafür trifft der Besitzer des Entwicklerkontos; bis dahin ist die PWA die lieferbare Lösung.

## Bewertung der Installationswege
| Weg | Kosten | Aufwand | Ablauf | Sperren | Zuverlässigkeit |
|---|---|---|---|---|---|
| PWA via GitHub Pages | 0 € | sehr gering (Link/QR → Safari → Home-Bildschirm) | keiner | keine | hoch; iOS kann Web-Speicher nach ~7 Tagen Nichtnutzung im *Browser* räumen, installierte Home-Bildschirm-Apps sind davon ausgenommen – Export-Funktion vorhanden |
| Xcode + kostenloses Konto | 0 € (Mac nötig) | hoch | 7 Tage | vermutlich nicht (Entitlement) | gering |
| Xcode + bezahltes Konto | 99 €/Jahr | mittel | 1 Jahr | ja, ganze Apps | mittel |
| TestFlight | 99 €/Jahr | mittel | 90 Tage je Build | ja (mit Distribution-Entitlement) | mittel–hoch |
| App Store | 99 €/Jahr | hoch (Review) | keiner | ja | hoch |

## Weitere Punkte
- **Kurzbefehle/App Intents:** Eine Automation „Wenn Instagram geöffnet wird → Luisa Focus öffnen“ ist möglich (Erinnerung, keine Sperre, Nutzer kann ablehnen). Nicht auf Gerät getestet.
- **Ablenkungsfreier Social-Browser:** Instagram/TikTok/YouTube verbieten Einbettung (X-Frame-Options/CSP) und eine Neuverpackung würde Plattformbedingungen verletzen und Passwörter berühren. **Nicht umgesetzt.**
- **PWA-Benachrichtigungen:** Web-Push benötigt einen Server; lokale geplante Benachrichtigungen gibt es im Web nicht. Die Web-App zeigt Ende/Pausen daher nur, solange sie geöffnet ist; beim nächsten Öffnen wird die Session korrekt abgeschlossen.

## Quellen
- https://developer.apple.com/documentation/xcode/configuring-family-controls
- https://developer.apple.com/documentation/familycontrols
- Apple Developer Forums (Family Controls, Personal Team, Provisioning-Ablauf)

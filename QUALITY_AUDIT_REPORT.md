# Prüfbericht Isi Focus 3.1.0 (25.12.2026)

Geprüft: Branch `qualitaet-3.1`, Ausgangspunkt ist der Git-Tag `vor-audit` (3.0.1, nur lokal). **Nicht veröffentlicht, nicht in `main` übernommen.**

## 1. Zustand vorher
Alle 22 Unit-Tests und der Ablauf-Test bestanden, Bau und Typprüfung ohne Fehler. Die neuen Sonderfall-Tests fanden trotzdem Fehler, darunter einen möglichen Datenverlust und einen Absturz. Die App hat kein Backend, keine Konten und keine Datenbank: Alles liegt auf dem Gerät. Prüfpunkte wie Rollen, Sitzungen, Cookies oder Passwort-Rücksetzung entfallen deshalb.

## 2. und 3. Gefundene und behobene Fehler
| Stufe | Fehler | Nachweis vorher | Jetzt |
|---|---|---|---|
| P0 | Zwei offene Fenster (Web) überschreiben sich gegenseitig die Daten | eine von zwei Aufgaben weg | beide da |
| P0 | Beschädigte gespeicherte Daten: App startet nicht | 2 von 3 Varianten stürzten ab | startet, gute Einträge bleiben |
| P0 | Nicht lesbare Daten wurden beim nächsten Speichern ersetzt | Original weg | Original bleibt als Kopie im Gerätespeicher |
| P1 | Sperrbildschirm für Reels konnte wörtlich „{name}“ zeigen (App und Safari-Filter) | im Code gefunden | Name wird eingesetzt |
| P1 | „1 Tag“ wird nach der Zeitumstellung im Herbst zu „2 Tage“ | Unit-Test | richtig |
| P1 | Pomodoro: angekündigt wurden 30 Min., gespeichert 25 | Ablauf-Test | gleiche Zahl, auch bei der Blumen-Vorschau |
| P1 | 30 bis 59 Sekunden wurden als 1 Minute gespeichert, obwohl „nichts“ angekündigt war | Rundung im Code gefunden | nichts gespeichert |
| P1 | Web: Hängt das Netz, startet die App gar nicht | Ablauf-Test | startet nach rund 3 bis 4 s aus dem Speicher |
| P1 | Web: Nach einer neuen Fassung ließen sich in der noch offenen App Seiten nicht mehr öffnen | nachgestellt | öffnen |
| P2 | Export ohne Gegenstück: Sicherung ließ sich nicht einspielen | keine Möglichkeit | „Sicherung einspielen“ |
| P2 | Nach „Alles löschen“ stand die alte Notiz noch im Feld | Ablauf-Test | leer |
| P2 | Mehrfachtipp startete drei Lernzeiten oder legte zwei Aufgaben an | Ablauf-Test | jeweils eine |
| P2 | Gelöschtes Fach wurde weiter verwendet | Ablauf-Test | entfällt |
| P2 | Beenden während der iOS-Frage nach Mitteilungen konnte später eine falsche Mitteilung auslösen | im Code gefunden | Aufträge laufen nacheinander (nur im Code geprüft) |

## 4. Bedienung und Aussehen
- Kleines iPhone (375 × 667): „Lernzeit starten“ ist ohne Scrollen sichtbar. Dafür ist die Gartenvorschau dort niedriger. Während der Lernzeit ist auch „Beenden“ ohne Scrollen erreichbar.
- Zahlenfelder sagen, was erlaubt ist. Die Eingabetaste fügt im Planer hinzu.
- Unbekannte Adressen zeigen eine deutsche Seite mit Rückweg statt der englischen Standardseite.
- Sperrbildschirm in den Farben der App.
- Vorlesefunktion und Tastatur: Aufgaben, Auswahlknöpfe und Aufklapper melden ihren Zustand, Escape schließt Briefe im Garten.

## 5. Leistung (Web, Chromium, gedrosselt auf 1,6 Mbit/s und 4-fach langsamere CPU)
| Messwert | Vorher | Nachher |
|---|---|---|
| Bedienbar | 4088 bis 4195 ms | 3086 bis 3289 ms |
| Größter Inhalt sichtbar (LCP) | 3780 bis 4184 ms | 3032 bis 3128 ms |
| Layout-Verschiebung (CLS) | 0,009 | 0,009 |
| „Erfolge“ zum ersten Mal öffnen | rund 320 bis 350 ms | 72 ms |
| Symbolschrift | 390 KB | 7 KB |

Maßnahmen: Seiten im Hauptpaket statt einzeln nachgeladen, Schriften früh angefordert, Symbolschrift gekürzt, Mitteilungs-Bibliothek nicht mehr im Web-Paket. Die erste Messung direkt nach einem Bau lag einmal bei 12,9 s. In 14 weiteren Messungen trat das nicht wieder auf, die Ursache ist ungeklärt. „Erfolge“ wurde vorher einzeln und nachher neben anderen Tests gemessen. Lighthouse wurde nicht verwendet.

## 6. Code
Gespeicherte Daten werden an einer Stelle geprüft (`mergeState`). Lernzeit wird an einer Stelle berechnet (`learnedMs`). Zwei nachweislich ungenutzte Listen entfernt. Keine TODOs, keine Debug-Ausgaben im App-Code. Ein Linter ist im Projekt nicht eingerichtet.

## 7. Absicherung
- Der Filter-Browser lehnt Adressen wie `https://instagram.com:x@fremd.de` jetzt ab.
- Eingespielte Sicherungen werden geprüft, fremde Dateien abgelehnt.
- Suche nach Schlüsseln und Passwörtern in den Projektdateien: keine Treffer.
- `npm audit`: 3 mittlere Meldungen, alle über `minimatch` in Expos Bauwerkzeug. Die angebotene Lösung wäre ein Rückschritt auf Expo 52 und wurde nicht angewendet.

## 8. Installiert
Nur für Entwicklung: `axe-core` und `subset-font` (BSD-3-Clause). Dazu Firefox für Playwright.

## 9. Dateien
- **Neu:** `app/scripts/test-rand.mjs`, `app/src/app/+not-found.tsx`, `app/src/lib/notify.web.ts`, dieser Bericht.
- **Geändert (App):** `core.js`, `store.tsx`, `notify.ts`, `services.ts`, `ui.tsx`, `garten.web.tsx`, Startseite, Planer, Einstellungen, Anleitung, Filter-Browser, `_layout.tsx`, `filter/engine.js`, `lerngarten/garten.js`, `sw.js`.
- **Geändert (Bau und Tests):** `build-web.mjs`, `build-filter.mjs`, `app.json`, `package.json`, beide Unit-Test-Dateien, `pages.yml` (Branches werden geprüft, aber nicht veröffentlicht).

## 10. Tests
| Prüfung | Ergebnis |
|---|---|
| Web-Bau, Typprüfung, iOS-Bündel | fehlerfrei |
| Unit-Tests | 28 bestanden (vorher 22) |
| Ablauf-Test (`test:app`) | bestanden, lokal und auf GitHub |
| Sonderfälle (`test:rand`) | bestanden, lokal und auf GitHub |
| Breiten 320 bis 1920 px | nichts ragt heraus: WebKit, Chromium, Firefox (Firefox nur auf GitHub) |
| Barrierefreiheit (axe, hell und dunkel, 7 Seiten) | keine schweren Befunde, vorher auf 3 Seiten |
| 5000 Lernzeiten, 300 Aufgaben | jede Seite unter 2 s |

## 11. Offen
- Erster Besuch der Web-Version lädt rund 9 MB Gartenbilder für den Offline-Betrieb.
- In Expo Go braucht der Garten Internet.
- Die normalen Apps von Instagram, YouTube und TikTok kann Isi Focus nicht sperren.

## 12. Nicht geprüft
- Echtes iPhone. Version 3.1 im iOS-Simulator. Die veröffentlichte Fassung davor lief dort: Start, Reels-Sperre, YouTube und Garten bestanden. Der Timer lief auf dem Bild, der Testschritt scheiterte aber, weil „Beenden“ auf dem kleinen iPhone unterhalb des Bildschirms lag. Das ist in 3.1 behoben. Der Wechsel zu den Nachrichten während der Lernzeit blieb dadurch ungeprüft. Instagrams Anmeldeseite antwortete dort mit Fehler 429 (zu viele Anfragen).
- Instagram-Anmeldung, Nachrichten, Mitteilungen, Ton nach Gehör, Teilen und Einspielen der Sicherung in Expo Go.

## 13. Vorschläge, nicht umgesetzt
- Gartenbilder erst laden, wenn der Garten geöffnet wird.
- Gartenbilder in die Expo-Fassung einbauen, damit sie offline läuft.

## 14. Einschätzung
Die Web-Version ist nach diesen Tests bereit zur Veröffentlichung. Für die Expo-Fassung fehlt noch ein Durchgang auf einem echten iPhone.

## 15. Konzept
Erhalten: Zweck, Abläufe, Garten, Aussehen und alle Funktionen sind gleich geblieben. Einzige Ergänzung ist das Einspielen des vorhandenen Exports.

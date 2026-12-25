# Prüfbericht Isi Focus 3.2.0 (25.12.2026)

Branch `qualitaet-3.2`, Ausgangspunkt 3.1.0. **3.2 ist nicht veröffentlicht**, das geschieht erst nach Freigabe. Der Bericht zu 3.1 steht unten.

„Nachgewiesen“ heißt: Der Fehler ließ sich im Bau von 3.1 auslösen und tritt in 3.2 nicht mehr auf. „Im Code“ heißt: beim Lesen gefunden, vorher nicht ausgelöst.

## 1. Ist 3.1 veröffentlicht?
Ja. Der Lauf auf GitHub war erfolgreich (Bau und Veröffentlichung). Von 149 Dateien online waren 145 identisch mit dem geprüften Bau, die 4 übrigen unterschieden sich nur im Namen des Hauptpakets. Expo liefert 3.1.0 für SDK 58 und 59 aus.

## 2. und 3. Gefundene und behobene Fehler
| Bereich | Fehler in 3.1 | Beleg | Jetzt |
|---|---|---|---|
| Daten | Voller Speicher: Lernzeiten gingen ohne Hinweis verloren | nachgewiesen | Hinweis auf jeder Seite, wird nachgeholt, sobald es geht |
| Daten | Ein lange schlafendes Fenster überschrieb beim Aufwachen neuere Daten | nachgewiesen | übernimmt zuerst den neueren Stand |
| Timer | Uhr zurückgestellt: Restzeit und gelernte Minuten falsch | im Code | Restzeit und Minuten bleiben, Mitteilungen werden neu geplant |
| Timer | Jede Sekunde wurden alle offenen Seiten neu berechnet | nachgewiesen (64 Datumsberechnungen in 4 s) | 0, nur die Uhr läuft |
| Timer | Beim Planen vieler Pausen kam die wichtigste Mitteilung (Ende) zuletzt | im Code | zuerst, vergangene Zeiten entfallen |
| Garten | „Bewegung reduzieren“: Nacht, Sprechblasen und Rundgang reagierten nicht, neue Blumen blieben unsichtbar | nachgewiesen, außer neue Blumen (Prüfer) | reagiert, neue Blumen erscheinen sofort |
| Garten | Nach einem Netzausfall kamen fehlende Bilder nie zurück | nachgewiesen | werden nachgeholt |
| Garten | Ohne Netz über 1000 Bildanfragen in 3,5 s (Akku) | nachgewiesen | 72 |
| Garten | Voller Garten (194 Blumen) versprach weitere Blumen | im Code | sagt, dass er voll ist |
| Garten | Fotofenster im Querformat abgeschnitten, Tastatur sprang hinter das Fenster, nach Mitternacht keine neue Feder bei offenem Garten | vom Prüfer ausgelöst | behoben, ohne eigenen Dauertest |
| Filter | Reels über Facebook und Videos über andere Adressformen erreichbar | im Code | gesperrt |
| Filter | „Zurück“ führte wieder in die Sperre | im Code | führt zu den Nachrichten |
| Filter | Geteilte Links in Chats wurden ausgeblendet, ebenso Beiträge von Profilen, die mit „explore“ beginnen | im Code | sichtbar |
| Filter | iOS beendet die Webseite im Hintergrund: leere Fläche möglich | im Code | lädt einmal neu, danach Meldung |
| Planer | „29.2.“ ohne Jahr wurde abgelehnt | im Code | findet das nächste Schaltjahr |
| Sicherung | Zahl der eingespielten Lernzeiten konnte falsch sein, beschädigte fielen still weg | im Code | richtige Zahl, beschädigte werden genannt |

Die unabhängige Prüfung meiner eigenen Änderungen fand vier weitere Fehler, die alle behoben sind: doppelter Uhr-Ausgleich bei zwei Fenstern (mit Test), E-Mail- und Telefonlinks ohne Wirkung, endloses Neuladen bei abstürzender Seite, „Beenden“ mit veraltetem Stand. Ein fünfter fiel schon vorher auf: Nicht Gespeichertes konnte beim Zurückkehren verfallen (mit Test).

## 4. Aussehen und Bedienung
- Tippflächen auf allen Seiten außer dem Garten mindestens 44 × 44 Punkte (gemessen bei 320 px Breite).
- „Lernzeit starten“ und „Beenden“ sind auch bei 360 × 640 ohne Scrollen sichtbar.
- Überschriften brechen bei 320 px nicht mehr mitten im Wort um, Bilder in den Seitenköpfen passen sich an.
- Rosa etwas dunkler für besser lesbare Schrift, ausgeschaltete Schalter besser erkennbar.
- Sehr große iOS-Schrift: Uhr und Seitenköpfe wachsen nur begrenzt mit.
- Texte vereinheitlicht (zum Beispiel „Lernzeit“, „Fach“, Einzahl bei einer Minute oder Feder).

## 5. Garten, Pflanzen, Katze
Geprüft mit neun Lernständen von 0 bis 60 000 Minuten. Alle zehn Meilensteine kommen in der richtigen Minute. Alle neun Geheimnisse lassen sich auslösen. In den angesehenen Bildern war nichts abgeschnitten, schwebend oder falsch groß. Wachstum und Belohnungen sind unverändert.

## 6. Timer
Geprüft: Start, Ende, Abbruch, Neustart, Schlafen, Pausen, Doppeltipp, Uhr zurück, Zeitumstellung, sechs Zeitzonen, 7, 30, 100 und 365 Tage Nutzung.
Grenze: Eine **vor**gestellte Uhr kann die App nicht von verstrichener Zeit unterscheiden.

## 7. Filter
An den echten Seiten ohne Anmeldung (WebKit): alle 16 Punkte bestanden, mit Gegenprobe ohne Filter. Die Dienste können ihre Seiten jederzeit ändern, dann muss der Filter nachgezogen werden. Die normalen Apps kann Isi Focus nicht sperren. Die Startseite von Facebook bleibt erreichbar, weil die Anmeldung darüber laufen kann.

## 8. Instagram-Nachrichten
Nicht bestätigt. Instagram weist den Test-Mac mit Fehler 429 (zu viele Anfragen) ab, das wurde nicht umgangen. Geprüft ist: Der Wechsel aus der Lernzeit öffnet Instagram mit laufender Restzeit, die Reels-Sperre greift, und bei Fehler 429 erscheint eine klare Meldung.

## 9. Mitteilungen und Ton
Die Mitteilung „Geschafft, Isi“ erschien im iPhone-Simulator als Banner, während die App im Hintergrund war. Im letzten Lauf wurde das Banner nicht fotografiert, weil die Minute auf dem langsamen Test-Mac vor der ersten Aufnahme vorbei war. Die Lernzeit wurde richtig beendet. Ton ist nicht nach Gehör geprüft.

## 10. Daten
- Sicherung mit allen Feldern exportiert, gelöscht, eingespielt: Feld für Feld gleich.
- Fünf ungültige Dateien abgelehnt, Daten blieben. Sicherungen aus Version 1 werden ergänzt.
- 5000 Lernzeiten und 300 Aufgaben: jede geprüfte Seite unter 0,3 s.
- Alles liegt nur auf dem Gerät. Wer die App löscht, verliert die Daten ohne eigene Sicherung.

## 11. Leistung
Chromium am PC, 4-fach gebremst, abwechselnd gemessen. Das sind keine iPhone-Werte.
| Messwert | 3.1 | 3.2 |
|---|---|---|
| Rechenzeit während der Lernzeit, 1000 Lernzeiten (3 Messungen) | 26,7 bis 33,4 ms je Sekunde | 6,9 bis 8,8 ms je Sekunde |
| Bedienbar nach Start (6 Messungen) | 3092 bis 3258 ms | 3125 bis 3188 ms |
| Größter Inhalt sichtbar (LCP) | 3036 bis 3080 ms | 3060 bis 3128 ms |
| Bildanfragen im Garten ohne Netz, 3,5 s | 1179 | 72 |

Der Start ist nicht schneller geworden. Der Akkuverbrauch auf einem iPhone wurde nicht gemessen.

## 12. Tests
| Prüfung | Ergebnis |
|---|---|
| Typprüfung, Expo Doctor | fehlerfrei, 20/20 |
| Unit- und Langzeittests | 37 bestanden (3.1: 28) |
| Abläufe (`test:app`) | bestanden, lokal und auf GitHub |
| Sonderfälle (`test:rand`) | 77 Punkte bestanden, lokal und auf GitHub |
| Firefox | nur auf GitHub, bestanden |
| Barrierefreiheit (axe, 7 Seiten, hell und dunkel) | keine schweren Befunde |
| Filter an echten Seiten (`test:live`) | 16 Punkte bestanden |
| `npm audit` | 3 mittlere Meldungen im Bauwerkzeug von Expo, wie bei 3.1 |

Ein Linter ist nicht eingerichtet. Kein Test wurde entfernt oder übersprungen. Eine Erwartung wurde angepasst, weil sich ein Text geändert hat.

## 13. Geräte
- **Echte Geräte:** keine.
- **iOS-Simulator, Expo Go 58:** iPhone SE (Start, Reels-Sperre, YouTube, Lernzeit, Wechsel zu Instagram, Ende, Neustart während der Lernzeit) und iPhone Pro Max (Garten mit Vorschau). 3.1 hat dort ebenfalls alles bestanden.
- **iPad-Simulator:** mit 3.2 nicht geprüft, das Testskript blieb im Startbildschirm von Expo Go hängen. Mit 3.3 nachgeholt: alle Seiten hell sowie dunkel mit großer Schrift.
- **Browserfenster:** 320 bis 1920 px, dazu 360 × 640, 375 × 667, 430 × 932, 820 × 1180 und Querformat 844 × 390.

## 14. Offen
- Kein Durchgang auf einem echten iPhone, keine Prüfung mit VoiceOver.
- Der erste Besuch im Web lädt rund 9 MB Gartenbilder. In Expo Go braucht der Garten Internet.
- Beiträge auf den Such- und Schlagwortseiten von Instagram bleiben ausgeblendet.
- Drei Regeln, die ich nicht ohne Zustimmung ändere: Eine Lernzeit über Mitternacht zählt nicht für „Nachteule“. Gelöschte Aufgaben zählen nicht für „5 Aufgaben“. „Frühstarterin“ gibt es auch um 1 Uhr nachts.
- In der Vorschau „alles blüht“ gefundene Geheimnisse zählen als gefunden, obwohl sie noch nicht freigespielt sind.

## 15. Am iPhone prüfen
1. Bei Instagram anmelden, Nachricht lesen und senden, geteilten Link öffnen. Reels müssen zu bleiben.
2. 15 Minuten lernen, Bildschirm sperren: Kommt die Mitteilung mit Ton?
3. Während der Lernzeit Expo Go schließen und wieder öffnen: Läuft die Zeit weiter?
4. Garten: Schieben, Zoomen mit zwei Fingern, Ton, Flüssigkeit.
5. In den Einstellungen eine Sicherung teilen und wieder einspielen.

## 16. Geänderte Dateien
- **App:** `store.tsx`, `core.js`, `notify.ts`, `services.ts`, `ui.tsx`, `theme.ts`, `garten.tsx`, Startseite, Planer, Erfolge, Einstellungen, Anleitung, Filter-Browser.
- **Filter und Garten:** `filter/engine.js` und die daraus erzeugten Dateien, `lerngarten/garten.js`, `lerngarten/index.html`, `manifest.webmanifest`.
- **Tests und Bau:** `langzeit.test.mjs` (neu), beide Unit-Test-Dateien, `test-rand.mjs`, `test-app.mjs`, `build-web.mjs`, `build-filter.mjs`, `publish-expo.mjs`, `ios.yml`, vier neue Abläufe in `.maestro`.
- **Website:** `index.html`, `test.html` (Texte).

## 17. Prinzip
Erhalten. Keine Funktion entfernt oder ergänzt, keine Änderung an Wachstum, Belohnungen und Ablauf. Der Filter sperrt zusätzlich Reels und Videos auf Facebook sowie YouTube Music beim Lernen, weil dieselbe Sperre dort umgangen werden konnte.

## Vergleich
| | 3.1 | 3.2 |
|---|---|---|
| Voller Speicher | stiller Verlust | Hinweis, wird nachgeholt |
| Uhr zurückgestellt | falsche Minuten | richtig |
| Garten mit „Bewegung reduzieren“ | reagiert kaum | reagiert |
| Garten nach Netzausfall | bleibt leer | füllt sich |
| Rechenzeit beim Lernen | 26,7 bis 33,4 ms/s | 6,9 bis 8,8 ms/s |
| Startzeit | rund 3,1 s | rund 3,15 s |
| Unit-Tests | 28 | 37 |
| iPhone-Simulator | bestanden | bestanden, zusätzlich Neustart und Ende der Lernzeit |

## 18. Bewertung und Empfehlung
| Bereich | Note (1 bis 10) | Begründung |
|---|---|---|
| Design | 9 | einheitlich in hell und dunkel, auf allen angesehenen Größen sauber |
| Benutzerfreundlichkeit | 8 | wichtige Knöpfe ohne Scrollen, klare Meldungen. Einrichtung über Expo Go bleibt umständlich |
| Funktionalität | 8 | alles Geplante da. Normale Apps kann sie nicht sperren |
| Stabilität | 8 | viele Sonderfälle abgesichert, aber kein Dauerbetrieb auf einem iPhone |
| Performance | 8 | wenig Last beim Lernen. Start mit langsamem Netz rund 3 s, 9 MB Gartenbilder |
| Mobile Optimierung | 8 | von 320 px bis Tablet geprüft, echte Berührung und VoiceOver nicht |
| Datenzuverlässigkeit | 9 | Sicherung, voller Speicher und mehrere Fenster geprüft. Keine automatische Sicherung |
| Codequalität | 7 | klare Trennung und viele Tests, aber teils sehr dichte Zeilen und kein Linter |
| Alltagstauglichkeit | 7 | Instagram-Anmeldung und Nachrichten noch nicht am iPhone bestätigt |
| Veröffentlichungsreife | 8 | alle automatischen Prüfungen und der iPhone-Simulator bestanden, ein Durchgang am echten iPhone fehlt |

**Empfehlung:** 3.2 kann veröffentlicht werden. Es behebt Fehler, die in 3.1 noch vorhanden sind, und ändert keine Regeln. Die fünf Punkte aus Abschnitt 15 sollten danach am iPhone geprüft werden.

---

# Prüfbericht Isi Focus 3.1.0 (25.12.2026)

Geprüft auf dem Branch `qualitaet-3.1`, Ausgangspunkt war Version 3.0.1. Nach Freigabe am 25.12.2026 veröffentlicht (Web und Expo Go).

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

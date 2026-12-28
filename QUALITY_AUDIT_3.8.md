# Prüfbericht Isi Focus 3.8 (27.12.2026)
Stand: Version 3.8.0, veröffentlicht am 27.12.2026. Geprüft am PC (Chrome mit Grafikkarte, WebKit, Chromium), auf GitHub (auch Firefox) und im iOS-Simulator. **Auf einem echten iPhone ist nichts davon geprüft.** Alle Funktionen mit Kategorie: [FUNCTIONALITY_STATUS.md](FUNCTIONALITY_STATUS.md). Garfield: [GARFIELD_PREVIEW.md](GARFIELD_PREVIEW.md). Messwerte: [GARDEN_PERFORMANCE_3.8.md](GARDEN_PERFORMANCE_3.8.md).

## Gefundene und behobene Fehler
„Test“ heißt: Ein neuer Test scheitert mit dem Code von 3.7 und besteht mit 3.8. „Code“ heißt: beim Lesen gefunden, vorher nicht ausgelöst.

| Bereich | Fehler in 3.7 | Beleg |
|---|---|---|
| Mitteilungen | Stürzte die App beim Start einer Lernzeit ab, kam „Geschafft“ ohne Lernzeit | Test |
| Mitteilungen | Reste einer alten Lernzeit blieben nach dem App-Start vorgemerkt | Test |
| Mitteilungen | Uhr vorgestellt: Meldungen kamen, obwohl die Lernzeit schon fertig war | Test |
| Mitteilungen | Nach vielen kurzen Pomodoro-Runden hörten die Pausenmeldungen auf | Test |
| Mitteilungen | Erst nach dem Start erlaubt: für die laufende Lernzeit kam keine | Code |
| Daten | Lernzeit ohne Kennung (nur bei beschädigten Daten): Die nächste ging verloren | Test |
| Daten | Aufgaben mit unmöglichem Tag wie 2027-99-99 wurden übernommen | Test |
| Statistik | Falsche Serie in Ländern, in denen der Tag der Zeitumstellung um 1 Uhr beginnt (nicht Deutschland) | Test |
| Alle Dienste | Links von einem Dienst zum anderen öffneten außerhalb des Filters | Code |
| Alle Dienste | Die Sperre beendete das Vollbild nicht | Test |
| Instagram | Reels unter Beitragsadressen blieben offen, auch wenn die Seite sie als Reel auswies | Test |
| Instagram | Verschlüsselt geschriebene Reels-Adressen umgingen die Sperre, weitere Facebook-Videoadressen fehlten | Test, Code |
| Instagram | Stichwortsuche ohne Schrägstrich am Ende blieb leer | Test |
| YouTube | Shorts-Seite eines Kanals war offen, Vorschläge bei Livevideos sichtbar | Test |
| YouTube | Der Filter hielt auch das Ende-Signal von Werbung zurück | Test am Nachbau |
| YouTube | Während der Lernzeit ließen sich Videos freigeben | Test |
| TikTok | Kurzlinks und Adressen mit Sprachkürzel waren fälschlich gesperrt | Code |
| Planer | Einträge ließen sich nicht ändern, „Rückgängig“ stand außerhalb des Bildes | Test |
| Darstellung | Umbrüche mitten im Wort bei 320 Pixel, lange Adresse ragte bei großer Schrift aus der Karte | Bild |
| Webfassung | Anmeldeseite eines fremden WLANs konnte als Gartenbild gespeichert werden und dort bleiben | Code, neuer Test |

**Während der Arbeit an 3.8 selbst gefunden und behoben:** Leckerli blieb liegen, wenn der Ablauf unterbrochen wurde. Langes Kraulen staute Bewegungen auf. Mit „Bewegung reduzieren“ blieb Garfield stundenlang satt. Er sprach vom Feierabend, obwohl schon die nächste Lernzeit lief. Der Planer wurde durch die neuen Stifte bei 300 Aufgaben langsam (von der Prüfung auf GitHub gemeldet).

## Unabhängige Prüfung
Eine zweite, nur lesende Prüfung aller Änderungen fand keinen ernsten Fehler, keinen Datenverlust und keinen Fehler in der Zeitzählung. Drei kleine Mängel bei Garfield sind behoben (siehe oben) und haben eigene Tests.

## Testergebnisse
| Prüfung | Ergebnis |
|---|---|
| `npm test` (Kern, Filter, Langzeit, Grenzen, Mitteilungen, abgelegter Garten) | 69 bestanden (3.7: 44) |
| `test:filter`, nachgebaute Seiten in WebKit und Chromium, neu | 22 bestanden |
| `test:app` | 55 bestanden (3.7: 26) |
| `test:rand` | 91 lokal, 92 auf GitHub mit Firefox |
| `test:garten` | alle bestanden: die 48 bisherigen, dazu Garfield, Speicher, Netzwege und Dauerbelastung |
| `test:live`, echte Seiten ohne Anmeldung, einmal | 16 von 16, kein Fehler 429 |
| Typprüfung, Expo Doctor und iOS-Build (SDK 58 und 59) | bestanden, je 20 von 20. In Expo Go 59 nicht gestartet |
| Linting mit den Expo-Regeln | 14 Meldungen wie in 3.7, Stilregeln zu bewussten Mustern |
| GitHub Actions, alle Reihen | bestanden (Lauf 52143444717), danach nur noch Simulatorablauf und Berichte geändert |
| Alle Seiten hell und dunkel in 375 Pixel Breite | angesehen, in Ordnung |
| iOS-Simulator (Expo Go 58) | Bestanden: Reels-Sperre, YouTube, Ablauf, Neustart während der Lernzeit (Lauf 52145178920) und alle Seiten hell, dunkel, mit großer Schrift (Lauf 52141374670). Mitteilung „Geschafft, Isi“ im Bild zu sehen (Lauf 52141374670), im zweiten Lauf begann die Aufnahme erst nach dem Ende. Instagram selbst wies die Testrechner mit Fehler 429 ab, die App zeigt dafür eine verständliche Meldung. Im ersten Lauf scheiterte der Filterteil am Testablauf (Expo Go verliert den Direktlink beim Kaltstart), das ist berichtigt. Der Gartenteil erreichte im Simulator die Zeitgrenze von 80 Minuten und ist dort nicht bestätigt |

Im ersten Durchgang gab es Zeitüberschreitungen, wenn mehrere Reihen gleichzeitig liefen. Einzeln bestanden dieselben Prüfungen.

Keine bestehende Prüfung wurde abgeschwächt. Der Test für Pflaume wurde durch einen umfangreicheren für Garfield ersetzt, weil Garfield Pflaume auf Wunsch ersetzt. Dabei darf er bis zu 95 statt 90 % der Zeit ruhen.

## 3.7 und 3.8 im Vergleich
| | 3.7 | 3.8 |
|---|---|---|
| Bilder auf der Grafikkarte, voller Garten im Bild | 206 MB | 161 MB |
| Dasselbe, eine Minute in einer Ecke | 171 MB | 48 MB |
| Bildrate beim Schieben, 194 Blumen, gebremst | 144 | 144 |
| Längstes Bild beim Zoomen, sechsfach gebremst | 7 ms | 14 bis 21 ms, ein Bild je Lauf |
| Garfield | – | 50 Bilder, 58 Sprüche |
| Planer: Einträge ändern | nein | ja |
| Planer mit 300 Aufgaben öffnen, vierfach gebremst | 0,51 s | 0,60 s |
| Links zwischen Instagram, YouTube, TikTok | ohne Filter | mit Filter |
| Kerntests | 44 | 69 |

## Garten ohne Internet
| Lage | Webfassung | App |
|---|---|---|
| Einmal mit Internet geöffnet, dann Flugmodus | Garten, Garfield, Nacht, Ton und Geheimnisse gehen | Nachbau des Dateisystems: ja. Echtes Gerät: offen |
| Mehrfach an und aus | geht jedes Mal | – |
| Abbruch mitten im Laden | nichts Halbes wird behalten, danach vollständig | halbe Datei wird nie gezeigt |
| Langsames Netz (350 ms je Datei) | nach etwa 3,5 Sekunden da | nach 8 Sekunden springt der abgelegte Garten ein |
| Neue Fassung bei altem Speicher | mit echtem Zwischenspeicher von 3.7 geprüft: Update, dann ohne Netz geöffnet, Garfield da, Lernzeiten und laufende Lernzeit unverändert | die alte Datei bleibt, bis die neue ganz da ist |

**Grenze:** Hat Expo Go die App noch nie oder nicht mehr geladen, startet ohne Internet gar nichts. Darauf hat Isi Focus keinen Einfluss.

## Belohnungsregeln
Nicht geändert. Die Empfehlungen aus [QUALITY_AUDIT_3.7.md](QUALITY_AUDIT_3.7.md) warten auf eine Entscheidung: Frühstarterin erst ab 4 Uhr, Nachteule bis 4 Uhr, erledigte Aufgaben fortlaufend zählen.

## Grenzen
- Echtes iPhone: Flüssigkeit, Wärme, Mitteilung bei gesperrtem Bildschirm, Ton, Anmeldung und Nachrichten bei Instagram, alles zu ScreenZen.
- Eine vorgestellte Uhr schließt die laufende Lernzeit ab und schreibt sie voll gut. Von einer geschlossenen App ist das nicht zu unterscheiden.
- Nach einer Reise in eine andere Zeitzone können alte Lernzeiten auf einen anderen Tag fallen.
- Der Filter-Browser öffnet nach einem App-Neustart die Startseite des Dienstes, nicht die letzte Seite.

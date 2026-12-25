# Garten: Leistungsbericht 3.3 (25.12.2026)

Vergleich von 3.2 und 3.3. **Nichts davon wurde auf einem echten iPhone gemessen.** Alle Werte stammen vom PC, von einem Mac auf GitHub und aus dem iOS-Simulator.

## Kurz
- Der volle Garten mit 194 Blumen läuft in Ruhe mit rund 60 statt 30 Bildern je Sekunde, bei jeder Blumenzahl gleich.
- Rechenzeit je Bild −78 %, Speicher auf der Grafikkarte rund −48 % (194 Blumen).
- Wer zum Garten zurückkehrt, sieht ihn nach etwa 0,03 s. In 3.2 wurde er jedes Mal neu geladen.
- **Langsamer geworden:** Das Ladebild steht beim ersten Öffnen länger, weil der Garten erst erscheint, wenn alles Sichtbare da ist. In 3.2 verschwand es früher, danach tauchten Blumen nach und nach auf.
- Aussehen, 194 Plätze, Wachstums- und Belohnungsregeln sind unverändert.

## Tabelle: Garten in Ruhe, 3.2 → 3.3
Chrome mit RTX 3060, 393 × 852 bei dreifacher Schärfe, Mittelwert aus 3 Läufen je 3 s, gleiche Bedingungen, endgültiger Code. Bilder über 50 ms: 0 in beiden Fassungen.

| Blumen | Bilder/s Ø | tiefste | P95 ms | P99 ms | Rechenzeit je Bild ms | CPU Seite + Grafik % | Speicher Seite MB | Speicher Grafik MB | Ladebild weg ms | alles geladen ms |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 31,6 → **63,8** (+102 %) | 30 → **62** | 32,1 → **16,1** | 37,4 → **16,1** | 0,22 → **0,07** (−68 %) | 7,1 → **8,6** | 118 → **116** | 376 → **226** (−40 %) | 105 → **870** | 343 → **397** |
| 1 | 31,5 → **64,1** (+103 %) | 30 → **62** | 32,1 → **16,1** | 37,6 → **16,1** | 0,23 → **0,07** (−70 %) | 7,5 → **8,2** | 122 → **115** | 385 → **234** (−39 %) | 587 → **957** | 596 → **616** |
| 10 | 31,7 → **64,1** (+102 %) | 30 → **62** | 32,1 → **16,1** | 37,9 → **16,1** | 0,29 → **0,09** (−69 %) | 8,1 → **9,3** | 134 → **119** | 513 → **266** (−48 %) | 117 → **801** | 144 → **369** |
| 25 | 31,8 → **63,7** (+100 %) | 30 → **62** | 32,1 → **16,1** | 37,1 → **16,1** | 0,39 → **0,10** (−74 %) | 8,4 → **9,4** | 135 → **125** | 642 → **279** (−57 %) | 130 → **874** | 151 → **508** |
| 50 | 31,7 → **64,1** (+102 %) | 30 → **62** | 32,1 → **16,1** | 37,8 → **16,1** | 0,42 → **0,12** (−71 %) | 8,6 → **9,6** | 141 → **116** | 506 → **312** (−38 %) | 95 → **885** | 118 → **813** |
| 75 | 31,7 → **63,9** (+102 %) | 30 → **62** | 32,1 → **16,1** | 38,0 → **16,1** | 0,44 → **0,11** (−75 %) | 8,5 → **9,6** | 134 → **122** | 622 → **314** (−50 %) | 119 → **930** | 142 → **835** |
| 100 | 31,6 → **64,0** (+103 %) | 30 → **62** | 32,1 → **16,1** | 37,9 → **16,1** | 0,47 → **0,12** (−74 %) | 8,9 → **9,6** | 143 → **117** | 622 → **314** (−50 %) | 99 → **973** | 123 → **872** |
| 125 | 31,7 → **63,9** (+102 %) | 30 → **62** | 32,1 → **16,1** | 37,0 → **16,1** | 0,52 → **0,12** (−77 %) | 8,9 → **9,7** | 138 → **120** | 657 → **329** (−50 %) | 85 → **952** | 107 → **848** |
| 150 | 31,6 → **63,9** (+102 %) | 30 → **62** | 32,1 → **16,1** | 37,5 → **16,1** | 0,53 → **0,13** (−75 %) | 8,9 → **9,6** | 131 → **128** | 572 → **328** (−43 %) | 124 → **886** | 148 → **806** |
| 175 | 31,7 → **64,0** (+102 %) | 30 → **62** | 32,1 → **16,1** | 37,4 → **16,1** | 0,54 → **0,13** (−76 %) | 9,0 → **9,7** | 130 → **129** | 578 → **328** (−43 %) | 629 → **933** | 638 → **555** |
| 194 | 31,6 → **63,9** (+102 %) | 30 → **62** | 36,2 → **16,1** | 37,1 → **16,1** | 0,54 → **0,12** (−78 %) | 8,9 → **9,7** | 128 → **117** | 627 → **327** (−48 %) | 451 → **817** | 459 → **671** |

- 3.2 bremste sich in Ruhe absichtlich auf 30 Bilder. Das wirkt weniger flüssig, ist aber kein Ruckeln im Sinn von Aussetzern.
- Weil jetzt doppelt so viele Bilder entstehen, liegt die CPU-Last in Ruhe insgesamt etwas höher (194 Blumen: 8,9 → 9,7 % eines Kerns), obwohl jedes Bild viel weniger kostet. Auf den Akku eines iPhones lässt sich daraus nicht schließen.
- „Ladebild weg“ bedeutet nicht dasselbe: 3.2 blendet es aus, sobald die grobe Karte da ist, 3.3 erst, wenn alles Sichtbare gezeichnet ist. Der Wert schwankt stark, je nachdem, ob das System die Bilder noch im Speicher hat.
- Neuaufbauten durch React: im Garten keine. Die App schickt nur neue Daten hinein.

## Tabelle: Karte ständig schieben, 3.2 → 3.3
Der Bildschirm schafft 128 Bilder je Sekunde, beide Fassungen erreichen das.

| Blumen | Bilder/s Ø | P95 ms | P99 ms | Rechenzeit je Bild ms | CPU Seite + Grafik % |
|---|---|---|---|---|---|
| 0 | 128 → **128** | 8,1 → **8,1** | 8,1 → **8,1** | 0,17 → **0,08** (−53 %) | 18,5 → **15,8** (−15 %) |
| 1 | 128 → **128** | 8,1 → **8,1** | 8,1 → **8,1** | 0,18 → **0,08** (−56 %) | 19,2 → **15,4** (−20 %) |
| 10 | 128 → **128** | 8,1 → **8,1** | 8,1 → **8,1** | 0,24 → **0,09** (−62 %) | 21,4 → **16,2** (−24 %) |
| 25 | 128 → **128** | 8,1 → **8,1** | 8,1 → **8,1** | 0,28 → **0,10** (−64 %) | 21,8 → **16,6** (−24 %) |
| 50 | 128 → **128** | 8,1 → **8,1** | 8,1 → **8,1** | 0,35 → **0,10** (−71 %) | 23,9 → **16,5** (−31 %) |
| 75 | 128 → **128** | 8,1 → **8,1** | 8,1 → **8,1** | 0,35 → **0,11** (−69 %) | 23,9 → **16,4** (−31 %) |
| 100 | 128 → **128** | 8,1 → **8,1** | 8,1 → **8,1** | 0,38 → **0,11** (−71 %) | 24,6 → **16,7** (−32 %) |
| 125 | 128 → **127** | 8,1 → **8,1** | 8,1 → **8,1** | 0,38 → **0,11** (−71 %) | 23,8 → **17,1** (−28 %) |
| 150 | 128 → **128** | 8,1 → **8,1** | 8,1 → **8,1** | 0,40 → **0,12** (−70 %) | 25,0 → **16,7** (−33 %) |
| 175 | 128 → **128** | 8,1 → **8,1** | 8,1 → **8,1** | 0,40 → **0,11** (−73 %) | 24,4 → **16,7** (−32 %) |
| 194 | 128 → **128** | 8,1 → **8,1** | 8,1 → **8,1** | 0,41 → **0,11** (−73 %) | 25,5 → **16,7** (−35 %) |

## Weitere Messungen (194 Blumen)
| Bedingung | 3.2 | 3.3 |
|---|---|---|
| Mac, echtes WebKit, Ruhe (2 Läufe) | 29,3 und 29,8 Bilder/s, P95 35 und 39 ms | 56,3 und 60 Bilder/s, P95 19 ms, in einem Lauf ein Hänger von 116 ms |
| Mac, echtes WebKit, Schieben | 59,7 Bilder/s | 59,7 Bilder/s |
| Mac, erstes Öffnen: Ladebild weg / alles da | 0,2 s / 0,2 bis 0,4 s | 1,4 bis 1,9 s |
| Prozessor sechsmal langsamer, Ruhe | 31 Bilder/s, 3,6 ms Rechenzeit je Bild | 63 Bilder/s, 0,9 ms |
| Prozessor sechsmal langsamer, erstes Öffnen | Ladebild 0,3 s, alles da 1,4 s | 1,8 s |
| 10 Mbit/s, nichts gespeichert | Ladebild 2,2 s, danach 2,5 s lang auftauchende Bilder | 4,2 s, dann mit allen Blumen, der Boden wird rund 1 s später schärfer |
| Bildschirm 1440 × 900, doppelte Schärfe, Schieben | 123 Bilder/s, längstes Bild 40 ms | 128 Bilder/s, längstes Bild 8 ms |
| Reaktion auf Berührung | 7,4 ms | 7,8 ms, also gleich |
| Ohne Grafikkarte (Canvas 2D), Prozessor ÷6, Ruhe | 31 Bilder/s | 63 Bilder/s |
| Ohne Grafikkarte (Canvas 2D), Prozessor ÷6, Schieben | 124 Bilder/s | 113 Bilder/s, einzelne Hänger bis 0,13 s |

Entwicklungsfassungen wurden nicht gemessen, sondern nur der veröffentlichungsfertige Bau.

## Bildvergleich
![Je Paar links 3.2, rechts 3.3](docs/garten-3.3/vergleich.jpg)

Elf Ansichten im selben Moment verglichen: 3, 50, 100 und 194 Blumen, Nacht, Abend, nah, Rosen, kleines Gerät, Querformat, Tablet. Deutlich andere Bildpunkte: 0,01 bis 0,5 %, bei der Nahansicht 2,3 %. In den genauer angesehenen Ansichten sind das Tiere, Schmetterlinge und Pollen, die sich zufällig bewegen. Mit fester Vorgabe stehen und schauen Tauben und Katzen in beiden Fassungen gleich. Bildschirmvideos wurden nicht aufgenommen.

## Antworten
1. **Größte Ursachen:** feste Bremse auf 30 Bilder in Ruhe; Hunderte einzelne Zeichenbefehle und eine neu sortierte Liste je Bild; jedes Bild mehrfach verkleinert im Speicher; Neuladen bei jedem Tabwechsel.
2. **Verbesserungen:** Die Grafikkarte zeichnet den ganzen Garten in wenigen Schüben. Die Reihenfolge der Pflanzen steht fest. Bilder werden nebenher entschlüsselt. Der Garten bleibt beim Tabwechsel bestehen und steht still, solange man ihn nicht sieht. Ohne brauchbare Grafikkarte zeichnet weiter Canvas 2D. Erweist sie sich erst im Betrieb als langsam, wechselt der Garten nach wenigen Sekunden selbst dorthin.
3. **Flüssigkeit mit 194 Blumen:** 64 Bilder/s am PC, 60 am Mac, gleichmäßig.
4. **Verbleibendes Ruckeln:** am Mac in einem von zwei Läufen ein Hänger von 116 ms. Solche Einzelfälle gab es dort in früheren Läufen mit beiden Fassungen. Im Canvas-Rückfall auf sehr langsamen Geräten kurze Hänger beim Schieben.
5. **Öffnen:** erstes Mal etwa 0,8 s (PC) bis 1,9 s (Mac), danach etwa 0,03 s.
6. **Schwächere Geräte:** mit sechsfach gebremstem Prozessor gleich flüssig. Das ersetzt kein altes iPhone.
7. **Speicher:** auf der Grafikkarte 627 → 327 MB. Neu ist, dass Vorschau und großer Garten auf dem iPhone gleichzeitig bestehen bleiben. Beendet iOS deshalb einen davon, wird er beim nächsten Öffnen neu geladen.
8. **Lecks:** keines gefunden. 20 Minuten voller Garten in Bewegung: JS-Speicher 7,3 → 7,1 MB, Bildrate 126 → 128, keine Fehler. Ein Leck bei schnell überflogenen Bodenbildern fiel in der Prüfung auf und ist behoben. Die Navigation der App merkt sich je Tabwechsel einige KB, auch ohne Garten.
9. **Animationen:** alle erhalten. Katzen laufen jetzt sanft an und bremsen ab. Kommen mehr als zwölf Blumen auf einmal dazu, beginnen sie innerhalb von 4 s zu wachsen statt streng nacheinander.
10. **Bildqualität:** kein sichtbarer Unterschied, siehe Bildvergleich.
11. **Weitere behobene Fehler:** Neue Blumen wachsen erst, wenn man hinsieht. Nach einem Netzausfall versuchen es Vorschau und Garten von selbst neu. Schwung und Schmetterlinge hängen nicht mehr von der Bildrate ab. Verliert das Gerät kurz die Grafikkarte, kommt der Garten zurück. Auf großen Bildschirmen wurden Bodenbilder ständig neu geladen.
12. **Bestanden:** 37 Logiktests; Abläufe, Sonderfälle und Belastungstests auf GitHub, einschließlich Firefox; Filter an den echten Seiten; Typprüfung; Expo Doctor 20/20; produktiver Bau. iOS-Simulator mit 3.3: Start, Reels-Sperre, YouTube, Garten mit Vorschau, Lernzeit bis „Geschafft“, Neustart während der Lernzeit. iPad-Simulator: alle Seiten hell sowie dunkel mit großer Schrift.
13. **Offen:** Messungen auf einem echten iPhone. Dass 3.3 dort läuft, wurde nach der Veröffentlichung bestätigt, ohne Einzelheiten. Offen ist auch Instagram nach der Anmeldung (weist den Test-Mac ab).
14. **Auf dem iPhone prüfen:** Garten öffnen, schieben, mit zwei Fingern zoomen. Zehnmal zwischen den Tabs wechseln. Handy sperren und entsperren. Eine Lernzeit beenden und die neue Blume ansehen. Foto und Ton. Wärme und Akku nach zehn Minuten.
15. **Veröffentlichen?** Ja, mit der Prüfung aus Punkt 14 direkt danach. 3.3 enthält auch alle Änderungen aus 3.2.

## Belastungstests
| Test | Ergebnis |
|---|---|
| A und C: voller Garten, dauernd in Bewegung | 20 Minuten voller Garten in Bewegung: JS-Speicher 7,3 → 7,1 MB, Bildrate 126 → 128, keine Fehler. |
| B: 150 Tabwechsel | derselbe Garten und Ausschnitt, Rückkehr in der Mitte 31 ms, auf anderen Tabs kein einziges Bild, 100 Wechsel +0,2 MB |
| D: 20-mal gesperrt und entsperrt (nachgestellt) | im Hintergrund kein Bild, danach genau eine Bildschleife, kein Zeitsprung |
| E: Lernzeit endet, dann Garten | Blume wächst beim Hinsehen, Kamera fährt hin |
| F: mehr gelernt, als Plätze da sind | Garten bleibt bei 194 vollständig |
| G: Prozessor ÷6 | flüssig, kein Bild über 50 ms |
| Nachgeahmte, langsame Grafikkarte | wechselt selbst auf Canvas 2D und merkt es sich für den Tag |
| Grafikkarte weg, mit und ohne Rückkehr | Garten kommt wieder, sonst weiter mit Canvas 2D |
| Grafikprozess beendet (Korrektur nach 3.3.0) | Blumen sind nach spätestens 6 s wieder da, mit Grafikkarte und mit Canvas 2D |

## Geänderte Tests
Keine erwarteten Ergebnisse wurden an die neue Fassung angepasst. Geändert wurde nur, wie gemessen wird:
- Das Gartenbild wird vom Bildschirmfoto gelesen, weil ein Canvas der Grafikkarte sich nicht nachträglich auslesen lässt. Beide Zeichenwege werden geprüft.
- „Bilder nach Netzausfall“ wartet auf das Erscheinen, höchstens 6 s statt fest 3,5 s, und nennt die Zeit (lokal 0,4 s, GitHub 1,2 s).
- „Geheimnis landet im Speicher“ wartet bis zu 5 s statt fest 0,5 s, weil GitHubs Rechner zu langsam war. Die Bedingung ist gleich.
- Der Speichertest beim Tabwechsel zählt erst nach 50 Wechseln zum Aufwärmen. Ein Lauf über 400 Wechsel zeigte vorher, dass der Garten nichts zurücklässt.
- Die Zeitmessung mit 5000 Lernzeiten läuft allein statt neben anderen Tests. Auf GitHub maß sie sonst deren Last mit (Planer 3 bis 4 s, allein 0,2 bis 0,6 s). Die Grenze von 2 s ist gleich.
- Die Bildrate bei gebremstem Prozessor wird nur mit echter Grafikkarte bewertet. Auf GitHub ohne Grafikkarte schwankte sie zwischen 5 und 9 Bildern je Sekunde.

## Nach der Veröffentlichung gefunden
Auf dem iPad-Simulator fehlten in der kleinen Vorschau plötzlich Brunnen und Laternen, obwohl der Test bestand. Am PC nachgestellt: Beendet das System den Grafikprozess, während der Garten mit Canvas 2D gezeichnet wird, blieben alle Blumen, Tiere und Bauten verschwunden, bis der Garten neu geladen wurde. Mit Grafikkarte erholte er sich. Gespeicherte Daten waren nicht betroffen. Jetzt erkennt der Garten das und malt neu. Der neue Test „absturz“ fällt mit der alten Fassung durch und besteht mit der neuen.

## Auffälligkeiten
- **Hänger von 10 s auf dem Test-PC:** Vereinzelt blieben beim Browserstart alle Anfragen rund 10 s liegen. Eine leere Seite ohne App war in denselben sechs von sechs Fällen genauso betroffen. Es liegt an diesem PC, die Ursache dort ist offen.
- **iPad-Simulator im dunklen Design:** Die Uhrzeit oben war kaum lesbar, nachdem das Design bei laufender App umgestellt wurde. Der Code der App ist dafür richtig eingestellt. Ob das an Expo Go liegt, ist nicht geklärt.
- **iOS-Simulator:** Er hat keine echte Grafikkarte und sagt nichts über die Flüssigkeit auf dem iPhone. Im letzten Lauf war das Mitteilungsbanner auf den Fotos nicht zu sehen. Mit 3.2 wurde es fotografiert, am Code dafür hat sich nichts geändert.

## Messungen wiederholen
Im Ordner `app`:
```
npm run build:web
node scripts/garten-messen.mjs
node scripts/garten-messen.mjs --drossel 6 --staende 0,50,100,194
node scripts/garten-messen.mjs --netz 10 --staende 0,50,100,194
npm run test:garten
```
Für 3.2 zum Vergleich: `git archive 39f6b91 app/public/lerngarten | tar x -C <Ordner>`, dann `--ordner <Ordner>/app/public/lerngarten`. Belastungstests mit echter Grafikkarte: Umgebungsvariable `KANAL=chrome`, langer Lauf mit `--minuten 20`. Der Mac-Vergleich läuft auf GitHub unter „Garten messen“.

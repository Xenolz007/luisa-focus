# Garten: Leistungsbericht 3.7 (27.12.2026)

Vergleich von 3.6.0 und 3.7. **Nichts davon wurde auf einem echten iPhone gemessen.** Der frühere Bericht zu 3.3 bleibt in [GARDEN_PERFORMANCE_REPORT.md](GARDEN_PERFORMANCE_REPORT.md).

## Kurz
- **Ein Aussetzer ist weg.** In 3.6 stockte der Garten jedes Mal 83 bis 104 ms, wenn beim Schieben die goldene Feder zum ersten Mal ins Bild kam. Jetzt dauert das längste Bild 7,1 ms.
- Sonst war 3.6 auf dem PC schon an der Grenze des Bildschirms (144 Bilder/s). Ruhe und Zoomen sind deshalb gleich schnell geblieben.
- Zoomen und Schieben fühlen sich verlässlicher an, weil drei Fehler bei den Fingern behoben sind.
- Keine Blume, kein Tier, keine Animation und keine Bildschärfe wurde dafür reduziert.

## So wurde gemessen
`node scripts/garten-messen.mjs` in `app`, Chrome mit RTX 3060, 393 × 852 bei dreifacher Schärfe, Prozessor künstlich sechsmal langsamer, je Lauf 2,5 s. 3.6 und 3.7 liefen abwechselnd auf einem sonst ruhigen Rechner. „Schieben“ und „Zoomen“ sind Dauerbewegungen mit einem und zwei Fingern. Ohne Videoaufnahme, weil sie die Werte verfälscht.

## Schieben: der behobene Aussetzer (je 3 Läufe)
| Blumen | Bilder/s | längstes Bild ms | Aussetzer über 50 ms je Lauf |
|---|---|---|---|
| 0 | 138,8 → **144** | 90 bis 104 → **7,1** | 1 → **0** |
| 50 | 138,7 → **144** | 83 bis 90 → **7,1** | 1 → **0** |
| 100 | 139,3 → **144** | 83 bis 90 → **7,1** | 1 → **0** |
| 194 | 138,9 → **144** | 83 bis 104 → **7,1** | 1 → **0** |
| 194, Nacht (nur 3.7) | **144** | **7,1** | **0** |
| 194, Bewegung reduziert (nur 3.7) | **144** | **7,1** | **0** |

**Ursache:** Die Feder wird vom Programm selbst gemalt, in 3.6 im Grafikspeicher. Beim ersten Erscheinen musste sie zurückgelesen werden, das hielt alles an. Jetzt wird sie im normalen Speicher gemalt, und zwar schon beim Öffnen. Koi und Schlafbuchstabe nutzten denselben Weg und sind mit umgestellt.

## Alle Blumenzahlen (Mittel aus 2 Läufen, vor der Feder-Korrektur)
In Ruhe zeichnet der Garten absichtlich jedes zweite Bild. Bilder über 25 ms: in Ruhe und beim Zoomen keine.

| Blumen | Ruhe Bilder/s | Ruhe P95 / P99 ms | Zoomen Bilder/s | Zoomen P95 / P99 ms | Rechenzeit je Bild beim Zoomen ms |
|---|---|---|---|---|---|
| 0 | 72 → 72 | 14 / 14 | 143,8 → 144 | 7 / 7,1 | 0,48 → 0,39 |
| 10 | 72 → 72 | 14 / 14 | 144 → 144 | 7 / 7,1 | 0,62 → 0,50 |
| 25 | 72 → 72 | 14 / 14 | 144 → 144 | 7 / 7,1 | 0,61 → 0,53 |
| 50 | 72 → 72 | 14 / 14 | 144 → 144 | 7 / 7,1 | 0,66 → 0,56 |
| 100 | 72 → 72 | 14 / 14 | 144 → 144 | 7 / 7,1 | 0,76 → 0,63 |
| 150 | 72 → 72 | 14 / 14 | 143,8 → 144 | 7 / 7,1 | 0,77 → 0,64 |
| 175 | 72 → 72 | 14 / 14 | 144 → 144 | 7 / 7,1 | 0,72 → 0,62 |
| 194 | 72 → 72 | 14 / 14 | 144 → 143,8 | 7 / 7,1 | 0,73 → 0,76 |
| 194, Nacht | 72 → 72 | 14 / 14 | 144 → 144 | 7 / 7 | 0,78 → 0,71 |
| 194, Schnee | 72 → 72 | 14 / 14 | 144 → 144 | 7 / 7,1 | 0,81 → 0,71 |
| 194, Bewegung reduziert | zeichnet nicht, wenn nichts passiert | | 144 → 144 | 7 / 7,1 | 0,64 → 0,57 |

Unterschiede von wenigen Hundertsteln bei der Rechenzeit liegen im Bereich der Messschwankung.

## Öffnen, Prozessor, Speicher (3 Läufe, Mitte)
| Blumen | Ladebild weg ms | Speicher des Grafikprozesses MB |
|---|---|---|
| 0 | 1000 → 1017 | 267 → **227** |
| 50 | 1157 → 1237 | 342 → **317** |
| 100 | 1191 → 1254 | 374 → **346** |
| 194 | 1147 → 1287 | 389 → **358** |

- **Etwas langsamer:** Das erste Öffnen dauert bei gebremstem Prozessor rund 0,02 bis 0,14 s länger. Ein Teil davon ist die Feder, die jetzt vorab gemalt wird. Die Werte schwanken zwischen den Läufen stärker als dieser Unterschied.
- Der Garten selbst belegt 160 bis 180 MB auf der Grafikkarte. Der Wert bleibt beim Schieben und Zoomen gedeckelt.
- Prozessorlast der Seite ist unter künstlicher Bremse nicht aussagekräftig und deshalb nicht verglichen. Der Akkuverbrauch auf dem iPhone ist ungeprüft.

## Finger und Zoom
Geprüft mit echten Mehrfinger-Ereignissen in Chrome (`node scripts/test-garten.mjs gesten feinheiten`), jeweils auch gegen 3.6.

| Ablauf | 3.6 | 3.7 |
|---|---|---|
| Zoomen: Punkt zwischen den Fingern bleibt liegen | 0 px Abweichung | 0 px |
| Ein Finger hebt ab, der andere schiebt weiter | Karte blieb stehen (87 px neben dem Finger) | folgt, 0 px |
| Rollende Karte anhalten | löste in 6 von 6 Fällen ein Geheimnis aus | 0 von 6 |
| Ende einer Berührung geht verloren | Antippen ging danach nicht mehr | geht |
| Gerät drehen, während ein Finger liegt | Sprung um 488 px | 0 px |
| Zoomen an allen vier Rändern | bleibt in der Karte | bleibt in der Karte |
| Zoomen löst Tippen aus | nein | nein |

## Garten ohne Internet
- Nach dem ersten Öffnen lädt die App den ganzen Garten als eine Datei (12 MB) auf das Gerät, 10 Sekunden nach dem Öffnen und nur, wenn es eine neue Fassung gibt.
- Der Start wird dadurch nicht langsamer: Mit Internet kommt der Garten wie bisher von der Website.
- Fehlt das Netz, springt die Datei sofort ein, bei hängendem Netz nach 8 bis 12 Sekunden.
- Geprüft in WebKit und Chrome ohne Server. Simulator: siehe [QUALITY_AUDIT_3.7.md](QUALITY_AUDIT_3.7.md).

## Nicht geprüft
Bildrate, Wärme, Akku, Speicherdruck und Gefühl beim Zoomen auf einem echten iPhone. Dafür gibt es [IPHONE_TEST_CHECKLIST.md](IPHONE_TEST_CHECKLIST.md), Punkte 1, 2, 7 und 8.

# Garten: Leistungsbericht 3.8 (27.12.2026)

Vergleich von 3.7 und 3.8 mit Garfield. **Nichts davon wurde auf einem echten iPhone gemessen.** Vorgänger: [GARDEN_PERFORMANCE_3.7.md](GARDEN_PERFORMANCE_3.7.md).

## Kurz
- **Weniger Grafikspeicher:** Die Bilder auf der Grafikkarte brauchen im Betrieb 14 bis 22 % weniger. Wer eine Minute an einer Stelle bleibt, braucht nur noch 48 statt 171 MB.
- **Gleich schnell:** weiter an der Grenze des Bildschirms, bei Tag, Nacht und Schnee. Auch mit Garfield und seinen 50 Bildern.
- **Eine kleine Verschlechterung:** Bei sechsfach gebremstem Prozessor fällt beim Zoomen in jedem Lauf ein einzelnes Bild aus (längstes Bild 14 bis 21 statt 7 ms). Bei dreifacher Bremse ist das weg.
- Keine Blume, kein Tier, keine Animation und keine Bildschärfe wurde reduziert.

## So wurde gemessen
`node scripts/garten-messen.mjs` in `app`, Chrome mit RTX 3060, 393 × 852 bei dreifacher Schärfe, Prozessor sechsmal langsamer, 144-Hertz-Bildschirm. 3.7 und 3.8 liefen nacheinander, ohne andere Tests daneben. Werte jeweils 3.7 → 3.8.

## Grafikspeicher, voller Garten mit 194 Blumen
| Lage | Bilder auf der Grafikkarte MB | Ganzer Grafikprozess MB |
|---|---|---|
| direkt nach dem Öffnen | 176 → **151** | 516 → 496 |
| nach einer Minute | 176 → **143** | 340 → 324 |
| nah an den Rosen | 180 → **141** | 384 → 355 |
| ganzer Garten im Bild | 206 → **161** | 407 → 387 |
| eine Minute in einer Ecke | 171 → **48** | 333 → **205** |

Der Grafikprozess enthält auch den Browser selbst. In einzelnen Läufen schwankt er um etwa 15 MB, direkt nach dem Zoomen lag 3.8 dort einmal gleichauf oder leicht darüber.

**Wodurch:** Bilder, die 45 Sekunden nicht zu sehen waren (Garfields Bögen 15 Sekunden), verlassen die Grafikkarte. Bevor sie wieder ins Bild kommen, werden sie vorbereitet. Der Boden kommt auf scharfen Bildschirmen ohne kleinere Bildstufen aus. Katzen- und Taubenbilder sind dichter gepackt.

## Bildrate, 194 Blumen, Prozessor sechsfach gebremst
| Stimmung | Schieben Bilder/s | Zoomen Bilder/s | Längstes Bild beim Zoomen ms | Rechenzeit je Bild beim Zoomen ms |
|---|---|---|---|---|
| Tag (zwei Läufe im Wechsel) | 144 → 144 | 144 → 143,3 bis 143,7 | 7,1 → 13,9 bis 20,8 | 0,61 → 0,79 |
| Nacht | 125,2 → 125,3 | 125,2 → 125,1 | 8,1 → 16 | 0,67 → 0,85 |
| Schnee | 125,2 → 125,2 | 125,2 → 125 | 8,1 → 16 | 0,73 → 1,03 |
| Bewegung reduziert | 125,2 → 125,1 | 125,4 → 125,3 | 8,1 → 8,1 | 0,55 → 0,65 |
| Tag, nur dreifach gebremst | 144 → 144 | 144 → 144 | 7,1 → 7,1 | 0,36 → 0,45 |

Bei Nacht, Schnee und reduzierter Bewegung lief der Bildschirm für beide Fassungen mit 125 statt 144 Bildern. Der Vergleich in einer Zeile bleibt gültig, der zwischen den Zeilen nicht.

Woher das eine Bild kommt: Beim Zoomen lädt der Garten Bodenkacheln nach, höchstens eine je Bild. Das dauert so stark gebremst 4 bis 6 ms und passt auf einem 144-Hertz-Schirm gerade so. 3.8 rechnet daneben etwas mehr. Ein iPhone mit 60 Bildern hat je Bild gut doppelt so viel Zeit.

## Öffnen und Bedienen
| | 3.7 | 3.8 |
|---|---|---|
| Öffnen, 194 Blumen, gebremst | 1130 bis 1540 ms | 1240 bis 1380 ms |
| Zurück in den Garten-Tab, ungebremst | – | 31 ms im Mittel, höchstens 44 ms |
| Punkt zwischen den Fingern beim Zoomen | 0 px Abweichung | 0 px |
| Finger hebt ab | kein Sprung | kein Sprung |

## Dauerbelastung, 3.8
| Ablauf | Ergebnis |
|---|---|
| 100-mal öffnen und schließen | Speicher 0,8 → 0,8 MB, keine Warnung der Grafikkarte |
| 150 Tabwechsel | derselbe Garten, derselbe Ausschnitt, kein Zuwachs durch den Garten |
| 200-mal ganz hinein und heraus zoomen | JavaScript 2,3 → 2,4 MB, Grafik höchstens 161 MB (einfache Schärfe) |
| Dauerlauf im vollen Garten | 9 Minuten: JavaScript 7,4 → 7,4 MB, 144 → 144 Bilder/s, Grafik höchstens 214 MB |
| 20-mal sperren und entsperren | im Hintergrund kein einziges Bild, danach genau eine Bildschleife |
| Grafikprozess stürzt ab | Blumen sind von selbst wieder da |

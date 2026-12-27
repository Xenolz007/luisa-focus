# Funktionsstand 3.8
**A** voll funktionsfähig · **B** mit Einschränkung · **C** fehlerhaft · **D** unvollständig · **E** nicht genug getestet · **F** Grenze der Plattform

A heißt: im Browser, in Tests oder im Simulator geprüft. Auf einem echten iPhone ist 3.8 noch nicht geprüft, siehe [IPHONE_TEST_CHECKLIST.md](IPHONE_TEST_CHECKLIST.md).

## Lernen und Daten
| Funktion | 3.7 | 3.8 | Anmerkung |
|---|---|---|---|
| Timer, strenger Modus, Notfall | A | A | Lernzeit zählt auch gesperrt, geschlossen und über Mitternacht genau einmal |
| Pomodoro | B | B | iOS begrenzt vorgemerkte Meldungen. Bei sehr kurzen Runden kommen weitere erst nach dem Öffnen der App |
| Mitteilung am Ende | C | E | veraltete und fehlende Meldungen behoben, geprüft auf einem nachgebauten iPhone |
| Ton der Mitteilung | F | F | iOS bleibt bei „Stumm“ oder „Fokus“ still |
| Planer: eintragen, abhaken, löschen, Notizen | A | A | |
| Planer: Einträge ändern | D | A | neu |
| Planer: Rückgängig | B | A | steht jetzt an der gelöschten Stelle |
| 19 Erfolge | B | A | jede Grenze geprüft, Regeln unverändert |
| Speichern, Umstieg von 3.6 und 3.7 | A | A | Stand kommt unverändert an |
| Sicherung und Einspielen, Web | A | A | |
| Sicherung und Einspielen, App | E | E | Teilen und Dateiauswahl nur am Gerät prüfbar |
| YouTube-Videos freigeben | C | A | ging fälschlich auch während der Lernzeit |

## Garten
| Funktion | 3.7 | 3.8 | Anmerkung |
|---|---|---|---|
| Blumen, Tiere, Geheimnisse, Nacht, Schnee, Ton, Foto | A | A | |
| Garfield | – | A | neu |
| Schieben und Zoomen | A | A | Gefühl auf dem iPhone offen |
| Grafikspeicher | B | A | weniger als 3.7, siehe [GARDEN_PERFORMANCE_3.8.md](GARDEN_PERFORMANCE_3.8.md) |
| Ohne Internet, Webfassung | A | A | nach einem Besuch mit Internet |
| Ohne Internet, App | E | E | nach einem Besuch mit Internet. **Expo Go selbst** muss Isi Focus vorher einmal geladen haben, sonst startet ohne Internet gar nichts |

## Soziale Netzwerke im Filter-Browser
| Funktion | Instagram | YouTube | TikTok |
|---|---|---|---|
| Kurzvideos gesperrt, „Immer“ und „Nur beim Lernen“ | B | A | A |
| Profile, Beiträge, Suche | B | A | B |
| Nachrichten lesen und schreiben | E | – | E, laut TikTok im Browser eingeschränkt |
| Anmeldung, angemeldet bleiben | E | F (Google lässt eingebettete Browser nicht zu) | E, über Google oder Apple F |
| Links zwischen den Diensten | E | E | E |
| Weiterspielen nach Werbung, Vollbild | – | E | – |

Instagram „B“: Ob ein Reel unter einer Beitragsadresse immer als Reel erkennbar ist, lässt sich ohne Konto nicht klären.

## ScreenZen
| | Stand | |
|---|---|---|
| **Sanft:** Instagram ohne Reels in Isi Focus | B | geht heute schon, siehe oben |
| **Sanft:** Wartezeit vor der normalen App | E | muss man in ScreenZen selbst einstellen |
| **Hart:** normale Instagram-App sperren | F | Isi Focus kann das kostenlos nicht. ScreenZen kann es womöglich, unbestätigt |

Die Hilfe dafür ist gebaut, aber **ausgeschaltet und unsichtbar** (`SPERRHILFE_TEST` in `app/src/app/setup.tsx`). Isi Focus kann nicht sehen, ob ScreenZen wirklich sperrt, und behauptet es auch nicht. Zum Ausprobieren: [site/test.html](site/test.html), Hintergründe in [TECHNICAL_FEASIBILITY.md](TECHNICAL_FEASIBILITY.md).

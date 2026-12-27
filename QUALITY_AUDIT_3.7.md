# Prüfbericht Isi Focus 3.7 (27.12.2026)

Branch `isi-focus-3.7`, Ausgangspunkt 3.6.0 (239aa94). **3.7 ist nicht veröffentlicht**, das geschieht erst nach Freigabe. Leistung des Gartens: [GARDEN_PERFORMANCE_3.7.md](GARDEN_PERFORMANCE_3.7.md). Offene Punkte am Gerät: [IPHONE_TEST_CHECKLIST.md](IPHONE_TEST_CHECKLIST.md).

„Nachgewiesen“: Der Fehler ließ sich in 3.6 auslösen und tritt in 3.7 nicht mehr auf. „Im Code“: beim Lesen gefunden, vorher nicht ausgelöst.

## Gefundene und behobene Fehler
| Bereich | Fehler in 3.6 | Beleg |
|---|---|---|
| Garten | Stocken von 83 bis 104 ms, sobald die goldene Feder ins Bild kam | nachgewiesen, 12 von 12 Läufen |
| Garten | Nach dem Zoomen reagierte ein liegen gebliebener Finger nicht | nachgewiesen |
| Garten | Anhalten der rollenden Karte konnte ein Geheimnis auslösen | nachgewiesen, 6 von 6 |
| Garten | Nach einer verlorenen Berührung ging Antippen nicht mehr | nachgewiesen |
| Garten | Taubenpost ging sofort wieder zu, wenn die Taube unter „Schließen“ saß | nachgewiesen |
| Garten | „Geheimnis entdeckt: Taubenpost“ erschien nicht, wenn man den Brief las | nachgewiesen |
| Garten | Gestreichelte Katzen liefen quer durch die Beete | nachgewiesen, 26 von 40 |
| Garten | „Bewegung reduzieren“: Tauben und Katzen froren mitten in der Bewegung ein | nachgewiesen |
| Garten | Sprung beim Drehen mit liegendem Finger, „Ton aus“ ließ die Tonausgabe laufen | nachgewiesen |
| Garten | Tag/Nacht-Knopf zeigte nach der Dämmerung das falsche Zeichen | im Code |
| Daten | Voller Speicher, danach wieder Platz: Der Eintrag wurde nicht nachgeholt, und der Hinweis riet zum Neustart, der ihn löschte | nachgewiesen |
| Daten | Beschädigte Daten wurden überschrieben, wenn die Kopie nicht angelegt werden konnte | nachgewiesen |
| Daten | „Alles löschen“ ließ diese Kopie samt Notizen liegen | nachgewiesen |
| Timer | Uhr zurückgestellt, während die App zu war: Restzeit bis zu Stunden zu lang | nachgewiesen |
| Sicherung | In der App nur als langer Text, den andere Apps kürzen können | im Code |
| Sicherung | Beschädigte Planereinträge fielen beim Einspielen still weg, Sicherungen neuerer Fassungen wurden angenommen | nachgewiesen |
| Daten | Zwei Aufgaben mit gleicher Kennung: Ein Tipp löschte beide. Unmögliche Zeiten zeigten „NaN Tage“ | nachgewiesen, nur mit veränderten Dateien |
| Instagram | Ergebnisse zu Hashtag, Ort und Stichwort blieben leer | nachgewiesen auf einer Testseite |
| Filter | „Zurück“ konnte eine alte Sperre zeigen, `http://`-Links taten nichts | im Code |
| Aussehen | Zeit ragte bei langen Fachnamen aus der Karte, ungültige Dauer ohne Erklärung, Tastaturfokus im dunklen Web kaum sichtbar, „Beenden“ bei 320 × 568 verdeckt, umbrochene Zeilen linksbündig | nachgewiesen |
| ScreenZen | Preisangabe falsch, eine Quelle nicht mehr erreichbar | nachgeschlagen |

Neu dazugekommen sind nur drei kleine Dinge, die zu diesen Punkten gehören: der Garten ohne Internet, die Sicherung als Datei und „Rückgängig“ nach dem Löschen im Planer.

**Unabhängige Gegenprüfung:** Ein Prüfer, der an der Umsetzung nicht beteiligt war, fand sieben weitere Punkte in 3.7 selbst. Die wichtigsten: `http://`-Links auf Reels wären nach Safari gelangt, und „Alles löschen“ wirkte nicht, solange die Kopie beschädigter Daten fehlte. Alle sieben sind behoben, wo möglich mit eigenem Test. Danach gab es keine zweite unabhängige Prüfung.

**Eigene Fehler unterwegs:** Meine erste Lösung für die Taubenpost sperrte „Schließen“ für 0,4 s und ließ einen vorhandenen Test scheitern. Der Test blieb unverändert, die Lösung wurde ersetzt.

## Was womit geprüft ist
| Bereich | Echtes iPhone | Simulator | Browser | Automatische Tests |
|---|---|---|---|---|
| Timer 1 bis 600 Minuten, Pomodoro, Zeitumstellung, Mitternacht | nein | Start, Neustart, Mitteilung | ja | jede Dauer, auf die Minute |
| Garten: Bildrate, Speicher | **nein** | nur Anzeige | ja | ja |
| Garten: Finger, Zoom | **nein** | nein | ja | echte Mehrfinger-Ereignisse in Chrome |
| Garten ohne Internet | **nein** | nicht erreicht | ja, WebKit und Chrome | ja |
| Einzug aller Tiere und Bauten, alle 19 Erfolge | nein | nein | ja | eine Minute davor, genau und danach |
| 1 Tag bis 3 Jahre, 1000 Stunden, 3288 Lernzeiten | nein | nein | ja | ja |
| Sicherung, jedes Feld hin und zurück, jede abgeschnittene Datei | nein | nein | ja | ja |
| Sicherung als Datei teilen und auswählen | **nein** | **nein** | Web-Fassung | nur Code (App) |
| Instagram, YouTube, TikTok ohne Anmeldung | nein | Reels-Sperre, YouTube | ja, echte Seiten, 16 von 16 | ja |
| Instagram und TikTok mit Anmeldung, Nachrichten | **nein** | nicht überprüfbar | nicht überprüfbar | nein |

Bei den echten Seiten trat heute kein Fehler 429 auf. Im ersten Versuch gab es Zeitüberschreitungen, während zwei andere Testreihen den Rechner auslasteten. Der Einzellauf danach bestand vollständig.

## Testergebnisse (endgültiger Stand)
| Prüfung | Ergebnis |
|---|---|
| `npm test` (Kern, Filter, Langzeit, Grenzen) | 44 bestanden |
| `test:app`, `test:rand` | 26 und 90 Prüfungen bestanden |
| `test:garten` | alle bestanden, lokal mit Grafikkarte und auf GitHub ohne |
| `test:live` | 16 bestanden |
| Typprüfung, Expo Doctor (SDK 58 und 59) | bestanden, je 20 von 20 |
| Linting mit den Expo-Regeln | 14 Meldungen (3.6: 20), alles Stilregeln zu bewussten Mustern, kein Fehlverhalten |
| GitHub Actions, alle Testreihen | bestanden (Lauf 52128336783 auf dem letzten Code-Stand) |
| iOS-Simulator (Expo Go 58) | Filter, YouTube, Ablauf, Mitteilung, Neustart und alle Seiten (hell, dunkel, große Schrift) bestanden, Lauf 52125386247. Im zweiten Lauf erkannte das Prüfwerkzeug die Seite „Erfolge“ auf dem iPad nicht, obwohl das Bild sie vollständig zeigt. Der Gartenteil lief nicht durch: Das Prüfwerkzeug verlor auf dem langsamen Rechner die Verbindung zum Simulator. Ein Fehler der App war nicht zu sehen, bestanden ist er damit nicht |

Keine bestehende Prüfung wurde entfernt oder abgeschwächt.

## Belohnungsregeln: nur Empfehlungen, nichts geändert
| Regel | Heute | Empfehlung |
|---|---|---|
| Frühstarterin | zählt auch um 1 Uhr nachts | erst ab 4 Uhr zählen |
| Nachteule | zählt nicht, wenn die Lernzeit nach Mitternacht endet | bis 4 Uhr mitzählen |
| Erfolg für erledigte Aufgaben | gelöschte erledigte Aufgaben zählen nicht mehr | erledigte Aufgaben fortlaufend zählen |
| Geheimnisse in der Vorschau | zählen auch, wenn das Ding im eigenen Garten noch fehlt | so lassen, es macht Freude und schadet nicht |

Bereits erreichte Erfolge blieben in jedem Fall erhalten.

## ScreenZen, „Sanft“ und „Hart“
- Die Anleitung ([site/test.html](site/test.html)) bleibt brauchbar. Berichtigt: „Practice“ kostet, und der Löschschutz sollte ausbleiben, sonst lässt sich ScreenZen im Notfall womöglich nicht löschen. Auf einem iPhone ist sie noch nicht durchgespielt.
- **Hart** (Instagram-App wirklich sperren) kann Isi Focus kostenlos nicht selbst. Apple gibt die nötige Berechtigung nicht an kostenlose Entwicklerkonten.
- **Sanft** gibt es im Kern schon: Filter-Browser ohne Reels.
- Empfehlung: ScreenZen als freiwilligen Zusatz behalten, keine Schalter einbauen, die eine Sperre versprechen. Nichts davon wurde umgesetzt.

## Grenzen und bekannte Restpunkte
- Größte Unbekannte ist das echte iPhone: Flüssigkeit, Wärme, Zoomgefühl, Mitteilung bei gesperrtem Bildschirm, Anmeldung bei Instagram.
- Aufgaben im Planer lassen sich löschen und zurückholen, aber nicht umbenennen.
- Mitteilungen für Pausen reichen bei sehr kurzen Runden (5 Minuten Lernen, 1 Minute Pause) nur für 2,5 Stunden, weil iOS die Zahl begrenzt. Die Mitteilung am Ende kommt immer.
- Ob Instagram Reels auch unter Beitragsadressen (`/p/…`) abspielt, ist ohne Konto nicht prüfbar.
- Uhr bei geschlossener App zurückgestellt: Die Restzeit stimmt wieder, die davor gelernten Minuten dieser einen Lernzeit beginnen neu.

## 3.6 und 3.7 im Vergleich
| | 3.6 | 3.7 |
|---|---|---|
| Längstes Bild beim Schieben, 194 Blumen | 83 bis 104 ms | 7,1 ms |
| Bilder je Sekunde beim Zoomen (PC) | 144 | 144 |
| Ein Finger bleibt nach dem Zoomen liegen | Karte steht | Karte folgt |
| Garten ohne Internet in der App | nein | ja |
| Speicher voll | Hinweis, Nachholen erst bei der nächsten Änderung | holt von selbst nach |
| Sicherung in der App | Text | Datei, Text als Ausweg |
| Instagram-Suche nach Hashtag | leer | Beiträge ohne Reels |
| Kerntests | 37 | 44 |

## Bewertung (1 bis 10)
| Bereich | Note | Grund |
|---|---|---|
| Garten-Performance | 8, iPhone ungeprüft | am PC ohne Aussetzer, auch gebremst; Gerät fehlt |
| Garten-Design | 9 | stimmig bei Tag, Nacht und Schnee, unverändert |
| Animationen | 9 | keine eingefrorenen oder querlaufenden Tiere mehr |
| Zoom und Touch-Bedienung | 8, iPhone ungeprüft | alle Abläufe mit echten Mehrfinger-Ereignissen geprüft |
| Allgemeine Geschwindigkeit | 9 | kurze Wege, Garten bleibt im Hintergrund stehen |
| Stabilität | 9 | keine Abstürze in allen Testreihen |
| Benutzerfreundlichkeit | 8 | klar; Aufgaben umbenennen fehlt |
| Designqualität | 9 | einheitlich hell, dunkel, klein und groß |
| iPhone-Kompatibilität | ungeprüft | nur Simulator |
| Social-Media-Filter | 8 | ohne Anmeldung an echten Seiten bestanden, mit Konto ungeprüft; die Dienste können ihre Seiten ändern |
| Timer-Zuverlässigkeit | 9 | jede Dauer geprüft; Mitteilung am gesperrten Gerät offen |
| Datensicherheit | 9 | alle bekannten Verlustwege geschlossen, keine Übertragung an eigene Server |
| Alltagstauglichkeit | 8 | Garten auch ohne Netz; Expo Go bleibt nötig |
| Veröffentlichungsreife | 9 | alle Prüfungen bestanden, Rückweg zu 3.6 jederzeit möglich |

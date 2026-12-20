# Architektur

```
site/                 veröffentlichte Seite (GitHub Pages)
  index.html          Geschenk- & Installationsseite, QR-Code
  app/                die PWA (kein Build-Schritt, kein Framework, keine Abhängigkeiten)
    core.js           reine Logik (Timer, Statistik, Garten, Erfolge) – von Tests abgedeckt
    app.js            UI/Rendering, Persistenz (localStorage)
    sw.js             Service Worker (Offline)
native/               Swift-Quellen für eine spätere native App (ungetestet)
tests/                Node-Tests der Kernlogik
tools/                Icon- und QR-Generator
```

## Entscheidungen (ADR)
1. **PWA zuerst:** Einzig dauerhaft kostenlose, per Link installierbare Variante. Ehrlich ohne Systemsperren.
2. **Keine Frameworks/Abhängigkeiten:** weniger Angriffsfläche, kein Build, dauerhaft lauffähig.
3. **Timer = Zeitstempel (`endAt`), kein Zählen:** Hintergrund, Sperrbildschirm und Neustart verfälschen nichts; beim Öffnen wird neu berechnet bzw. die Session abgeschlossen.
4. **Vorzeitiges Beenden zählt anteilig, keine Strafen.** Pomodoro-Pausen zählen nicht als Lernzeit.
5. **Garten ist rein aus der Gesamtlernzeit abgeleitet** → kann nie schrumpfen.
6. **Nur gemessene Daten:** keine Statistik zu „blockierten“ Inhalten.
7. **Lokale Speicherung, Export/Import/Löschen** in den Einstellungen.
8. **Native Erweiterung getrennt** (`native/`), weil Entitlement/Kosten ein eigener Entscheidungsweg sind.

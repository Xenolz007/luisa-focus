# Architektur

- `app/filter/engine.js`: eine Quelle für alle Sperren. `luisaDecide` prüft die Adresse, `luisaInstall` blendet Elemente aus, zeigt den Hinweis und stoppt Videos. `scripts/build-filter.mjs` erzeugt daraus den WebView-Text und das Safari-Nutzerskript.
- `app/src/app/browser/[service].tsx`: WebView. Der Filter startet vor dem Laden jeder Seite. Fremde Adressen öffnen in Safari, App-Links (`instagram://`) werden ignoriert.
- `app/src/lib/core.js`: reine Logik (Timer, Statistik, Garten, Erfolge).
- `app/src/lib/store.tsx`: ein JSON-Dokument in AsyncStorage, gleicher Schlüssel wie Version 1, alte Daten bleiben erhalten.
- Timer speichert den Endzeitpunkt statt zu zählen und übersteht so Sperrbildschirm und Neustart. Das Ende meldet eine lokal geplante iOS-Mitteilung.
- Neuer Dienst: Eintrag in `src/lib/services.ts`, Regel in `filter/engine.js`, Test in `tests/filter.test.mjs`.

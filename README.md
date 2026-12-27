# Isi Focus

Lernzeit planen und Instagram ohne Reels nutzen. Installieren: https://xenolz007.github.io/luisa-focus/

Expo-App (SDK 58), läuft kostenlos in Expo Go. Die Tabs „Lernen“, „Garten“, „Planer“ und „Erfolge“ gibt es auch als Web-Version.

| Ordner | Inhalt |
|---|---|
| `app/` | App (Expo Router), Filter (`filter/engine.js`), Tests |
| `app/public/lerngarten/` | Der Garten: eine eigene Canvas-Seite, in der App als WebView, im Web als iframe |
| `kunst/` | Blender-Skripte für Blumen, Tiere, Karte und Symbol. `kunst/rendern.sh` erzeugt alles neu |
| `site/` | Installationsseite; `site/app` wird beim Bauen erzeugt |
| `native/` | Alter Swift-Entwurf für Apples Bildschirmzeit, nie kompiliert, nicht Teil der App |

```
cd app
npm install
npx expo start            # Entwicklung
npm test                  # Logik und Filterregeln
npm run build:web && npm run test:app   # Abläufe in WebKit
npm run test:filter       # Filter an nachgebauten Seiten
npm run test:rand && npm run test:garten   # Randfälle, dann Garten
npm run test:live         # Filter an den echten Seiten
npm run publish:expo      # neue Fassung für Expo Go
npm run publish:expo -- 59 expo@next    # zusätzlich für Expo Go 59
```

Ein Push auf `main` testet und veröffentlicht die Webseite. Der Workflow „iOS-Simulator“ prüft die veröffentlichte App in Expo Go.

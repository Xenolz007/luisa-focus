# Testbericht (Stand Entwicklung)

## Automatisch getestet (`npm test`, 15 Tests, alle bestanden)
Nachrichten (≥40, eindeutig), Tageszeit-Begrüßung, zeitstempelbasierter Timer (Hintergrund/Neustart), Abschluss nach Neustart, vorzeitiges Beenden ohne Strafe, Pomodoro-Phasen, Formatierung, Summen heute/Woche/Monat, Lernserie, Kategorien/Bestwerte, 7-Tage-Reihe, Garten, Erfolge, Zustandsmigration, Fristen.

## Manuell im Browser (Desktop-Browser, 375×812 emuliert, Dunkelmodus)
Session starten/früh beenden/Abschluss-Screen; „App war weg“ (Zeit zurückgesetzt) → korrekte Restzeit; abgelaufene Session nach Seiten-Reload wird angerechnet; alle fünf Tabs und Sperren-Seite rendern ohne Fehler.

## NICHT getestet (nur auf echtem iPhone prüfbar)
Installation über Safari, Homescreen-Icon, Offline-Modus/Service Worker (in der Vorschau nicht registrierbar), Timer bei gesperrtem Bildschirm, Benachrichtigungen, Safe-Area/Notch auf verschiedenen Modellen, VoiceOver, Haptik (iOS-Safari unterstützt `navigator.vibrate` nicht → keine Haptik in der Web-Version), Wake-Lock, Kurzbefehle. Die **native** Swift-App wurde weder kompiliert noch ausgeführt.
Keine Linter/CI-Builds außer den Tests.

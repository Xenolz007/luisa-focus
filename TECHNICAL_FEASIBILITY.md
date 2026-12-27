# Was geht, was nicht

**Korrektur zu Version 1:** Dort stand, ein ablenkungsfreier Social-Browser sei nicht machbar. Das galt für eingebettete Seiten in einer Web-App. In einer nativen App mit WebView geht es, und so macht es Version 2.

| | In Isi Focus | Safari mit Nutzerskript | Normale Apps |
|---|---|---|---|
| Instagram: nur Reels sperren | ja | ja | nein, nur die ganze App (Apples Bildschirmzeit) |
| YouTube: nur Shorts sperren | ja | ja | nein, nur die ganze App |
| TikTok: Feed sperren | ja | ja | nein, nur die ganze App |
| Snapchat | nein | nein | nur die ganze App |

## Grenzen
- Instagram, YouTube und TikTok können ihre Seiten ändern. Adressregeln (`/reels/`, `/shorts/`) sind stabil, das Ausblenden einzelner Elemente kann Nacharbeit brauchen.
- Instagram kann ein Reel auch unter einer Beitragsadresse (`/p/…`) zeigen. Der Filter sperrt es, wenn die Seite sich selbst als Reel ausweist (canonical oder og:url). Ob Instagram das nach der Anmeldung und beim Wechsel ohne Neuladen immer angibt, ist nicht geprüft.
- Links von einem Dienst zum anderen (etwa ein YouTube-Link in einem Chat) öffnen im Filter-Browser statt in Safari oder der normalen App.
- TikTok leitet Nachrichten im mobilen Web ohne Anmeldung auf den Feed um. Ob sie nach Anmeldung gehen, ist nicht geprüft.
- Keine Push-Mitteilungen von Instagram im Filter-Browser. Einzelne Funktionen der App (z. B. Anrufe) fehlen im Web.
- Dienste können eingebettete Browser ablehnen. Google-Anmeldung ist in WebViews gesperrt; YouTube funktioniert ohne Anmeldung.
- Der Filter ist eine Hilfe zur Selbstkontrolle, kein Kinderschutz.

## Verteilung
| Weg | Kosten | Haken |
|---|---|---|
| **Expo Go + EAS Update** (gewählt) | 0 € | Expo Go unterstützt immer nur eine SDK-Version. Bei jedem Wechsel im App Store muss eine passende Fassung veröffentlicht sein; 58 und 59 sind es. Expo empfiehlt Expo Go zum Testen, nicht als Dauerlösung. |
| Safari-Nutzerskript | 0 € | Nur Filter, kein Timer |
| Eigenes App-Symbol über TestFlight/App Store | 99 €/Jahr | Apple Developer Program; der Code ist dafür vorbereitet |

Quellen: docs.expo.dev (Expo Go sign-in, version mismatch, WebView, EAS Update), developer.apple.com (Family Controls).

# Version 3.0: kostenlos und ohne Expo Go (geprüft am 25.12.2026)

Nur Recherche. **Auf einem echten iPhone ist davon noch nichts geprüft.** Testanleitung: `site/test.html`.

**Empfehlung:** ScreenZen sperrt, Isi Focus ist die Zentrale daneben (Timer, Planer, Fortschritt, Anleitung). ScreenZen hat Apples Freigabe für die Bildschirmzeit, ist deutsch und nennt beides: Apps komplett sperren und „Minimal“, also Instagram ohne Reels.

| Frage | Antwort | Beleg |
|---|---|---|
| Automation „App wird geöffnet“ | Muster ist verbreitet: App öffnet, Fokus abfragen, zum Home-Bildschirm. Sie leitet um, sperrt aber nicht. Tempo und Endlosschleife ungeklärt. | Die frühere Quelle „Back to Focus“ ist nicht mehr erreichbar (Stand 27.12.2026), das Muster selbst nicht belegt. |
| Automation per Link teilen | Ab iOS 27 offenbar möglich. Ob sie eingeschaltet ankommt, ist ungeklärt. Keine Apple-Quelle gefunden. | [Seaman](https://www.derekseaman.com/2026/07/perfect-shortcut-focus-mode-tracking-for-ios-27-and-ipados-27.html) |
| Safari-Erweiterungen in Web-Apps vom Home-Bildschirm | Laut MacRumors nein. Instagram müsste als normaler Safari-Tab öffnen. | [MacRumors](https://www.macrumors.com/how-to/save-safari-bookmark-web-app-iphone-home-screen/) |
| Kleinstes App-Limit | 1 Minute wird überall genannt, bliebe also täglich offen. iOS 27 ersetzt App-Limits durch Zeitkontingente je Kategorie. | [fixsleep](https://fixsleep.app/blog/screen-time-app-limits-not-working), [detox](https://detox.so/blog/screen-time-downtime-not-working) |
| Sperrt ein App-Limit auch instagram.com? | Drittquelle sagt nein, Webseiten müssen eigens gesperrt werden. | [detox](https://detox.so/blog/screen-time-loopholes) |

## Fertige Sperr-Apps (deutscher App Store)

| App | Preis | Daten laut App Store | Urteil |
|---|---|---|---|
| [ScreenZen](https://apps.apple.com/de/app/screenzen-screen-time-control/id1541027222) | Sperren laut Hersteller gratis, Trinkgeld freiwillig. Die Zusatzfunktion „Practice“ kostet | nicht mit der Person verknüpft (Nutzung, Diagnose) | **empfohlen**: deutsch, 4,8 Sterne bei über 8.000 Bewertungen |
| [FeedOff](https://apps.apple.com/de/app/feedoff-reels-shorts-sperren/id6815511380) | gratis, keine Käufe | keine Daten erfasst | Ersatz: kann beides, aber englisch und erst 7 Bewertungen |
| [Nope](https://apps.apple.com/de/app/nope-reels-shorts-blocker/id6768192042) | gratis, keine Käufe | laut [Vergleichsliste](https://github.com/albertmajor/iphone-reels-shorts-blockers) mit der Person verknüpft | nur Instagram und YouTube |
| minulo | Grundfunktion gratis, Abo 39,99 € im Jahr | Nutzung, Geräte-ID, Werbedaten | nein, Abo |
| Foqos | nach Nutzerberichten seit Dezember 2026 mit Abo | nicht geprüft | **nein**: gerade an eine andere Firma [verkauft](https://github.com/foqos-community/foqos/issues/696) |

## Kann Isi Focus ScreenZen starten? (geprüft am 27.12.2026)

**Nach heutigem Stand nein.** Belegt ist nur der allgemeine Teil von Apple:

| Frage | Antwort | Beleg |
|---|---|---|
| Nennt ScreenZen Kurzbefehl-Aktionen oder eine eigene Adresse? | Nein. Weder Webseite noch App Store (4.0.0) erwähnen das. Es kann sie trotzdem geben, das zeigt nur die App „Kurzbefehle“ auf dem iPhone. | [screenzen.co](https://www.screenzen.co/), [App Store](https://apps.apple.com/de/app/screenzen-screen-time-control/id1541027222) |
| Was kann ScreenZen selbst? | Strikte Sperren und Wartezeit vor dem Öffnen, je App nach Wochentag und Uhrzeit | App Store |
| Eigenen Kurzbefehl per Link starten | `shortcuts://run-shortcut?name=…` ist dokumentiert | [Apple](https://support.apple.com/guide/shortcuts/run-a-shortcut-from-a-url-apd624386f42/ios) |
| Automatisch zurück zu Isi Focus | Apple bietet `x-success`. In Expo Go ist die Rückadresse veröffentlichter Fassungen laut Expo nicht verlässlich, deshalb nicht benutzt. | [Apple](https://support.apple.com/guide/shortcuts/use-x-callback-url-apdcd7f20a6f/ios), [Expo](https://docs.expo.dev/versions/v58.0.0/sdk/linking/) |

Folgen: Jeder Start wechselt sichtbar zu „Kurzbefehle“. Endet die Lernzeit im Hintergrund, kann Isi Focus nichts öffnen, die Sperre bliebe bis zum nächsten Öffnen bestehen. Verlässlicher ist der Zeitplan in ScreenZen.

Vorbereitet ist `app/src/lib/sperrhilfe.js` (reine Logik mit Tests) samt Karte unter „Apps sperren“. Der Schalter `SPERRHILFE_TEST` in `app/src/app/setup.tsx` steht auf `false`, die Karte ist unsichtbar. Erst einschalten, wenn `site/test.html` auf einem iPhone bestanden ist.

## Bekannte Lücken
- Wer ScreenZen den Zugriff auf die Bildschirmzeit entzieht oder die App löscht, hebt die Sperre auf. Das ist zugleich der Notausstieg.
- Gesperrte App heißt nicht gesperrte Webseite. Andere Browser und Geräte bleiben offen.
- „Minimal“ ist ein Browser in ScreenZen. Wer es nutzt, meldet sich dort auf Instagrams Seite an. ScreenZen erklärt, [Passwort und Eingaben nicht zu lesen](https://www.screenzen.co/policies/privacy-policy).
- Kostenlose Apps können ihr Preismodell ändern, wie Foqos zeigt.

## App Store für 0 € (nur nebenbei)
Apple erlässt die Gebühr [gemeinnützigen Organisationen, anerkannten Bildungseinrichtungen und Behörden](https://developer.apple.com/help/account/membership/fee-waivers/), nicht Einzelpersonen oder Ein-Personen-Firmen. Kostenpflichtige Apps sind ausgeschlossen. Laut [iMore](https://www.imore.com/apple-extends-developer-membership-fee-exemptions-australia-canada-and-more) gehört Deutschland dazu; vor einem Antrag bei Apple bestätigen lassen. Zusätzlich nötig: Apples Freigabe für Family Controls, ein Mac-Build und eine Person, die die Schule vor Apple vertritt. Wer die App veröffentlicht, trägt auch die Verantwortung dafür.

**Textentwurf für eine Schule**

> Guten Tag,
>
> ich habe eine kostenlose, werbefreie App entwickelt, die beim Lernen hilft: Sie plant Lernzeiten und sperrt auf Wunsch ablenkende Apps. Sie sammelt keine Daten und verkauft nichts.
>
> Für den App Store verlangt Apple von Privatpersonen eine Jahresgebühr. Anerkannte Bildungseinrichtungen können davon befreit werden. Könnten Sie sich vorstellen, die App als Schule zu veröffentlichen? Nötig wären ein Apple-Entwicklerkonto der Schule und der Antrag auf Gebührenbefreiung. Die technische Arbeit übernehme ich, der Quellcode ist öffentlich.
>
> Gerne zeige ich Ihnen die App in einem kurzen Gespräch.
>
> Freundliche Grüße

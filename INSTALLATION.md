# Installation (für Luisa)
1. Link oder QR-Code in **Safari** öffnen (nicht in Instagram/WhatsApp-Browsern).
2. Teilen-Symbol → **Zum Home-Bildschirm** → **Hinzufügen**.
3. Luisa Focus vom Homescreen öffnen. Beim ersten Mal Internet nötig, danach funktioniert alles offline.

Kostenlos, kein Apple-Konto nötig, keine Ablaufzeit.

## Veröffentlichung (für den Besitzer)
```
gh auth login
gh repo create luisa-focus --public --source . --push
gh api -X POST repos/<NUTZER>/luisa-focus/pages -f "source[branch]=main" -f "source[path]=/"   # oder via Actions-Workflow
python tools/make_qr.py https://<NUTZER>.github.io/luisa-focus/
```
Der Workflow `.github/workflows/pages.yml` veröffentlicht `site/` automatisch bei jedem Push.

## Kurzbefehle-Erinnerung (optional)
Kurzbefehle → Automation → App → Instagram „wird geöffnet“ → „App öffnen: Luisa Focus“. Das ist nur eine Erinnerung.

## Native App (optional, kostet 99 €/Jahr)
Siehe [native/README.md](native/README.md).

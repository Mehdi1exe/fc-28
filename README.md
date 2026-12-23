# FC 28 – GitHub Pages & installierbare Web-App

Dieses Projekt enthält den FC-28-3D-Fußballprototyp als statische Web-App. Es benötigt keine npm-Pakete und keine Build-Schritte.

## Lokal testen

Ein Service Worker funktioniert nicht zuverlässig direkt über `file://`. Starte daher einen lokalen Webserver im Projektordner:

```bash
python -m http.server 8000
```

Öffne danach `http://localhost:8000`.

## Auf GitHub veröffentlichen

1. Erstelle auf GitHub ein neues Repository, z. B. `fc28`.
2. Lade **alle Dateien und den Ordner `icons`** aus diesem Projekt in das Repository-Hauptverzeichnis hoch.
3. Öffne **Settings → Pages**.
4. Wähle **Deploy from a branch**, dann `main` und `/ (root)`, und speichere.
5. Warte, bis GitHub Pages die Seite veröffentlicht hat. Die URL sieht etwa so aus: `https://DEIN-NAME.github.io/fc28/`.

Wichtig: Die Web-App muss über HTTPS laufen. GitHub Pages stellt HTTPS bereit. Manifest, Service Worker und App-Dateien verwenden relative Pfade, damit auch ein Repository-Unterpfad funktioniert.

## Zum Startbildschirm hinzufügen

- **Windows / PC (Chrome oder Edge):** FC-28-Seite öffnen und auf `APP INSTALLIEREN` klicken. Alternativ das Installieren-Symbol in der Adressleiste verwenden.
- **Android:** Seite in Chrome öffnen und `APP INSTALLIEREN` antippen. Falls der Browser keinen Installationsdialog zeigt: Browser-Menü → `App installieren` oder `Zum Startbildschirm hinzufügen`.
- **iPhone / iPad:** Seite in Safari öffnen → Teilen → `Zum Home-Bildschirm` → Hinzufügen. iOS zeigt den Web-App-Installationsdialog nicht wie Chrome an.

## Offline-Nutzung

Beim ersten Besuch mit Internetverbindung werden die lokale HTML-Datei, das Spiel-JavaScript, das Manifest und die Icons zwischengespeichert. Danach kann FC 28 aus dem App-Startbildschirm auch ohne Internetverbindung geöffnet werden. Für die erste Installation und den ersten Cache-Aufbau ist eine Internetverbindung erforderlich.

## Projektstruktur

```text
fc28/
├── index.html
├── app.js
├── pwa.js
├── manifest.webmanifest
├── sw.js
├── .nojekyll
├── README.md
└── icons/
    ├── fc28.svg
    ├── icon-192.png
    ├── icon-512.png
    └── icon-maskable-512.png
```

## Hinweise

- Die Touch-Steuerung erscheint auf Smartphones und Touch-Geräten.
- WebGL muss im Browser aktiviert sein.
- Die Grafikqualität hängt von Gerät, Browser und GPU ab. Eine pauschal perfekte Darstellung auf jeder Hardware lässt sich nicht garantieren.
- Änderungen an `app.js`, `index.html` oder den Icons werden nach Veröffentlichung beim nächsten Online-Aufruf aktualisiert. Für einen Cache-Neustart nach größeren Änderungen kann die Versionsnummer in `sw.js` (`fc28-pwa-v1.0.0`) erhöht werden.

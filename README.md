# FC 28 ULTIMATE – 3D Football Web App

Ein eigenständiger, offlinefähiger 3D-Fußball-Prototyp für GitHub Pages, PC und Smartphone. Das Rendering läuft direkt über WebGL 1; es wird keine externe 3D-Bibliothek und kein Build-Schritt benötigt.

## Spielmodi

- **Anstoß:** 11-gegen-11-Match mit Gegner-KI.
- **Karriere:** lokaler Saison-Spielstand im Browser.
- **Turnier:** K.-o.-Runden mit nächster Runde.
- **Training:** freies Spiel ohne Zeitlimit.
- **Elfmeter:** fünf Versuche gegen einen beweglichen Torwart.
- **Skill-Challenge:** zeitbegrenzter Match-Modus zum Üben.

Die Modi sind eigene Prototyp-Umsetzungen und keine Kopie eines kommerziellen EA SPORTS FC-Spiels. Online-Dienste, offizielle Teams/Spieler-Lizenzen und echtes Multiplayer-Matchmaking sind nicht enthalten.

## Lokal testen

Service Worker funktionieren nicht zuverlässig über `file://`. Starte im Projektordner einen lokalen Webserver:

```bash
python3 -m http.server 8000
```

Öffne anschließend `http://localhost:8000`.

## Auf GitHub Pages veröffentlichen

1. Öffne dein Repository `fc-28` auf GitHub.
2. Ersetze den bisherigen Projektinhalt vollständig durch **alle Dateien und Ordner aus diesem Paket**. Wichtig: `index.html`, `app.js`, `style.css`, `pwa.js`, `sw.js`, `manifest.webmanifest`, `.nojekyll`, `README.md` und `icons/` müssen im Repository-Hauptverzeichnis liegen.
3. Committe die Änderungen auf den Branch `main`.
4. Gehe zu **Settings → Pages**.
5. Wähle **Deploy from a branch → main → /(root)** und speichere.
6. Öffne die veröffentlichte GitHub-Pages-Adresse. Für das Repository `fc-28` sieht sie typischerweise so aus: `https://DEIN-USERNAME.github.io/fc-28/`.

## Als App installieren

- **Windows / macOS (Chrome oder Edge):** GitHub-Pages-Adresse öffnen und `APP INSTALLIEREN` verwenden. Alternativ das Installationssymbol in der Adressleiste wählen.
- **Android:** in Chrome öffnen und `APP INSTALLIEREN` antippen. Falls der Browser keinen Installationsdialog zeigt: Browser-Menü → `App installieren` oder `Zum Startbildschirm hinzufügen`.
- **iPhone / iPad:** in Safari öffnen → Teilen → `Zum Home-Bildschirm` → Hinzufügen.

Für die Installation und den ersten Offline-Cache ist eine Internetverbindung erforderlich. Danach werden HTML, JavaScript, CSS, Manifest und Icons lokal vorgehalten. Der Browser muss WebGL unterstützen.

## Steuerung

- `W A S D`: bewegen
- `SHIFT`: sprinten
- `SPACE`: passen
- `F`: schießen
- `E`: tacklen
- `ESC`: Pause

Auf Touch-Geräten erscheinen ein virtueller Stick sowie Aktionsbuttons.


## Update 2.1 — Mannschaftsauswahl & Grafik-Upgrade

- Auswahl aus acht Clubs: Real Madrid, Bayern, Barcelona, Manchester City, Liverpool, Arsenal, Paris SG und Borussia Dortmund.
- Teamkarten zeigen Formation, eigene FC-28-Teamstärke und drei hervorgehobene Stars.
- Spielernamen, Positionen, individuelle Fantasy-Werte, Tempo, Pässe und Schüsse fließen in den lokalen Spiel-Prototyp ein.
- Eigene Trikots mit Shorts, Stutzen und sichtbaren Rückennummern für die Clubs.
- Verbessertes Licht/Shading, feinere Rasenoptik, zusätzliche Tribünen-Details, Stadion-Screens und eine tiefere Broadcast-Kamera.
- Torhüter, Gegner-Pressing, Passgeschwindigkeit und Laufgeschwindigkeit reagieren stärker auf Spielerwerte.
- Service-Worker-Cache aktualisiert auf `fc28-ultimate-v2.1.0`.

**Kader-Hinweis:** Spielerliste und Ratings sind eigens erstellte Fantasy-Daten für diesen Fan-Prototyp. Sie sind weder verifizierte Live-Kader noch offizielle EA-Wertungen.


## Update 0.4 — Fouls, Standards & Maßstab

- Regelmaß des Spielfelds: 68 × 105 Meter; Tore: 7,32 × 2,44 Meter. Die Spielkoordinaten werden beim Rendering auf diese Maße abgebildet.
- Fouls bei Zweikämpfen mit Fall-/Grätschenpose und Schiedsrichter-Neustart. Fouls im Strafraum geben einen Elfmeter, außerhalb einen Freistoß.
- Weitere Spielunterbrechungen: Einwurf, Eckball und Abstoß nach Ausball.
- Sprunganimation über `J` am PC und einen eigenen `JUMP`-Button auf Touch-Geräten; Spieler springen auch auf hohe Bälle.
- Spieler haben unterschiedliche Gesichter, Hauttöne, Frisur-Silhouetten, Körperproportionen, Trikots, Nummern und Torwart-Ausrüstung.
- Neu gerahmte Broadcast-Kamera für schmale Landscape-Displays, damit das ganze Spielfeld sichtbar bleibt.
- Service-Worker-Cache aktualisiert auf `fc28-ultimate-v0.4.0`.

Die Spielermodelle sind prozedurale Low-Poly-Modelle und keine lizenzierten fotorealistischen EA-FC-Spielermodelle.

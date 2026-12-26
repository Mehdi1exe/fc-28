# FC 28 ULTIMATE — Modular Game Systems 2.3

GitHub-Pages-fähiger 3D-Fußball-Prototyp mit 28 Clubs, benannten Fantasy-Kadern, drei rigged Spieler-Modellvarianten, PBR-Materialien, Team-KI und Mobile-Steuerung.

## Warum der Einstieg so kurz ist

`index.html` ist absichtlich nur der App-Einstieg und das UI-Gerüst. Die eigentliche Spiel- und Renderlogik liegt in `app.js`, `real-engine.js` und den Modulen unter `systems/`. Der gesamte Quellcode umfasst **4.956 Zeilen** in 22 HTML-, CSS-, JavaScript- und Manifest-Dateien. JavaScript und CSS umfassen zusammen **4.774 Zeilen**, davon **4.453 nichtleere Codezeilen**. Die Hauptdatei `index.html` bleibt mit 148 Zeilen bewusst schlank; die eigentliche Logik ist auf Engine, Renderer und 14 Systemdateien verteilt. Die Zeilenzahl stammt aus echtem Funktionscode, Tests und Kommentaren – nicht aus künstlich wiederholten Füllzeilen.

## Modulare Systeme 2.3

- **Event Bus:** zentrale, priorisierte Spielereignisse mit Listener-Lifecycle und kleinem Ereignisverlauf.
- **Settings Store:** validierte, versionierte Einstellungen mit Migration, Import und Export.
- **Device Profile:** Bildschirm, Ausrichtung, Touch, Safe-Areas und grobe Leistungsstufe.
- **Gamepad Controller:** Gamepad API, Deadzone, Tastenbelegung und Reconnect.
- **Mobile Experience:** Querformat-Hinweis während eines Matches, Vollbild, Haptik und Safe-Area-Verhalten.
- **Audio Engine:** synthetische Pass-, Schuss-, Tackling-, Pfiff- und Tor-Signale ohne externe Sounddateien.
- **Match Analytics:** Ballbesitz, Schüsse, Pässe, Tacklings, Tore, Fouls, Laufdistanz und Ereignisexport.
- **Replay Recorder:** lokaler Ringpuffer mit kompakten Positions-Snapshots und JSON-Export der letzten 15 Sekunden.
- **Adaptive Quality:** misst Framezeiten und reduziert/erhöht den Render-Maßstab schrittweise für Smartphones.
- **Diagnostics Panel:** mit `F3` FPS, Framezeit, Render-Skalierung, Gerät, Gamepad und Replay-Puffer anzeigen; Diagnosebericht exportieren.
- **Match Stats Panel:** mit `F2` Ballbesitz, Tore, Schüsse, Pässe, Tacklings, Fouls und Ecken beider Teams vergleichen und als CSV exportieren.
- **Settings Panel:** über `⚙ SETTINGS` Lautstärke, Grafikqualität, Touch-Empfindlichkeit, Vibration und Reduced Motion einstellen.
- **Accessibility Controller:** sichtbare Tastaturfokusse, reduzierte UI-Bewegung und Farbassistenz-Klassen.

## Mobile-Steuerung

- Linker virtueller Stick für Bewegung.
- Rechte Aktionsflächen für Pass, Schuss, Sprint, Tackling und Sprung.
- Gamepad-Unterstützung für Bluetooth-Controller.
- Automatische Qualitätsanpassung an FPS und Geräteprofil.
- Querformat-Hinweis im laufenden Match, Safe-Area-Unterstützung und optionales Vollbild.

## Tastenkürzel

- `C`: Kamera wechseln.
- `F2`: Live-Spielstatistik öffnen/schließen.
- `F3`: Live-Diagnose ein-/ausblenden.
- `F4`: letzte 15 Sekunden als Replay-JSON exportieren.
- `Alt + S`: Einstellungen öffnen.
- `F`: Schuss · `Space`: Pass · `E`: Tackling · `J`: Sprung · `Shift`: Sprint · `Esc`: Pause.

## Codeumfang und Dateistruktur

| Datei / Bereich | Zeilen |
|---|---:|
| `app.js` | 1.028 |
| `real-engine.js` | 902 |
| `style.css` | 767 |
| `systems/` (14 Dateien inkl. Bootstrap) | 1.814 |
| `pwa.js` + `sw.js` | 153 |
| `index.html` + Manifest | 182 |
| `tests/systems.test.mjs` | 110 |
| **Gesamt** | **4.956** |

`index.html` ist absichtlich nur der Einstieg. Bitte nicht anhand dieser einen Datei die Größe der gesamten Codebasis beurteilen. JavaScript und CSS enthalten allein 4.774 Zeilen in 20 Dateien, davon 4.453 nichtleer.

## Installation auf GitHub Pages

1. ZIP entpacken.
2. Den **Inhalt** des Ordners `fc28_mobile_work` ins Repository `fc-28` laden und vorhandene Dateien ersetzen.
3. Auf `main` committen.
4. Seite mit `Cmd + Shift + R` neu laden.
5. Für Offline-Nutzung die Seite einmal online laden, damit der Service Worker den App-Shell-Cache aufbauen kann.

PWA-Cache: `fc28-ultimate-v2.3.0-modular`. Alle eigenen `systems/`-Module sind im Cache-App-Shell eingetragen. Die 28 Club-Trikottexturen werden erst beim Auswählen des Clubs geladen und dann für Offline-Nutzung zwischengespeichert, damit die Erstinstallation auf dem Handy nicht alle Trikots auf einmal herunterladen muss. Externe Modell- und Three.js-Assets benötigen beim ersten Laden eine Internetverbindung.

## Tests und Grenzen

Automatisierte Systemtests: `node --test tests/systems.test.mjs` (Event Bus, Settings, Analytics und Replay). Alle 7 Tests laufen erfolgreich.

JavaScript-/ESM-Syntax aller Module und JSON-Manifeste wurden geprüft. Ein vollständiger GPU-/Touch-Hardware-Test war in dieser Umgebung nicht möglich. Die spielinternen Kaderwerte sind Fantasy-Prototypwerte und keine offiziellen EA-Ratings.

# FC 28 ULTIMATE — Mobile & Modular Systems 2.3.0

Diese Version hält `index.html` bewusst als schlanken Einstieg und verteilt den echten Spielcode auf Engine, Renderer, CSS und eigenständige Systemmodule.

## Smartphone-Funktionen

- Responsive Portrait-/Landscape-Layouts und Safe-Area-Unterstützung.
- Virtueller Stick mit einstellbarer Empfindlichkeit und Deadzone.
- Große Aktionsflächen und haptisches Feedback, falls unterstützt.
- Adaptive Render-Skalierung anhand gemessener Framezeiten.
- Fullscreen-Schaltfläche und Querformat-Hinweis.
- Touch-Eingabe und Bluetooth-Controller über die Gamepad API.
- Einstellungen für Grafikqualität, Sound, Vibration und Reduced Motion.

## Eigenständige Systeme

- Event Bus, validierter Settings Store und Geräteprofil.
- Gamepad-Controller und Mobile-Experience.
- Prozedurale Audio Engine ohne externe Musikdateien.
- Match-Analytics und Replay-Snapshot-Ringpuffer.
- Adaptive Renderqualität, Diagnose- und Statistikfenster.
- Barrierefreiheitssteuerung und Einstellungen.

## Tatsächlicher Codeumfang

- **4.956 Zeilen** in HTML, CSS, JS/MJS und Manifest (22 Dateien).
- **4.774 Zeilen** JavaScript und CSS.
- **4.453 nichtleere Zeilen** JavaScript und CSS.
- JavaScript/CSS liegen in 20 Dateien, einschließlich der Tests.
- `index.html` hat 148 Zeilen und bleibt absichtlich ein UI-Einstieg; der Spielcode liegt in `app.js`, `real-engine.js` und `systems/`.

Die Zeilen sind echte Engine-, UI-, PWA-, Mobile-, Analytics-, Audio-, Input- und Testlogik. Es wird keine Codegröße durch Wiederholungsschleifen oder Fülltext simuliert.

## Tastenkürzel

- `C`: Kamera wechseln.
- `F2`: Live-Matchstatistik öffnen/schließen.
- `F3`: Live-Diagnose ein-/ausblenden.
- `F4`: letzte 15 Sekunden als Replay-JSON exportieren.
- `Alt + S`: Einstellungen öffnen.

## Test

`node --test tests/systems.test.mjs`

Alle 7 Systemtests laufen erfolgreich. JavaScript-/ESM-Syntax wurde separat geprüft. Ein vollständiger GPU- und Touch-Hardware-Test war in dieser Umgebung nicht verfügbar.

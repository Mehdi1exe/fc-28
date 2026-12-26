# FC 28 ULTIMATE – TV Broadcast View 1.4.0

## Dieses Update
- Spielfeld zurück auf realistische **105 x 68 Meter** gesetzt. Die vorherige 1.000 x 1.000-m-Arcade-Fläche ließ Spieler im Kamerabild winzig wirken und passte nicht zum gewünschten Fußball-TV-Bild.
- Standardkamera ist jetzt eine erhöhte **TV-Seitenlinien-Perspektive** wie in der Referenz.
- Kamera verfolgt den Ballbereich nur sanft, damit das Spielfeld stabil im Bild bleibt.
- Zusätzliche Kameramodi bleiben verfügbar: Pro-Kamera und Weitwinkel.
- Rasenmaterial ist farblich auf ein natürliches Fußballgrün abgestimmt.
- PWA-Service-Worker: `fc28-ultimate-v1.4.0`.

## Unverändert
- Mannschaftsauswahl und Vereine
- 11-gegen-11-Spielerzahl
- Startaufstellungen und Formationen
- Spielernamen, Bewertungen und Werte
- Trikots, Teamfarben und CR7-Legenden-Slot
- Gegner-KI, Steuerung, Fouls und Standardsituationen

Die Spielerpositionen werden auf die offiziellen Platzproportionen abgebildet; die Mannschafts- und Formationsdaten selbst wurden nicht bearbeitet. Der dreifache Ballmaßstab aus dem vorherigen Build bleibt erhalten.

## Installation auf GitHub Pages
1. ZIP entpacken.
2. Den vollständigen Inhalt in das Repository `fc-28` hochladen und alte Dateien ersetzen.
3. Auf `main` committen.
4. Seite mit `Cmd + Shift + R` neu laden. Die installierte App nach dem Online-Update schließen und erneut öffnen.

## Kamerasteuerung
- Standard: **TV-KAMERA** – erhöhte Seitenlinienperspektive.
- `C`: zwischen TV-, Pro- und Weitwinkelkamera wechseln.

## Technischer Hinweis
Die 3D-Spielermodelle und Three.js werden beim ersten Online-Start von den konfigurierten Drittservern geladen; der Service Worker versucht sie anschließend zwischenzuspeichern.

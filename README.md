# FC 28 ULTIMATE – PRO MATCH UPDATE 2.0

GitHub-Pages-fähiger 3D-Fußball-Prototyp mit 28 Clubs, benannten Kadern, PBR-Materialien und koordinierter Team-KI.

## Update 2.0.1
- Tore in beiden Renderern auf 14,64 m Breite × 4,88 m Höhe und 4,6 m Netztiefe vergrößert.
- Spieler-Kits werden als eigenständige, sichtbare 3D-Trikot-Shells über den Modellvarianten gerendert: Trikot, Ärmel, Shorts, Stutzen, Schuhe, Nummer vorn/hinten und Brustwappen.
- Armbewegungen sind prozedural animiert und folgen Lauf-/Sprintintensität sowie den Spielerwerten.
- Team-KI: Vorwärtsläufe, Passoptionen, Schussentscheidungen, Pressing, Defensivstaffelung und zweite Bälle.
- KI-Passrichtung korrigiert; Gegnerdruck wird gegen das gegnerische Team bewertet.
- 28 Club-Kit-Texturen plus Rasen-, Tribünen-, Stoff-, Haut- und Ballmaterialien sind echte verwendete Assets, keine Fülldaten.
- 160 × 105 m Arcade-Spielfeld, Ballgröße und Kader/Spielerwerte bleiben erhalten.

## Installation auf GitHub Pages
1. ZIP entpacken.
2. Gesamten Inhalt dieses Ordners in das Repository `fc-28` hochladen und vorhandene Dateien ersetzen.
3. Auf `main` committen.
4. Seite mit `Cmd + Shift + R` neu laden.

PWA-/Offline-Cache: `fc28-ultimate-v2.0.1`. Die Basistexturen werden beim Installieren vorgeladen; Club-Trikots werden bei der Auswahl geladen und anschließend on-demand offline gecacht. Die drei rigged Spieler-Modelle werden weiterhin vom dokumentierten Modellhost bezogen.

## Steuerung
WASD bewegen · SHIFT sprinten · SPACE passen · F schießen · E tacklen · J springen · C Kamera · ESC Pause.

## Hinweis
Spielerwerte und Kaderbewertungen sind Fan-Prototypwerte und keine offiziellen EA-Ratings. Die Trikottexturen sind eigens generierte generische Club-Farbdesigns; sie sind keine offiziellen Merchandising-Reproduktionen.

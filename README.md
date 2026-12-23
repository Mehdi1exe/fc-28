# FC 28 ULTIMATE — Realism & Camera Update 0.5

Fan-made WebGL football prototype. Not affiliated with EA SPORTS.

## Neuerungen in 0.5
- Niedrigere, dynamische TV-Kamera mit Ballverfolgung und sanftem Schwenk/Zoom.
- Drei Kamera-Presets: TV-Kamera, Pro-Kamera (hinter dem gesteuerten Spieler) und Weitwinkel. Umschalten per `C` oder über die Kamera-Schaltfläche.
- Überarbeitete, menschenähnlichere 3D-Spielermodelle: geformter Oberkörper, getrennte Beine, Knie, Unterarme, Hände, Boots, Augen, Nase, Mund, Ohren, Haarvarianten und Bartvarianten.
- Natürlichere Laufbewegung mit gegenläufigem Arm- und Beinschwung.
- Bestehende Mannschaftsauswahl, Fouls, Sprünge, Freistöße, Elfmeter, Einwürfe, Eckbälle, Modi und PWA-Installation bleiben erhalten.

## GitHub Pages
1. Repository öffnen.
2. Inhalt dieses Ordners vollständig in den Repository-Root hochladen und alte Dateien ersetzen.
3. `Settings → Pages → Deploy from a branch → main → /(root)` wählen.
4. Seite neu laden. Falls die installierte App noch alte Dateien zeigt: App schließen, online erneut öffnen und einmal neu laden, damit der Service Worker `fc28-ultimate-v0.5.0` übernimmt.

## Steuerung
- `WASD`: bewegen · `SHIFT`: sprinten · `SPACE`: passen · `F`: schießen
- `E`: Tackling · `J`: springen · `C`: Kamera wechseln · `ESC`: Pause

## Hinweis zur Grafik
Die Spielermodelle sind prozedural erzeugte WebGL-Meshes. Sie sind deutlich detaillierter und anatomischer als einfache Kugelfiguren, aber keine fotorealistischen 3D-Scans oder EA-FC-Spielermodelle. Für fotorealistische Menschen wären externe, lizenzierte, rigged 3D-Charaktermodelle und passende Animationsdateien erforderlich.


## Material- und Grafikpaket 0.6

Das Update enthält fünf lokal gespeicherte, tatsächlich im WebGL-Shader verwendete Materialkarten: hochauflösende Rasenstruktur, Trikot-Gewebe, dezente Haut-Mikrostruktur, Stadion-Sitzmaterial und Ballleder. Die Dateien werden vom Service Worker mit in den Offline-Cache aufgenommen. Es werden keine externen CDN-Assets benötigt.

Für die Texturen wurde ein triplanares Mapping eingesetzt, damit auch die prozeduralen 3D-Meshes ohne zusätzliche UV-Daten sichtbare Oberflächenstruktur erhalten.

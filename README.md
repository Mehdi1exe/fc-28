# FC 28 ULTIMATE – Mega Field 1.3.1

## Dieses Update
- Mega-Spielfeld: **1.000 × 1.000 Meter** (Arcade-Modus, absichtlich kein Regelmaß-Fußballplatz).
- Fußballer bleiben ungefähr 1,9 m groß; dadurch erscheinen sie im Verhältnis zum riesigen Feld kleiner.
- Ballradius: **0,36 m statt 0,12 m** im lokalen Spielsystem – exakt dreifach. Das 3D-Modell verwendet denselben dreifachen Maßstab.
- Spielfeldmarkierungen, Tore, Strafräume, Strafstoßpunkt, Torwartpositionen und Aus-Linien sind auf die Mega-Feld-Koordinaten abgestimmt.
- Kamera: echte Draufsicht mit korrektem Kamera-Up-Vektor, großem Sichtweitenbereich und angepasstem Nebel.
- PWA-Service-Worker: `fc28-ultimate-v1.3.1`.

## Installation auf GitHub Pages
1. ZIP entpacken.
2. Den vollständigen Inhalt des Ordners in das Repository `fc-28` hochladen und alte Dateien ersetzen.
3. Auf `main` committen.
4. Seite online mit `Cmd + Shift + R` neu laden. Die installierte App nach dem Online-Update schließen und erneut öffnen.

## Technischer Hinweis
Das Mega-Feld ist ein bewusst übergroßer Arcade-Spielplatz. Es ist nicht mit offiziellen Fußballfeldmaßen vergleichbar. Die 3D-Modelle und Three.js werden beim ersten Online-Start von den konfigurierten Drittservern geladen; der Service Worker versucht sie danach für Offline-Starts zwischenzuspeichern.

---

## Third-party assets

See `THIRD_PARTY_ASSETS.md` for source and license information.

# FC 28 – echtes 3D-Projekt (Unreal Engine 5.9)

**Das ist kein HTML-Canvas-Spiel.** Dieses Paket enthält ein natives Unreal-Engine-C++-Projekt. Die Match-Szene wird im Spiel aus dreidimensionalen Actors und Static-Mesh-Komponenten aufgebaut.

## Enthalten

- 3D-Fußballfeld mit Begrenzungen, Mittelkreis, Strafräumen und einfachen Stadionrängen
- Vier Flutlichtmasten mit echten Lichtkomponenten
- 22 dreidimensionale Spieler-Platzhalter (11 gegen 11)
- Steuerbarer Spieler mit Third-Person-Kamera
- Einfache KI für die restlichen Spieler
- Physikalischer Ball mit Masse, Schwerkraft, Impuls und Rotation
- Zwei Tore mit Overlap-Erkennung und Spielstand
- HUD mit Spielstand, Spielzeit und Tastaturhilfe
- Passen, Schießen, Sprinten und Tackling-Aktion

## Öffnen auf dem Mac

1. Installiere **Unreal Engine 5.9** über den Epic Games Launcher.
2. Installiere Xcode und akzeptiere die Xcode-Lizenzbedingungen, damit Unreal C++ für macOS bauen kann.
3. Entpacke `FC28_Unreal_5.9_3D_Source.zip` vollständig.
4. Öffne `FC28.uproject` mit Unreal Engine 5.9.
5. Wenn Unreal fragt, ob C++-Module gebaut werden sollen, bestätige **Yes / Build**.
6. Starte im Editor mit **Play**.

Alternativ kannst du `Open-FC28.command` doppelklicken. Falls macOS die Datei blockiert, öffne sie über Rechtsklick → Öffnen.

## Steuerung

| Taste | Aktion |
|---|---|
| W / A / S / D | Bewegen |
| Linke Shift-Taste | Sprinten |
| Leertaste | Passen |
| F | Schießen |
| E | Tackling-Aktion |
| Maus | Kamera drehen |

Passen, Schießen und Tackling funktionieren, wenn der Ball in der Nähe des gesteuerten Spielers ist.

## Wichtig: ehrlicher Entwicklungsstand

Das ist ein **echter 3D-Prototyp mit spielbaren Grundmechaniken**, aber **kein fertiges AAA-Spiel** und noch kein fertiges Fußballspiel. Die Spieler bestehen aus einfachen 3D-Platzhalter-Meshes und einer kleinen prozeduralen Laufbewegung. Es fehlen aktuell hochwertige Skelettmodelle, Motion-Capture-Animationen, Torwart-KI, vollständige Teamtaktik, Karriere, Ultimate Team, Clubs, Online-Multiplayer, Crossplay, Kommentatoren und die finalen Audio-/Stadion-Assets.

Die Unreal-Engine-Installation, Xcode und ein Mac sind nötig, um das Projekt lokal zu kompilieren und zu starten. **GitHub Pages kann dieses native Unreal-Projekt nicht direkt ausführen.** Du kannst die Quelldateien auf GitHub speichern; für einen Browser-Build muss das Projekt anschließend mit Unreal 5.9 für Web/WASM gepackt und separat getestet werden.

## Technik

- Engine: Unreal Engine 5.9
- Sprache: C++
- Laufzeitmodule: Core, CoreUObject, Engine, InputCore
- Keine externen Marketplace- oder EA-FC-Assets
- Einstiegspunkt: `Source/FC28/Private/FC28GameMode.cpp`

## Prüfen

Die Python-Strukturtests prüfen Projektversion, Modul, Standard-GameMode, Eingaben, zentrale Gameplay-Komponenten und die korrekte Kennzeichnung als Platzhalter-Prototyp:

```bash
python3 -m pytest -q tests/test_project_contract.py
```

Diese Tests ersetzen keinen Unreal-C++-Build. In dieser Erstellungsumgebung ist Unreal Engine nicht installiert; ein Editor-Build konnte hier daher nicht ausgeführt werden.

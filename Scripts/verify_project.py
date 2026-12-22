#!/usr/bin/env python3
"""Quick structural verification for the FC 28 Unreal source package."""
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / "FC28.uproject"


def main() -> int:
    data = json.loads(PROJECT.read_text(encoding="utf-8"))
    assert data.get("EngineAssociation") == "5.9", "Expected Unreal Engine 5.9"
    assert any(module.get("Name") == "FC28" for module in data.get("Modules", [])), "Missing FC28 module"
    required = [
        "Source/FC28/FC28.Build.cs",
        "Source/FC28/Private/FC28GameMode.cpp",
        "Source/FC28/Private/FootballPlayer.cpp",
        "Source/FC28/Private/FootballBall.cpp",
        "Source/FC28/Private/FootballGoal.cpp",
        "Source/FC28/Private/FootballPitch.cpp",
        "Source/FC28/Private/FC28HUD.cpp",
        "README_DE.md",
    ]
    missing = [p for p in required if not (ROOT / p).is_file()]
    assert not missing, f"Missing files: {missing}"
    print(f"Project contract OK: UE {data['EngineAssociation']}, {len(required)} core files present.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

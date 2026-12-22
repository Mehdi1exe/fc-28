# FC 28 3D Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a real Unreal Engine 5.9 C++ 3D football prototype that replaces the misleading 2D web demo.

**Architecture:** GameMode spawns the full match scene at runtime. Dedicated Actors own the pitch, players, ball, goals, and HUD. The user possesses one player; remaining players use simple formation/chaser AI.

**Tech Stack:** Unreal Engine 5.9, C++, Core/CoreUObject/Engine/InputCore.

**Spec:** `docs/superpowers/specs/2026-12-22-fc28-3d-design.md`

## Global Constraints
- Use EngineAssociation `5.9`.
- Use original FC 28 placeholder branding only; no EA assets or official EA marks.
- Create actual 3D actors and physics; do not call a 2D canvas drawing a 3D game.
- State clearly that Unreal compilation and runtime validation require the user's Mac with Unreal Engine 5.9 and Xcode.

## Review Focus
- Missing engine mesh/material references must fail gracefully rather than crash.
- Goal overlaps must not award multiple goals for one ball entry.
- A paused/ended session must not silently corrupt score state.
- AI must not seize possession from the player's controlled pawn.
- Project paths and input mappings must work without absolute local paths.

---

### Task 1: Project contract and config
**Files:** `FC28.uproject`, `Config/*.ini`, `Source/FC28/*.cs`, `tests/test_project_contract.py`.
- [ ] Add failing structural tests for engine version, module, gameplay mode, and controls.
- [ ] Run tests and confirm missing project contract fails.
- [ ] Add the Unreal project and build configuration.
- [ ] Run tests and confirm the project contract passes.

### Task 2: 3D world and football gameplay
**Files:** `Source/FC28/Public/*.h`, `Source/FC28/Private/*.cpp`.
- [ ] Test expected actor classes and gameplay seams with source-contract assertions.
- [ ] Run tests and confirm the source contract fails before implementation.
- [ ] Implement pitch, 22 players, ball physics, goals, input, simple AI, camera, and HUD.
- [ ] Run the full structural test suite.

### Task 3: User handoff and packaging
**Files:** `README_DE.md`, `Open-FC28.command`, `.gitignore`, `Scripts/verify_project.py`.
- [ ] Add German Mac setup/run guide and honest limitations.
- [ ] Verify project JSON, required files, controls, source references, and ZIP contents.
- [ ] Package source project and verification report.

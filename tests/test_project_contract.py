import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_project_targets_unreal_59_and_declares_cpp_module():
    project = json.loads((ROOT / "FC28.uproject").read_text())
    assert project["EngineAssociation"] == "5.9"
    assert any(m["Name"] == "FC28" and m["Type"] == "Runtime" for m in project["Modules"])


def test_default_game_mode_is_fc28_native_game_mode():
    config = (ROOT / "Config/DefaultEngine.ini").read_text()
    assert "/Script/FC28.FC28GameMode" in config


def test_controls_cover_movement_sprint_pass_shoot_tackle_and_camera():
    config = (ROOT / "Config/DefaultInput.ini").read_text()
    for key in ("MoveForward", "MoveRight", "Sprint", "Pass", "Shoot", "Tackle", "Turn", "LookUp"):
        assert key in config


def test_gameplay_source_has_physics_goals_22_players_and_hud():
    files = {
        p.name: p.read_text()
        for p in (ROOT / "Source/FC28/Private").glob("*.cpp")
    }
    joined = "\n".join(files.values())
    for token in (
        "SetSimulatePhysics(true)",
        "RegisterGoal",
        "AFootballPlayer",
        "AFootballBall",
        "AFootballGoal",
        "AFC28HUD",
        "Possess(",
        "BluePositions",
        "RedPositions",
    ):
        assert token in joined


def test_readme_does_not_claim_a_finished_aaa_game():
    readme = (ROOT / "README_DE.md").read_text().lower()
    assert "platzhalter" in readme
    assert "kein fertiges aaa-spiel" in readme
    assert "github pages" in readme


def test_pitch_has_a_physical_ground_for_players_and_ball():
    pitch = (ROOT / "Source/FC28/Private/FootballPitch.cpp").read_text()
    assert 'Name == TEXT("PitchBase")' in pitch
    assert 'SetCollisionProfileName(TEXT("BlockAll"))' in pitch


def test_goal_frame_posts_are_not_only_visual_meshes():
    goal = (ROOT / "Source/FC28/Private/FootballGoal.cpp").read_text()
    assert 'Part->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics)' in goal
    assert 'Part->SetCollisionProfileName(TEXT("BlockAll"))' in goal


def test_match_starts_with_exactly_eleven_players_per_team():
    import re
    source = (ROOT / "Source/FC28/Private/FC28GameMode.cpp").read_text()
    for team in ("BluePositions", "RedPositions"):
        match = re.search(rf"const TArray<FVector> {team} = \{{(.*?)\n    \}};", source, re.S)
        assert match, f"Missing {team} formation"
        assert len(re.findall(r"FVector\(", match.group(1))) == 11


def test_goal_overlap_is_guarded_against_duplicate_scoring():
    goal = (ROOT / "Source/FC28/Private/FootballGoal.cpp").read_text()
    assert "if (bGoalTriggered || !Cast<AFootballBall>(OtherActor)) return;" in goal
    assert "bGoalTriggered = false;" in goal


def test_procedural_run_cycle_swings_limbs_forward_and_back():
    player = (ROOT / "Source/FC28/Private/FootballPlayer.cpp").read_text()
    assert "SetRelativeRotation(FRotator(Swing, 0.0f, 0.0f))" in player


def test_runtime_stadium_lights_use_movable_mobility():
    pitch = (ROOT / "Source/FC28/Private/FootballPitch.cpp").read_text()
    assert pitch.count("SetMobility(EComponentMobility::Movable)") >= 3

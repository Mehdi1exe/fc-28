import test from "node:test";
import assert from "node:assert/strict";
import { EventBus } from "../systems/core/event-bus.js";
import { SettingsStore } from "../systems/core/settings-store.js";
import { MatchAnalytics } from "../systems/match/match-analytics.js";
import { ReplayRecorder } from "../systems/match/replay-recorder.js";

test("EventBus sends events by priority and keeps a bounded history", () => {
  const bus = new EventBus({ historyLimit: 2 });
  const calls = [];
  bus.on("play", () => calls.push("normal"));
  bus.on("play", () => calls.push("first"), { priority: 10 });
  bus.emit("play", { value: 1 });
  bus.emit("play", { value: 2 });
  bus.emit("play", { value: 3 });
  assert.deepEqual(calls, ["first", "normal", "first", "normal", "first", "normal"]);
  assert.equal(bus.getRecent("play", 8).length, 2);
  assert.equal(bus.listenerCount("play"), 2);
});

test("EventBus once listener runs exactly once and can be removed", () => {
  const bus = new EventBus();
  let hits = 0;
  bus.once("goal", () => hits++);
  bus.emit("goal");
  bus.emit("goal");
  assert.equal(hits, 1);
  assert.equal(bus.listenerCount("goal"), 0);
});

test("SettingsStore validates values and produces a portable export", () => {
  const store = new SettingsStore();
  store.set("volume", 5, { persist: false });
  store.set("touchSensitivity", 0.1, { persist: false });
  store.set("quality", "ultra", { persist: false });
  assert.equal(store.get("volume"), 1);
  assert.equal(store.get("touchSensitivity"), 0.55);
  assert.equal(store.get("quality"), "auto");
  const exported = store.export();
  assert.equal(exported.product, "FC 28 ULTIMATE");
  assert.equal(exported.settings.muted, false);
});

test("SettingsStore rejects unknown setting keys", () => {
  const store = new SettingsStore();
  assert.throws(() => store.set("unlisted", 1), /Unknown FC28 setting/);
});

test("MatchAnalytics records actions, goals and sampled movement", () => {
  const state = {
    score: [0, 0],
    player: { x: 0, z: 0, sprinting: false },
    ballOwnerTeam: 0,
    ball: { x: 0, y: 0.3, z: 0 },
    players: [],
  };
  const game = { getSnapshot: () => structuredClone(state) };
  const analytics = new MatchAnalytics({ game, bus: null });
  analytics.recordAction({ action: "pass", team: 0 });
  analytics.recordAction({ action: "shoot", team: 1 });
  analytics.recordGoal({ team: 0 });
  const firstSample = performance.now() + 250;
  analytics.sample(firstSample);
  state.player.x = 2;
  analytics.sample(firstSample + 350);
  const summary = analytics.getSummary();
  assert.equal(summary.teams[0].passes, 1);
  assert.equal(summary.teams[1].shots, 1);
  assert.equal(summary.teams[0].goals, 1);
  assert.ok(summary.teams[0].distance > 0);
  assert.equal(summary.possession[0], 100);
});

test("ReplayRecorder keeps ordered snapshots in a circular buffer", () => {
  let sequence = 0;
  const game = {
    getSnapshot() {
      sequence++;
      return {
        score: [sequence, 0],
        ball: { x: sequence, y: 0.36, z: -sequence },
        ballOwnerTeam: sequence % 2,
        player: { x: sequence * 0.5, y: 0, z: 2, dir: 0.25 },
        players: [{ x: sequence, z: 2, team: 0, number: 9, user: true }],
      };
    },
  };
  const recorder = new ReplayRecorder({ game, analytics: null, bus: null, capacity: 3, sampleRate: 8 });
  recorder.capture(performance.now());
  recorder.capture(performance.now() + 125);
  recorder.capture(performance.now() + 250);
  recorder.capture(performance.now() + 375);
  const frames = recorder.getFrames();
  assert.equal(frames.length, 3);
  assert.equal(frames[0].score[0], 2);
  assert.equal(frames[2].score[0], 4);
  assert.equal(frames[2].players[0][3], 9);
});

test("Replay export contains schema version and match frame data", () => {
  const game = {
    getSnapshot: () => ({ score: [1, 0], ball: { x: 1, y: 0.36, z: 2 }, players: [], player: null }),
  };
  const recorder = new ReplayRecorder({ game, analytics: null, bus: null, capacity: 10 });
  recorder.capture(performance.now());
  const data = JSON.parse(recorder.exportJson());
  assert.equal(data.format, "fc28-replay-v1");
  assert.equal(data.frameCount, 1);
  assert.equal(data.frames[0].score[0], 1);
});

import { EventBus, GAME_EVENTS } from "./core/event-bus.js";
import { SettingsStore } from "./core/settings-store.js";
import { DeviceProfile } from "./device/device-profile.js";
import { GamepadController } from "./input/gamepad-controller.js";
import { MobileExperience } from "./device/mobile-experience.js";
import { AudioEngine } from "./audio/audio-engine.js";
import { MatchAnalytics } from "./match/match-analytics.js";
import { ReplayRecorder } from "./match/replay-recorder.js";
import { AdaptiveQuality } from "./performance/adaptive-quality.js";
import { DiagnosticsPanel } from "./ui/diagnostics-panel.js";
import { SettingsPanel } from "./ui/settings-panel.js";
import { MatchStatsPanel } from "./ui/match-stats-panel.js";
import { AccessibilityController } from "./ui/accessibility-controller.js";

function waitForGameApi(timeout = 12000) {
  if (window.FC28GameAPI) return Promise.resolve(window.FC28GameAPI);
  return new Promise((resolve, reject) => {
    const started = performance.now();
    const check = () => {
      if (window.FC28GameAPI) return resolve(window.FC28GameAPI);
      if (performance.now() - started > timeout) return reject(new Error("FC28 game API did not become ready"));
      requestAnimationFrame(check);
    };
    check();
  });
}

function relayNativeEvents(bus) {
  const mapping = {
    "fc28:game-event": (event) => {
      const detail = event.detail || {};
      if (detail.type === "action") bus.emit(GAME_EVENTS.ACTION, detail);
      if (detail.type === "goal") bus.emit(GAME_EVENTS.GOAL, detail);
      if (detail.type === "foul") bus.emit(GAME_EVENTS.FOUL, detail);
      if (detail.type === "set-piece") bus.emit(GAME_EVENTS.SET_PIECE, detail);
      if (detail.type === "mode") bus.emit(GAME_EVENTS.MODE, detail);
      if (detail.type === "pause") bus.emit(GAME_EVENTS.PAUSE, detail);
      if (detail.type === "resume") bus.emit(GAME_EVENTS.RESUME, detail);
    },
  };
  for (const [name, handler] of Object.entries(mapping)) window.addEventListener(name, handler);
  return () => Object.entries(mapping).forEach(([name, handler]) => window.removeEventListener(name, handler));
}

async function boot() {
  try {
    const game = await waitForGameApi();
    const bus = new EventBus({ historyLimit: 160 });
    const settings = new SettingsStore();
    const profile = new DeviceProfile();
    const unbindNative = relayNativeEvents(bus);

    const mobile = new MobileExperience({ profile, settings, game });
    const audio = new AudioEngine({ settings, bus });
    const analytics = new MatchAnalytics({ game, bus });
    const recorder = new ReplayRecorder({ game, analytics, bus, capacity: 480, sampleRate: 8 });
    const quality = new AdaptiveQuality({ profile, settings, bus });
    const gamepad = new GamepadController({ game, settings, bus });
    const diagnostics = new DiagnosticsPanel({ profile, quality, analytics, gamepad, recorder });
    const settingsPanel = new SettingsPanel({ settings, quality, audio, mobile });
    const matchStatsPanel = new MatchStatsPanel({ analytics });
    const replayHotkey = (event) => {
      const target = event.target;
      const editable = target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (!editable && event.key === "F4") { event.preventDefault(); recorder.download(15); }
    };
    document.addEventListener("keydown", replayHotkey, true);
    const accessibility = new AccessibilityController({ settings, profile });

    recorder.start();
    quality.start();
    window.setInterval(() => analytics.sample(), 250);
    mobile.bindActionButtons();

    const systems = {
      bus,
      settings,
      profile,
      mobile,
      audio,
      analytics,
      recorder,
      quality,
      gamepad,
      diagnostics,
      settingsPanel,
      matchStatsPanel,
      accessibility,
      destroy() {
        recorder.stop();
        quality.stop();
        gamepad.stop();
        audio.destroy();
        mobile.destroy();
        diagnostics.destroy();
        settingsPanel.destroy();
        matchStatsPanel.destroy();
        document.removeEventListener("keydown", replayHotkey, true);
        profile.destroy();
        unbindNative();
        bus.destroy();
      },
    };

    window.FC28Systems = systems;
    bus.emit(GAME_EVENTS.READY, { profile: profile.get(), settings: settings.getAll() });
    window.dispatchEvent(new CustomEvent("fc28:systems-ready", { detail: { version: "2.3.0", profile: profile.get() } }));
    console.info("FC 28 systems ready", profile.describe());
  } catch (error) {
    console.error("FC 28 systems could not boot:", error);
  }
}

boot();

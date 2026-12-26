/** Persistent settings with validation and versioned migrations. */
const PREFIX = "fc28.ultimate.";
const VERSION_KEY = `${PREFIX}settings-version`;
const CURRENT_VERSION = 3;

const DEFAULTS = Object.freeze({
  volume: 0.42,
  muted: false,
  vibration: true,
  quality: "auto",
  maxPixelRatio: 1.35,
  targetFps: 50,
  showStats: false,
  showPerformance: false,
  reducedMotion: false,
  cameraShake: 0.25,
  touchSensitivity: 1,
  joystickDeadzone: 0.12,
  autoPauseWhenHidden: true,
  showTouchHints: true,
  colorAssist: "none",
  language: "de",
});

const VALIDATORS = {
  volume: (value) => clamp(Number(value), 0, 1),
  muted: Boolean,
  vibration: Boolean,
  quality: (value) => ["auto", "low", "medium", "high"].includes(value) ? value : "auto",
  maxPixelRatio: (value) => clamp(Number(value), 0.65, 2),
  targetFps: (value) => clamp(Math.round(Number(value)), 30, 60),
  showStats: Boolean,
  showPerformance: Boolean,
  reducedMotion: Boolean,
  cameraShake: (value) => clamp(Number(value), 0, 1),
  touchSensitivity: (value) => clamp(Number(value), 0.55, 1.8),
  joystickDeadzone: (value) => clamp(Number(value), 0.04, 0.32),
  autoPauseWhenHidden: Boolean,
  showTouchHints: Boolean,
  colorAssist: (value) => ["none", "protanopia", "deuteranopia", "tritanopia"].includes(value) ? value : "none",
  language: (value) => value === "de" || value === "en" ? value : "de",
};

function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function safeStorage() {
  try {
    const key = `${PREFIX}storage-test`;
    localStorage.setItem(key, "1");
    localStorage.removeItem(key);
    return localStorage;
  } catch {
    return null;
  }
}

export class SettingsStore extends EventTarget {
  constructor() {
    super();
    this.storage = safeStorage();
    this.values = { ...DEFAULTS };
    this.load();
  }

  load() {
    if (!this.storage) return this.values;
    try {
      const version = Number(this.storage.getItem(VERSION_KEY) || 0);
      const raw = JSON.parse(this.storage.getItem(`${PREFIX}settings`) || "{}");
      const migrated = this.migrate(raw, version);
      this.values = this.validateAll(migrated);
      this.storage.setItem(VERSION_KEY, String(CURRENT_VERSION));
      this.save();
    } catch (error) {
      console.warn("FC28 settings reset:", error);
      this.values = { ...DEFAULTS };
    }
    return this.values;
  }

  migrate(raw, version) {
    const next = { ...raw };
    if (version < 1 && "sound" in next) {
      next.muted = !Boolean(next.sound);
      delete next.sound;
    }
    if (version < 2 && next.quality === "ultra") next.quality = "high";
    if (version < 3 && !Number.isFinite(next.joystickDeadzone)) next.joystickDeadzone = DEFAULTS.joystickDeadzone;
    return next;
  }

  validate(key, value) {
    const validator = VALIDATORS[key];
    if (!validator) throw new Error(`Unknown FC28 setting: ${key}`);
    return validator(value);
  }

  validateAll(input) {
    const result = { ...DEFAULTS };
    for (const [key, value] of Object.entries(input || {})) {
      if (key in VALIDATORS) result[key] = this.validate(key, value);
    }
    return result;
  }

  get(key) {
    return key in this.values ? this.values[key] : undefined;
  }

  getAll() {
    return { ...this.values };
  }

  set(key, value, options = {}) {
    const normalized = this.validate(key, value);
    if (Object.is(this.values[key], normalized)) return normalized;
    const previous = this.values[key];
    this.values[key] = normalized;
    if (options.persist !== false) this.save();
    this.dispatchEvent(new CustomEvent("change", {
      detail: { key, value: normalized, previous, settings: this.getAll() },
    }));
    return normalized;
  }

  update(values, options = {}) {
    const next = this.validateAll({ ...this.values, ...values });
    const changed = [];
    for (const [key, value] of Object.entries(next)) {
      if (!Object.is(this.values[key], value)) changed.push({ key, value, previous: this.values[key] });
    }
    this.values = next;
    if (options.persist !== false) this.save();
    for (const change of changed) {
      this.dispatchEvent(new CustomEvent("change", { detail: { ...change, settings: this.getAll() } }));
    }
    return changed;
  }

  save() {
    if (!this.storage) return false;
    try {
      this.storage.setItem(`${PREFIX}settings`, JSON.stringify(this.values));
      this.storage.setItem(VERSION_KEY, String(CURRENT_VERSION));
      return true;
    } catch (error) {
      console.warn("FC28 could not persist settings:", error);
      return false;
    }
  }

  reset() {
    this.values = { ...DEFAULTS };
    this.save();
    this.dispatchEvent(new CustomEvent("reset", { detail: this.getAll() }));
    return this.getAll();
  }

  export() {
    return {
      product: "FC 28 ULTIMATE",
      version: CURRENT_VERSION,
      createdAt: new Date().toISOString(),
      settings: this.getAll(),
    };
  }

  import(data) {
    if (!data || typeof data !== "object" || !data.settings) {
      throw new TypeError("Invalid FC28 settings export");
    }
    return this.update(data.settings);
  }
}

export const settingsDefaults = DEFAULTS;

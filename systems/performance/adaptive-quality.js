/** FPS governor that lowers render scale gradually on thermally constrained phones. */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class AdaptiveQuality extends EventTarget {
  constructor({ profile, settings, bus }) {
    super();
    this.profile = profile;
    this.settings = settings;
    this.bus = bus;
    this.samples = [];
    this.lastFrame = 0;
    this.lastDecision = 0;
    this.scale = this.initialScale();
    this.targetFps = settings.get("targetFps") || profile.recommendedSettings().targetFps;
    this.running = false;
    this.frameHandle = 0;
    this.longTasks = 0;
    this.longTaskObserver = null;
    this.bindEvents();
  }

  initialScale() {
    const requested = this.settings.get("quality");
    const recommendation = this.profile.recommendedSettings().pixelRatio;
    const cap = this.settings.get("maxPixelRatio") || 1.35;
    if (requested === "low") return Math.min(0.72, cap);
    if (requested === "medium") return Math.min(0.92, cap);
    if (requested === "high") return Math.min(1.22, cap);
    return Math.min(recommendation, cap);
  }

  bindEvents() {
    this.profile.addEventListener("change", () => {
      const recommended = this.profile.recommendedSettings();
      this.targetFps = recommended.targetFps;
      this.setScale(Math.min(this.scale, recommended.pixelRatio), "device-profile");
    });
    this.settings.addEventListener("change", (event) => {
      if (event.detail.key === "quality") this.applyPreset(event.detail.value);
      if (event.detail.key === "targetFps") this.targetFps = event.detail.value;
      if (event.detail.key === "maxPixelRatio") this.setScale(Math.min(this.scale, event.detail.value), "pixel-ratio-cap");
    });
  }

  applyPreset(preset) {
    const values = { low: 0.72, medium: 0.92, high: 1.22, auto: this.profile.recommendedSettings().pixelRatio };
    this.setScale(values[preset] ?? values.auto, "quality-preset");
  }

  start() {
    if (this.running) return;
    window.FC28QualityScale = this.scale;
    this.running = true;
    this.lastFrame = performance.now();
    this.frameHandle = requestAnimationFrame((time) => this.tick(time));
    this.observeLongTasks();
  }

  observeLongTasks() {
    if (!("PerformanceObserver" in window)) return;
    try {
      this.longTaskObserver = new PerformanceObserver((list) => {
        this.longTasks += list.getEntries().length;
      });
      this.longTaskObserver.observe({ entryTypes: ["longtask"] });
    } catch { this.longTaskObserver = null; }
  }

  tick(time) {
    if (!this.running) return;
    const delta = Math.min(100, Math.max(0, time - this.lastFrame));
    this.lastFrame = time;
    if (delta > 0) {
      this.samples.push(delta);
      if (this.samples.length > 90) this.samples.shift();
    }
    if (time - this.lastDecision > 2600 && this.samples.length >= 30) this.evaluate(time);
    this.frameHandle = requestAnimationFrame((next) => this.tick(next));
  }

  evaluate(time) {
    this.lastDecision = time;
    const sorted = [...this.samples].sort((a, b) => a - b);
    const p50 = sorted[Math.floor(sorted.length * 0.5)] || 16.7;
    const p90 = sorted[Math.floor(sorted.length * 0.9)] || 20;
    const fps = 1000 / p50;
    const frameBudget = 1000 / this.targetFps;
    let next = this.scale;
    let reason = "stable";
    if (p90 > frameBudget * 1.5 || fps < this.targetFps * 0.72) {
      next -= 0.08;
      reason = "frame-time-high";
    } else if (p90 < frameBudget * 0.78 && fps > this.targetFps * 0.94) {
      next += 0.035;
      reason = "performance-headroom";
    }
    const max = this.profile.isPhone ? 1.15 : 1.75;
    this.setScale(clamp(next, 0.62, max), reason);
    this.dispatchEvent(new CustomEvent("sample", { detail: { fps, p50, p90, scale: this.scale, longTasks: this.longTasks } }));
  }

  setScale(value, reason = "manual") {
    const cap = this.settings.get("maxPixelRatio") || 1.35;
    const next = Math.round(clamp(value, 0.62, Math.min(1.8, cap)) * 100) / 100;
    if (Math.abs(next - this.scale) < 0.015) return;
    const previous = this.scale;
    this.scale = next;
    window.FC28QualityScale = next;
    this.bus?.emit("quality:change", { previous, value: next, reason });
    this.dispatchEvent(new CustomEvent("change", { detail: { previous, value: next, reason } }));
  }

  getStats() {
    const sorted = [...this.samples].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length * 0.5)] || 0;
    const p90 = sorted[Math.floor(sorted.length * 0.9)] || 0;
    return {
      fps: median ? Math.round(1000 / median) : 0,
      frameMs: Number(median.toFixed(2)),
      p90Ms: Number(p90.toFixed(2)),
      scale: this.scale,
      targetFps: this.targetFps,
      longTasks: this.longTasks,
    };
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.frameHandle);
    this.longTaskObserver?.disconnect();
    this.longTaskObserver = null;
  }
}

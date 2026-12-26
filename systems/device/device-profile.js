/** Device and viewport classification. The profile is descriptive, not a fingerprint. */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function queryMedia(query) {
  try { return window.matchMedia(query).matches; }
  catch { return false; }
}

function readMemory() {
  const value = Number(navigator.deviceMemory || 0);
  return value > 0 ? value : null;
}

function readCores() {
  const value = Number(navigator.hardwareConcurrency || 0);
  return value > 0 ? value : null;
}

export class DeviceProfile extends EventTarget {
  constructor() {
    super();
    this.media = {
      coarse: queryMedia("(pointer: coarse)"),
      fine: queryMedia("(pointer: fine)"),
      reducedMotion: queryMedia("(prefers-reduced-motion: reduce)"),
      dark: queryMedia("(prefers-color-scheme: dark)"),
      portrait: queryMedia("(orientation: portrait)"),
      standalone: queryMedia("(display-mode: standalone)"),
    };
    this.profile = this.measure();
    this.onResize = this.onResize.bind(this);
    this.onOrientation = this.onOrientation.bind(this);
    window.addEventListener("resize", this.onResize, { passive: true });
    window.addEventListener("orientationchange", this.onOrientation, { passive: true });
    window.visualViewport?.addEventListener("resize", this.onResize, { passive: true });
  }

  measure() {
    const width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1);
    const height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 1);
    const shortSide = Math.min(width, height);
    const longSide = Math.max(width, height);
    const ratio = longSide / shortSide;
    const memory = readMemory();
    const cores = readCores();
    const isTouch = this.media.coarse || navigator.maxTouchPoints > 0;
    const isPhone = isTouch && shortSide < 650;
    const isTablet = isTouch && shortSide >= 650 && shortSide < 1050;
    const isPortrait = height >= width;
    const constrained = (memory !== null && memory <= 4) || (cores !== null && cores <= 4);
    const tier = constrained ? "low" : isPhone ? "mobile" : isTablet ? "tablet" : "desktop";
    return {
      width,
      height,
      shortSide,
      longSide,
      aspectRatio: width / height,
      orientation: isPortrait ? "portrait" : "landscape",
      orientationRatio: ratio,
      isTouch,
      isPhone,
      isTablet,
      isDesktop: !isTouch,
      isStandalone: this.media.standalone || navigator.standalone === true,
      reducedMotion: this.media.reducedMotion,
      memoryGB: memory,
      cpuCores: cores,
      tier,
      pixelRatio: clamp(window.devicePixelRatio || 1, 1, 3),
      safeArea: this.readSafeArea(),
      timestamp: performance.now(),
    };
  }

  readSafeArea() {
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;inset:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);";
    document.body.appendChild(probe);
    const style = getComputedStyle(probe);
    const safeArea = {
      top: parseFloat(style.paddingTop) || 0,
      right: parseFloat(style.paddingRight) || 0,
      bottom: parseFloat(style.paddingBottom) || 0,
      left: parseFloat(style.paddingLeft) || 0,
    };
    probe.remove();
    return safeArea;
  }

  onResize() {
    const previous = this.profile;
    const next = this.measure();
    const changed = Math.abs(previous.width - next.width) > 2 || Math.abs(previous.height - next.height) > 2 || previous.orientation !== next.orientation;
    if (!changed) return;
    this.profile = next;
    this.dispatchEvent(new CustomEvent("change", { detail: { previous, current: next } }));
  }

  onOrientation() {
    window.setTimeout(() => this.onResize(), 160);
  }

  get() {
    return { ...this.profile, safeArea: { ...this.profile.safeArea } };
  }

  isLowPower() {
    return this.profile.tier === "low" || (this.profile.isPhone && this.profile.memoryGB && this.profile.memoryGB <= 4);
  }

  recommendedSettings() {
    const profile = this.profile;
    if (profile.tier === "low") return { pixelRatio: 0.8, shadows: false, crowdDensity: 0.45, effects: "low", targetFps: 30 };
    if (profile.isPhone) return { pixelRatio: 1.0, shadows: false, crowdDensity: 0.62, effects: "medium", targetFps: 45 };
    if (profile.isTablet) return { pixelRatio: 1.1, shadows: true, crowdDensity: 0.75, effects: "medium", targetFps: 50 };
    return { pixelRatio: 1.5, shadows: true, crowdDensity: 1, effects: "high", targetFps: 60 };
  }

  describe() {
    const p = this.profile;
    const type = p.isPhone ? "Smartphone" : p.isTablet ? "Tablet" : "Desktop";
    return `${type} · ${p.width}×${p.height} · ${p.tier.toUpperCase()} · ${p.orientation.toUpperCase()}`;
  }

  destroy() {
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("orientationchange", this.onOrientation);
    window.visualViewport?.removeEventListener("resize", this.onResize);
  }
}

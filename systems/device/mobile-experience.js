/** Mobile-first experience: orientation guidance, fullscreen, haptics and touch-safe UI. */
export class MobileExperience extends EventTarget {
  constructor({ profile, settings, game }) {
    super();
    this.profile = profile;
    this.settings = settings;
    this.game = game;
    this.frame = document.getElementById("frame");
    this.onOrientationChange = this.onOrientationChange.bind(this);
    this.installHint = null;
    this.hintDismissed = false;
    this.orientationNode = null;
    this.fullscreenButton = document.getElementById("fullscreen-button");
    this.bind();
    this.applyProfile(profile.get());
  }

  bind() {
    this.profile.addEventListener("change", (event) => this.applyProfile(event.detail.current));
    this.fullscreenButton?.addEventListener("click", () => this.toggleFullscreen());
    window.addEventListener("orientationchange", this.onOrientationChange);
    document.addEventListener("fullscreenchange", () => this.updateFullscreenButton());
    document.addEventListener("visibilitychange", () => this.onVisibilityChange());
    this.installHint = document.createElement("div");
    this.installHint.className = "fc28-mobile-hint";
    this.installHint.setAttribute("role", "status");
    this.installHint.setAttribute("aria-live", "polite");
    this.installHint.hidden = true;
    this.frame?.appendChild(this.installHint);
    this.createOrientationHint();
  }

  createOrientationHint() {
    this.orientationNode = document.createElement("div");
    this.orientationNode.className = "fc28-orientation-hint";
    this.orientationNode.innerHTML = "<div class='fc28-orientation-card'><span class='fc28-orientation-icon'>↻</span><strong>Für das beste Spielfeld</strong><span>Halte dein Handy quer.</span><button type='button'>OK</button></div>";
    this.orientationNode.querySelector("button").addEventListener("click", () => {
      this.hintDismissed = true;
      this.orientationNode.hidden = true;
    });
    this.frame?.appendChild(this.orientationNode);
  }

  applyProfile(profile) {
    document.documentElement.dataset.deviceTier = profile.tier;
    document.documentElement.dataset.orientation = profile.orientation;
    document.documentElement.classList.toggle("fc28-touch-device", profile.isTouch);
    document.documentElement.classList.toggle("fc28-phone", profile.isPhone);
    if (this.orientationNode) {
      const mode = this.game.getSnapshot?.().mode || "menu";
      const shouldShow = profile.isPhone && profile.orientation === "portrait" && mode !== "menu" && !this.hintDismissed;
      this.orientationNode.hidden = !shouldShow;
    }
    this.dispatchEvent(new CustomEvent("profile", { detail: profile }));
  }

  onOrientationChange() {
    window.setTimeout(() => this.applyProfile(this.profile.get()), 200);
  }

  onVisibilityChange() {
    if (document.hidden) this.game.setMovement?.(0, 0, false);
  }

  async toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        const target = document.documentElement;
        if (target.requestFullscreen) await target.requestFullscreen({ navigationUI: "hide" });
        else this.showHint("Vollbild wird von diesem Browser nicht unterstützt.");
      } else {
        await document.exitFullscreen();
      }
      this.updateFullscreenButton();
      this.dispatchEvent(new CustomEvent("fullscreen", { detail: { active: Boolean(document.fullscreenElement) } }));
    } catch (error) {
      this.showHint("Vollbild konnte nicht aktiviert werden.");
      console.warn("FC28 fullscreen:", error);
    }
  }

  updateFullscreenButton() {
    if (!this.fullscreenButton) return;
    this.fullscreenButton.textContent = document.fullscreenElement ? "VOLLbild AUS" : "VOLLbild";
    this.fullscreenButton.setAttribute("aria-pressed", String(Boolean(document.fullscreenElement)));
  }

  showHint(message, duration = 2500) {
    if (!this.installHint) return;
    this.installHint.textContent = message;
    this.installHint.hidden = false;
    window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => { this.installHint.hidden = true; }, duration);
  }

  vibrate(pattern = 12) {
    if (!this.settings.get("vibration") || typeof navigator.vibrate !== "function") return false;
    try { return navigator.vibrate(pattern); }
    catch { return false; }
  }

  bindActionButtons() {
    document.querySelectorAll("[data-touch-action]").forEach((button) => {
      button.addEventListener("pointerdown", () => this.vibrate(7), { passive: true });
    });
  }

  destroy() {
    window.removeEventListener("orientationchange", this.onOrientationChange);
    this.orientationNode?.remove();
    this.installHint?.remove();
  }
}

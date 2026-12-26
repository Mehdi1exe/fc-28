/** Accessibility preferences and input focus protection for touch and keyboard users. */
export class AccessibilityController {
  constructor({ settings, profile }) {
    this.settings = settings;
    this.profile = profile;
    this.root = document.documentElement;
    this.onSetting = this.onSetting.bind(this);
    this.settings.addEventListener("change", this.onSetting);
    this.applyAll();
    this.installFocusStyles();
    this.installSafeKeyboardHandling();
  }

  applyAll() {
    const values = this.settings.getAll();
    this.root.classList.toggle("fc28-reduced-motion", values.reducedMotion || this.profile.get().reducedMotion);
    this.root.dataset.colorAssist = values.colorAssist;
    this.root.dataset.language = values.language;
    this.root.style.setProperty("--fc28-touch-scale", String(values.touchSensitivity));
  }

  onSetting(event) {
    if (["reducedMotion", "colorAssist", "language", "touchSensitivity"].includes(event.detail.key)) this.applyAll();
  }

  installFocusStyles() {
    const style = document.createElement("style");
    style.id = "fc28-accessibility-style";
    style.textContent = `
      .fc28-touch-device button:focus-visible,
      .fc28-touch-device select:focus-visible,
      button:focus-visible,
      select:focus-visible,
      input:focus-visible { outline: 3px solid #6be4ff; outline-offset: 3px; }
      .fc28-reduced-motion *, .fc28-reduced-motion *::before, .fc28-reduced-motion *::after {
        scroll-behavior: auto !important;
        animation-duration: .01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: .01ms !important;
      }
      [data-color-assist="protanopia"] { --fc28-team-blue: #2874d0; --fc28-team-red: #f0c943; }
      [data-color-assist="deuteranopia"] { --fc28-team-blue: #2874d0; --fc28-team-red: #e9b64d; }
      [data-color-assist="tritanopia"] { --fc28-team-blue: #267c88; --fc28-team-red: #da514d; }
      .fc28-touch-device button { -webkit-tap-highlight-color: transparent; }
    `;
    document.head.appendChild(style);
  }

  installSafeKeyboardHandling() {
    document.addEventListener("keydown", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const isEditable = target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (isEditable && [" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.stopPropagation();
      }
    }, true);
  }

  getSummary() {
    return {
      reducedMotion: this.settings.get("reducedMotion"),
      colorAssist: this.settings.get("colorAssist"),
      touchSensitivity: this.settings.get("touchSensitivity"),
      device: this.profile.describe(),
    };
  }
}

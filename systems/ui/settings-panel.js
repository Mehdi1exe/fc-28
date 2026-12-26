/** In-game settings panel with persistent, validated controls. */
export class SettingsPanel {
  constructor({ settings, quality, audio, mobile }) {
    this.settings = settings;
    this.quality = quality;
    this.audio = audio;
    this.mobile = mobile;
    this.node = null;
    this.visible = false;
    this.previousFocus = null;
    this.onKeyDown = this.onKeyDown.bind(this);
    document.addEventListener("keydown", this.onKeyDown);
    this.createTrigger();
  }

  createTrigger() {
    const topActions = document.querySelector(".top-actions");
    if (!topActions || document.getElementById("fc28-settings-open")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.id = "fc28-settings-open";
    button.className = "icon-button fc28-settings-trigger";
    button.innerHTML = "⚙ <span>SETTINGS</span>";
    button.title = "Spieleinstellungen öffnen";
    button.setAttribute("aria-haspopup", "dialog");
    button.addEventListener("click", () => this.toggle());
    topActions.insertBefore(button, topActions.firstChild);
  }

  build() {
    if (this.node) return this.node;
    const panel = document.createElement("section");
    panel.className = "fc28-settings-panel";
    panel.id = "fc28-settings-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "fc28-settings-title");
    panel.hidden = true;
    panel.innerHTML = `
      <div class="fc28-settings-backdrop" data-dismiss></div>
      <div class="fc28-settings-card">
        <header><div><small>FC 28 ULTIMATE</small><h2 id="fc28-settings-title">SPIELEINSTELLUNGEN</h2></div><button type="button" data-dismiss aria-label="Schließen">×</button></header>
        <label class="fc28-setting-row"><span><b>Sound</b><small>Spielgeräusche und Feedback</small></span><input type="checkbox" data-setting="sound"></label>
        <label class="fc28-setting-row"><span><b>Lautstärke</b><small>Gesamtlautstärke</small></span><input type="range" min="0" max="100" step="1" data-setting="volume"></label>
        <label class="fc28-setting-row"><span><b>Grafikqualität</b><small>Automatisch passt die Leistung an</small></span><select data-setting="quality"><option value="auto">AUTO</option><option value="low">NIEDRIG</option><option value="medium">MITTEL</option><option value="high">HOCH</option></select></label>
        <label class="fc28-setting-row"><span><b>Touch-Empfindlichkeit</b><small>Virtueller Joystick</small></span><input type="range" min="55" max="180" step="5" data-setting="touchSensitivity"></label>
        <label class="fc28-setting-row"><span><b>Vibration</b><small>Kurzes Feedback auf unterstützten Geräten</small></span><input type="checkbox" data-setting="vibration"></label>
        <label class="fc28-setting-row"><span><b>Weniger Bewegung</b><small>Reduziert UI-Animationen</small></span><input type="checkbox" data-setting="reducedMotion"></label>
        <div class="fc28-settings-actions"><button type="button" data-fullscreen>VOLLBILD</button><button type="button" data-reset>STANDARDWERTE</button></div>
        <p class="fc28-settings-note">Einstellungen werden lokal auf diesem Gerät gespeichert.</p>
      </div>`;
    panel.querySelectorAll("[data-dismiss]").forEach((element) => element.addEventListener("click", () => this.hide()));
    panel.querySelector("[data-fullscreen]").addEventListener("click", () => this.mobile.toggleFullscreen());
    panel.querySelector("[data-reset]").addEventListener("click", () => this.reset());
    panel.querySelectorAll("[data-setting]").forEach((input) => {
      input.addEventListener("input", () => this.onInput(input));
      input.addEventListener("change", () => this.onInput(input));
    });
    document.body.appendChild(panel);
    this.node = panel;
    this.sync();
    return panel;
  }

  onInput(input) {
    const key = input.dataset.setting;
    if (key === "sound") this.audio.setMuted(!input.checked);
    else if (key === "volume") this.settings.set("volume", Number(input.value) / 100);
    else if (key === "touchSensitivity") this.settings.set("touchSensitivity", Number(input.value) / 100);
    else if (key === "vibration" || key === "reducedMotion") this.settings.set(key, input.checked);
    else if (key === "quality") this.settings.set("quality", input.value);
    this.sync();
  }

  sync() {
    if (!this.node) return;
    const values = this.settings.getAll();
    const sound = this.node.querySelector('[data-setting="sound"]');
    const volume = this.node.querySelector('[data-setting="volume"]');
    const quality = this.node.querySelector('[data-setting="quality"]');
    const sensitivity = this.node.querySelector('[data-setting="touchSensitivity"]');
    const vibration = this.node.querySelector('[data-setting="vibration"]');
    const reduced = this.node.querySelector('[data-setting="reducedMotion"]');
    sound.checked = !values.muted;
    volume.value = String(Math.round(values.volume * 100));
    quality.value = values.quality;
    sensitivity.value = String(Math.round(values.touchSensitivity * 100));
    vibration.checked = values.vibration;
    reduced.checked = values.reducedMotion;
  }

  reset() {
    this.settings.reset();
    this.sync();
    this.mobile.showHint("Einstellungen zurückgesetzt.");
  }

  onKeyDown(event) {
    if (event.key === "Escape" && this.visible) {
      event.stopPropagation();
      this.hide();
    }
    if ((event.key === "s" || event.key === "S") && event.altKey) {
      event.preventDefault();
      this.toggle();
    }
  }

  toggle() {
    this.visible ? this.hide() : this.show();
  }

  show() {
    this.build();
    this.previousFocus = document.activeElement;
    this.visible = true;
    this.node.hidden = false;
    this.node.classList.add("visible");
    this.sync();
    this.node.querySelector("button")?.focus();
  }

  hide() {
    if (!this.node) return;
    this.visible = false;
    this.node.classList.remove("visible");
    this.node.hidden = true;
    this.previousFocus?.focus?.();
  }

  destroy() {
    document.removeEventListener("keydown", this.onKeyDown);
    this.node?.remove();
    document.getElementById("fc28-settings-open")?.remove();
  }
}

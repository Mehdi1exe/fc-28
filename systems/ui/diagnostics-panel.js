/** Optional in-game diagnostics panel toggled with F3. */
export class DiagnosticsPanel {
  constructor({ profile, quality, analytics, gamepad, recorder }) {
    this.profile = profile;
    this.quality = quality;
    this.analytics = analytics;
    this.gamepad = gamepad;
    this.recorder = recorder;
    this.node = null;
    this.visible = false;
    this.timer = 0;
    this.onKeyDown = this.onKeyDown.bind(this);
    document.addEventListener("keydown", this.onKeyDown, true);
  }

  build() {
    if (this.node) return this.node;
    const panel = document.createElement("aside");
    panel.className = "fc28-diagnostics";
    panel.id = "fc28-diagnostics";
    panel.setAttribute("aria-label", "FC 28 Systemdiagnose");
    panel.innerHTML = `
      <header><strong>FC 28 · LIVE SYSTEM</strong><button type="button" data-close>×</button></header>
      <div class="fc28-diagnostics-grid">
        <div><small>FPS</small><b data-fps>--</b></div>
        <div><small>FRAME</small><b data-frame>--</b></div>
        <div><small>RENDER SCALE</small><b data-scale>--</b></div>
        <div><small>DEVICE</small><b data-device>--</b></div>
        <div><small>ORIENTATION</small><b data-orientation>--</b></div>
        <div><small>GAMEPAD</small><b data-gamepad>--</b></div>
        <div><small>REPLAY BUFFER</small><b data-replay>--</b></div>
        <div><small>POSSESSION</small><b data-possession>--</b></div>
      </div>
      <footer><button type="button" data-replay>LETZTE 15 SEK. EXPORTIEREN</button><button type="button" data-report>DIAGNOSE SPEICHERN</button></footer>`;
    panel.querySelector("[data-close]").addEventListener("click", () => this.hide());
    panel.querySelector("button[data-replay]").addEventListener("click", () => this.recorder.download(15));
    panel.querySelector("[data-report]").addEventListener("click", () => this.downloadReport());
    document.getElementById("frame")?.appendChild(panel);
    this.node = panel;
    return panel;
  }

  onKeyDown(event) {
    if (event.key === "F3") {
      event.preventDefault();
      this.toggle();
    }
  }

  toggle() {
    this.visible ? this.hide() : this.show();
  }

  show() {
    this.build();
    this.visible = true;
    this.node.classList.add("visible");
    this.refresh();
    this.timer = window.setInterval(() => this.refresh(), 700);
  }

  hide() {
    this.visible = false;
    this.node?.classList.remove("visible");
    window.clearInterval(this.timer);
  }

  setValue(name, value) {
    const target = this.node?.querySelector(`[data-${name}]`);
    if (target) target.textContent = String(value);
  }

  refresh() {
    if (!this.visible) return;
    const quality = this.quality.getStats();
    const device = this.profile.get();
    const gamepad = this.gamepad.getStatus();
    const summary = this.analytics.getSummary();
    this.setValue("fps", quality.fps);
    this.setValue("frame", `${quality.frameMs} ms`);
    this.setValue("scale", `${Math.round(quality.scale * 100)}%`);
    this.setValue("device", `${device.tier} · ${device.width}×${device.height}`);
    this.setValue("orientation", device.orientation);
    this.setValue("gamepad", gamepad.connected ? "CONNECTED" : "—");
    this.setValue("replay", `${this.recorder.count}/${this.recorder.capacity}`);
    this.setValue("possession", `${summary.possession[0]}% / ${summary.possession[1]}%`);
  }

  downloadReport() {
    const report = {
      createdAt: new Date().toISOString(),
      device: this.profile.get(),
      quality: this.quality.getStats(),
      gamepad: this.gamepad.getStatus(),
      match: this.analytics.getSummary(),
      replay: { count: this.recorder.count, duration: this.recorder.getDuration() },
      userAgent: navigator.userAgent,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "fc28-diagnostics.json";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  destroy() {
    this.hide();
    document.removeEventListener("keydown", this.onKeyDown, true);
    this.node?.remove();
  }
}

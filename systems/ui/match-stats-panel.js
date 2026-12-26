/** Live match statistics panel, separate from the compact player card. */
export class MatchStatsPanel {
  constructor({ analytics }) {
    this.analytics = analytics;
    this.node = null;
    this.visible = false;
    this.timer = 0;
    this.onKeyDown = this.onKeyDown.bind(this);
    document.addEventListener("keydown", this.onKeyDown, true);
  }

  build() {
    if (this.node) return this.node;
    const panel = document.createElement("section");
    panel.className = "fc28-match-stats";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Matchstatistik");
    panel.innerHTML = `
      <header><div><small>FC 28 · MATCH CENTER</small><h2>SPIELSTATISTIK</h2></div><button type="button" data-close aria-label="Schließen">×</button></header>
      <div class="fc28-stat-comparison"><span>HEIM</span><strong data-home-name>FC BLUE</strong><strong data-away-name>FC RED</strong><span>GAST</span></div>
      <div class="fc28-stat-table">
        <div><b data-home-goals>0</b><span>TORE</span><b data-away-goals>0</b></div>
        <div><b data-home-possession>50%</b><span>BALLBESITZ</span><b data-away-possession>50%</b></div>
        <div><b data-home-shots>0</b><span>SCHÜSSE</span><b data-away-shots>0</b></div>
        <div><b data-home-passes>0</b><span>PÄSSE</span><b data-away-passes>0</b></div>
        <div><b data-home-tackles>0</b><span>TACKLINGS</span><b data-away-tackles>0</b></div>
        <div><b data-home-fouls>0</b><span>FOULS</span><b data-away-fouls>0</b></div>
        <div><b data-home-corners>0</b><span>ECKEN</span><b data-away-corners>0</b></div>
      </div>
      <div class="fc28-stats-footer"><span data-distance>LAUFDISTANZ: 0.0 M</span><button type="button" data-export>STATISTIK ALS CSV</button></div>`;
    panel.querySelector("[data-close]").addEventListener("click", () => this.hide());
    panel.querySelector("[data-export]").addEventListener("click", () => this.exportCsv());
    document.getElementById("frame")?.appendChild(panel);
    this.node = panel;
    return panel;
  }

  onKeyDown(event) {
    const target = event.target;
    const editable = target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
    if (editable) return;
    if (event.key === "F2") {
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
    this.timer = window.setInterval(() => this.refresh(), 550);
  }

  hide() {
    this.visible = false;
    this.node?.classList.remove("visible");
    window.clearInterval(this.timer);
  }

  setValue(key, value) {
    const element = this.node?.querySelector(`[data-${key}]`);
    if (element) element.textContent = String(value);
  }

  refresh() {
    if (!this.visible) return;
    const summary = this.analytics.getSummary();
    const [home, away] = summary.teams;
    const [homePossession, awayPossession] = summary.possession;
    const teams = window.FC28GameAPI?.getSnapshot?.().teams || [];
    this.setValue("home-name", teams[0]?.name || "HEIM");
    this.setValue("away-name", teams[1]?.name || "GAST");
    this.setValue("home-goals", home.goals);
    this.setValue("away-goals", away.goals);
    this.setValue("home-possession", `${homePossession}%`);
    this.setValue("away-possession", `${awayPossession}%`);
    this.setValue("home-shots", home.shots);
    this.setValue("away-shots", away.shots);
    this.setValue("home-passes", home.passes);
    this.setValue("away-passes", away.passes);
    this.setValue("home-tackles", home.tackles);
    this.setValue("away-tackles", away.tackles);
    this.setValue("home-fouls", home.fouls);
    this.setValue("away-fouls", away.fouls);
    this.setValue("home-corners", home.corners);
    this.setValue("away-corners", away.corners);
    this.setValue("distance", `LAUFDISTANZ: ${home.distance.toFixed(1)} M`);
  }

  exportCsv() {
    const blob = new Blob([this.analytics.exportCsv()], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "fc28-match-statistics.csv";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  destroy() {
    this.hide();
    document.removeEventListener("keydown", this.onKeyDown, true);
    this.node?.remove();
  }
}

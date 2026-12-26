/** Match analytics derived from the live game state; no server or account required. */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function emptyTeamStats() {
  return {
    shots: 0,
    shotsOnTarget: 0,
    passes: 0,
    completedPasses: 0,
    tackles: 0,
    interceptions: 0,
    fouls: 0,
    corners: 0,
    possessionSeconds: 0,
    distance: 0,
    sprintDistance: 0,
    saves: 0,
    goals: 0,
  };
}

export class MatchAnalytics extends EventTarget {
  constructor({ game, bus }) {
    super();
    this.game = game;
    this.bus = bus;
    this.teams = [emptyTeamStats(), emptyTeamStats()];
    this.lastSnapshot = null;
    this.lastSampleAt = 0;
    this.lastOwner = null;
    this.startedAt = performance.now();
    this.matchId = this.createMatchId();
    this.events = [];
    this.maxEvents = 500;
    this.bind();
  }

  createMatchId() {
    return `FC28-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
  }

  bind() {
    this.bus?.on("game:action", (event) => this.recordAction(event));
    this.bus?.on("game:goal", (event) => this.recordGoal(event));
    this.bus?.on("game:foul", (event) => this.recordFoul(event));
    this.bus?.on("game:set-piece", (event) => this.recordSetPiece(event));
  }

  record(type, team, detail = {}) {
    const entry = {
      id: `${this.matchId}-${this.events.length + 1}`,
      type,
      team: team === 1 ? 1 : 0,
      detail,
      at: Math.max(0, (performance.now() - this.startedAt) / 1000),
    };
    this.events.push(entry);
    if (this.events.length > this.maxEvents) this.events.shift();
    this.dispatchEvent(new CustomEvent("event", { detail: entry }));
    return entry;
  }

  recordAction(event = {}) {
    const team = event.team === 1 ? 1 : 0;
    const action = event.action || "unknown";
    const stats = this.teams[team];
    if (action === "shoot") stats.shots++;
    if (action === "pass") stats.passes++;
    if (action === "tackle") stats.tackles++;
    this.record(action, team, event);
  }

  recordGoal(event = {}) {
    const team = event.team === 1 ? 1 : 0;
    this.teams[team].goals++;
    this.record("goal", team, event);
  }

  recordFoul(event = {}) {
    const team = event.team === 1 ? 1 : 0;
    this.teams[team].fouls++;
    this.record("foul", team, event);
  }

  recordSetPiece(event = {}) {
    const type = event.typeOfSetPiece || "restart";
    if (type === "corner") this.teams[event.team === 1 ? 1 : 0].corners++;
    this.record("set-piece", event.team, event);
  }

  sample(time = performance.now()) {
    if (time - this.lastSampleAt < 200) return this.getSummary();
    this.lastSampleAt = time;
    const state = this.game.getSnapshot?.();
    if (!state) return this.getSummary();
    const previous = this.lastSnapshot;
    if (previous?.player && state.player) {
      const dx = state.player.x - previous.player.x;
      const dz = state.player.z - previous.player.z;
      const distance = Math.hypot(dx, dz);
      if (Number.isFinite(distance) && distance < 5) {
        this.teams[0].distance += distance;
        if (state.player.sprinting) this.teams[0].sprintDistance += distance;
      }
    }
    if (state.ballOwnerTeam === 0 || state.ballOwnerTeam === 1) {
      this.teams[state.ballOwnerTeam].possessionSeconds += previous ? Math.min(0.5, (time - (previous.sampledAt || time)) / 1000) : 0;
    }
    if (state.ballOwnerTeam !== undefined) this.lastOwner = state.ballOwnerTeam;
    this.lastSnapshot = { ...state, sampledAt: time };
    this.dispatchEvent(new CustomEvent("sample", { detail: this.getSummary() }));
    return this.getSummary();
  }

  getSummary() {
    const a = this.teams[0];
    const b = this.teams[1];
    const total = a.possessionSeconds + b.possessionSeconds;
    const possession = total > 0 ? [a.possessionSeconds / total * 100, b.possessionSeconds / total * 100] : [50, 50];
    return {
      matchId: this.matchId,
      elapsed: (performance.now() - this.startedAt) / 1000,
      teams: this.teams.map((team) => ({ ...team })),
      possession: possession.map((value) => Math.round(value)),
      recentEvents: this.events.slice(-8),
    };
  }

  exportCsv() {
    const lines = ["time_seconds,event,team,detail"];
    for (const event of this.events) {
      lines.push([event.at.toFixed(2), event.type, event.team, JSON.stringify(event.detail).replaceAll('"', '""')].map((value) => `"${value}"`).join(","));
    }
    return lines.join("\n");
  }

  reset() {
    this.teams = [emptyTeamStats(), emptyTeamStats()];
    this.events.length = 0;
    this.lastSnapshot = null;
    this.startedAt = performance.now();
    this.matchId = this.createMatchId();
    this.dispatchEvent(new Event("reset"));
  }
}

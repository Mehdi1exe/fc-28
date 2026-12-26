/** Rolling local replay buffer. Stores compact game snapshots, not video. */
function compactNumber(value, scale = 100) {
  return Math.round((Number(value) || 0) * scale) / scale;
}

export class ReplayRecorder extends EventTarget {
  constructor({ game, analytics, bus, capacity = 360, sampleRate = 8 }) {
    super();
    this.game = game;
    this.analytics = analytics;
    this.bus = bus;
    this.capacity = capacity;
    this.sampleInterval = 1000 / sampleRate;
    this.frames = new Array(capacity);
    this.writeIndex = 0;
    this.count = 0;
    this.lastSample = 0;
    this.running = false;
    this.raf = 0;
    this.startTime = performance.now();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.startTime = performance.now();
    this.lastSample = 0;
    this.tick();
  }

  tick = (time = performance.now()) => {
    if (!this.running) return;
    if (time - this.lastSample >= this.sampleInterval) {
      this.capture(time);
      this.lastSample = time;
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  capture(time) {
    const state = this.game.getSnapshot?.();
    if (!state) return;
    const frame = {
      t: compactNumber((time - this.startTime) / 1000, 1000),
      score: state.score || [0, 0],
      ball: state.ball ? [compactNumber(state.ball.x), compactNumber(state.ball.y), compactNumber(state.ball.z)] : null,
      owner: state.ballOwnerTeam ?? -1,
      user: state.player ? [compactNumber(state.player.x), compactNumber(state.player.y || 0), compactNumber(state.player.z), compactNumber(state.player.dir || 0)] : null,
      players: (state.players || []).map((player) => [
        compactNumber(player.x, 100),
        compactNumber(player.z, 100),
        player.team === 1 ? 1 : 0,
        Math.round(player.number || 0),
        player.user ? 1 : 0,
      ]),
    };
    this.frames[this.writeIndex] = frame;
    this.writeIndex = (this.writeIndex + 1) % this.capacity;
    this.count = Math.min(this.capacity, this.count + 1);
    this.dispatchEvent(new CustomEvent("frame", { detail: { count: this.count, capacity: this.capacity } }));
  }

  getFrames() {
    const output = [];
    const start = (this.writeIndex - this.count + this.capacity) % this.capacity;
    for (let i = 0; i < this.count; i++) output.push(this.frames[(start + i) % this.capacity]);
    return output.filter(Boolean);
  }

  getDuration() {
    const frames = this.getFrames();
    if (frames.length < 2) return 0;
    return Math.max(0, frames[frames.length - 1].t - frames[0].t);
  }

  getRecent(seconds = 12) {
    const frames = this.getFrames();
    if (!frames.length) return [];
    const cutoff = frames[frames.length - 1].t - Math.max(1, seconds);
    return frames.filter((frame) => frame.t >= cutoff);
  }

  exportJson(seconds = null) {
    const frames = seconds ? this.getRecent(seconds) : this.getFrames();
    const payload = {
      format: "fc28-replay-v1",
      createdAt: new Date().toISOString(),
      duration: this.getDuration(),
      sampleRate: 1000 / this.sampleInterval,
      frameCount: frames.length,
      frames,
      matchStats: this.analytics?.getSummary?.() || null,
    };
    return JSON.stringify(payload);
  }

  download(seconds = 15) {
    const blob = new Blob([this.exportJson(seconds)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `fc28-replay-${new Date().toISOString().replaceAll(":", "-")}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    this.bus?.emit("replay:ready", { frames: this.count, duration: this.getDuration() });
  }

  clear() {
    this.frames.fill(undefined);
    this.writeIndex = 0;
    this.count = 0;
    this.startTime = performance.now();
    this.dispatchEvent(new Event("clear"));
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
}

/** Procedural, synthesized match feedback. No external music or copyrighted recordings. */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class AudioEngine extends EventTarget {
  constructor({ settings, bus }) {
    super();
    this.settings = settings;
    this.bus = bus;
    this.context = null;
    this.master = null;
    this.enabled = !settings.get("muted");
    this.unlocked = false;
    this.activeNodes = new Set();
    this.lastEventAt = new Map();
    this.mutationObserver = null;
    this.bind();
  }

  bind() {
    const unlock = () => this.unlock();
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true });
    this.settings.addEventListener("change", (event) => {
      if (event.detail.key === "muted") this.enabled = !event.detail.value;
      if (event.detail.key === "volume") this.updateVolume();
    });
    this.bus?.on("game:action", (event) => this.onAction(event));
    this.bus?.on("game:goal", () => this.playGoal());
    this.bus?.on("game:foul", () => this.playWhistle());
    this.observeToasts();
  }

  async unlock() {
    if (this.unlocked) return true;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      this.context = new AudioContextClass({ latencyHint: "interactive" });
      this.master = this.context.createGain();
      this.master.gain.value = this.settings.get("muted") ? 0 : this.settings.get("volume");
      this.master.connect(this.context.destination);
      if (this.context.state === "suspended") await this.context.resume();
      this.unlocked = true;
      this.dispatchEvent(new Event("unlock"));
      return true;
    } catch (error) {
      console.warn("FC28 audio unavailable:", error);
      return false;
    }
  }

  updateVolume() {
    if (!this.master || !this.context) return;
    const target = this.enabled ? this.settings.get("volume") : 0;
    this.master.gain.setTargetAtTime(target, this.context.currentTime, 0.035);
  }

  setMuted(muted) {
    this.settings.set("muted", Boolean(muted));
    this.enabled = !muted;
    this.updateVolume();
    this.bus?.emit("audio:change", { muted: Boolean(muted) });
    return this.enabled;
  }

  toggle() {
    this.setMuted(this.enabled);
    return this.enabled;
  }

  throttle(name, interval = 100) {
    const now = performance.now();
    const previous = this.lastEventAt.get(name) || 0;
    if (now - previous < interval) return false;
    this.lastEventAt.set(name, now);
    return true;
  }

  oscillator({ frequency = 440, endFrequency = frequency, duration = 0.12, type = "sine", gain = 0.18, attack = 0.008, release = 0.08, detune = 0 } = {}) {
    if (!this.enabled || !this.unlocked || !this.context || !this.master) return null;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(20, frequency), now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
    oscillator.detune.value = detune;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(clamp(gain, 0, 0.8), now + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration + release);
    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + release + 0.02);
    this.activeNodes.add(oscillator);
    oscillator.onended = () => {
      this.activeNodes.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
    return oscillator;
  }

  noise({ duration = 0.09, gain = 0.08, highpass = 500 } = {}) {
    if (!this.enabled || !this.unlocked || !this.context || !this.master) return;
    const sampleCount = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, sampleCount, this.context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) channel[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const volume = this.context.createGain();
    source.buffer = buffer;
    filter.type = "highpass";
    filter.frequency.value = highpass;
    volume.gain.value = gain;
    source.connect(filter);
    filter.connect(volume);
    volume.connect(this.master);
    source.start();
    source.onended = () => { source.disconnect(); filter.disconnect(); volume.disconnect(); };
  }

  onAction(event = {}) {
    if (!this.unlocked || !this.enabled) return;
    const action = event.action || "";
    if (action === "pass") this.playKick(0.075);
    else if (action === "shoot") this.playKick(0.2);
    else if (action === "tackle") this.playTackle();
    else if (action === "jump") this.playJump();
  }

  playKick(power = 0.1) {
    if (!this.throttle("kick", 65)) return;
    this.noise({ duration: 0.055, gain: power, highpass: 220 });
    this.oscillator({ frequency: 105, endFrequency: 47, duration: 0.045, type: "triangle", gain: power * 0.8 });
  }

  playTackle() {
    if (!this.throttle("tackle", 180)) return;
    this.noise({ duration: 0.11, gain: 0.11, highpass: 180 });
    this.oscillator({ frequency: 82, endFrequency: 38, duration: 0.09, type: "sawtooth", gain: 0.06 });
  }

  playJump() {
    this.oscillator({ frequency: 230, endFrequency: 390, duration: 0.12, type: "sine", gain: 0.035 });
  }

  playWhistle() {
    if (!this.throttle("whistle", 500)) return;
    this.oscillator({ frequency: 2400, endFrequency: 2200, duration: 0.2, type: "sine", gain: 0.12, release: 0.11 });
    this.oscillator({ frequency: 2700, endFrequency: 2500, duration: 0.17, type: "sine", gain: 0.08, attack: 0.03, release: 0.1, detune: 8 });
  }

  playGoal() {
    if (!this.unlocked || !this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((frequency, index) => {
      window.setTimeout(() => this.oscillator({ frequency, endFrequency: frequency * 1.015, duration: 0.24, type: "triangle", gain: 0.16, release: 0.18 }), index * 115);
    });
  }

  playToast(text) {
    if (!this.enabled || !this.unlocked) return;
    if (/GOAL|TOR|GOOOOL/i.test(text)) this.playGoal();
    else if (/FOUL|FREISTOSS|ELFMETER/i.test(text)) this.playWhistle();
    else if (/PASS/i.test(text)) this.playKick(0.06);
  }

  observeToasts() {
    const toast = document.getElementById("event-toast");
    if (!toast || !("MutationObserver" in window)) return;
    this.mutationObserver = new MutationObserver(() => this.playToast(toast.textContent || ""));
    this.mutationObserver.observe(toast, { childList: true, characterData: true, subtree: true, attributes: true });
  }

  destroy() {
    this.mutationObserver?.disconnect();
    for (const node of this.activeNodes) {
      try { node.stop(); } catch { /* already stopped */ }
    }
    this.activeNodes.clear();
    this.context?.close();
    this.context = null;
    this.unlocked = false;
  }
}

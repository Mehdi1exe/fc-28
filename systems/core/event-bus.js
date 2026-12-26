/**
 * FC 28 Event Bus
 * Small typed-ish event layer shared by optional game systems.
 * It intentionally avoids framework dependencies so GitHub Pages can serve it.
 */
export class EventBus {
  constructor(options = {}) {
    this.listeners = new Map();
    this.onceListeners = new Map();
    this.maxListeners = options.maxListeners ?? 80;
    this.historyLimit = options.historyLimit ?? 120;
    this.history = [];
    this.sequence = 0;
    this.destroyed = false;
    this.onError = options.onError ?? ((error) => console.error("FC28 event error", error));
  }

  on(type, callback, options = {}) {
    if (this.destroyed) return () => {};
    if (typeof callback !== "function") throw new TypeError("Event listener must be a function");
    const list = this.listeners.get(type) ?? new Set();
    if (list.size >= this.maxListeners) {
      throw new Error(`Too many listeners for event: ${type}`);
    }
    const record = {
      callback,
      priority: Number(options.priority) || 0,
      signal: options.signal ?? null,
      active: true,
      id: ++this.sequence,
    };
    list.add(record);
    this.listeners.set(type, list);
    const off = () => this.off(type, record);
    if (record.signal) {
      if (record.signal.aborted) off();
      else record.signal.addEventListener("abort", off, { once: true });
    }
    return off;
  }

  once(type, callback, options = {}) {
    const off = this.on(type, (payload) => {
      off();
      callback(payload);
    }, options);
    return off;
  }

  off(type, recordOrCallback) {
    const list = this.listeners.get(type);
    if (!list) return false;
    let removed = false;
    for (const record of list) {
      if (record === recordOrCallback || record.callback === recordOrCallback) {
        record.active = false;
        list.delete(record);
        removed = true;
      }
    }
    if (list.size === 0) this.listeners.delete(type);
    return removed;
  }

  emit(type, payload = {}) {
    if (this.destroyed) return [];
    const event = {
      type,
      payload,
      sequence: ++this.sequence,
      timestamp: performance.now(),
    };
    this.history.push(event);
    if (this.history.length > this.historyLimit) this.history.shift();
    const list = this.listeners.get(type);
    if (!list?.size) return [];
    const ordered = [...list].sort((a, b) => b.priority - a.priority || a.id - b.id);
    const results = [];
    for (const record of ordered) {
      if (!record.active) continue;
      try {
        results.push(record.callback(payload, event));
      } catch (error) {
        this.onError(error, event);
      }
    }
    return results;
  }

  emitAsync(type, payload = {}) {
    return Promise.allSettled(this.emit(type, payload).map((value) => Promise.resolve(value)));
  }

  getRecent(type, limit = 20) {
    const events = type ? this.history.filter((event) => event.type === type) : this.history;
    return events.slice(-Math.max(0, limit));
  }

  clearHistory() {
    this.history.length = 0;
  }

  listenerCount(type) {
    return this.listeners.get(type)?.size ?? 0;
  }

  removeAll(type = null) {
    if (type) {
      const list = this.listeners.get(type);
      if (list) for (const record of list) record.active = false;
      this.listeners.delete(type);
      return;
    }
    for (const list of this.listeners.values()) {
      for (const record of list) record.active = false;
    }
    this.listeners.clear();
  }

  destroy() {
    this.removeAll();
    this.clearHistory();
    this.destroyed = true;
  }
}

export const GAME_EVENTS = Object.freeze({
  READY: "game:ready",
  ACTION: "game:action",
  GOAL: "game:goal",
  FOUL: "game:foul",
  SET_PIECE: "game:set-piece",
  MODE: "game:mode",
  PAUSE: "game:pause",
  RESUME: "game:resume",
  TEAM_CHANGE: "game:team-change",
  PLAYER_CHANGE: "game:player-change",
  DEVICE: "device:change",
  QUALITY: "quality:change",
  AUDIO: "audio:change",
  REPLAY: "replay:ready",
});

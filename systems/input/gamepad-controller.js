/** Standard Gamepad API mapping with dead-zones, remapping and reconnect handling. */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class GamepadController extends EventTarget {
  constructor({ game, settings, bus }) {
    super();
    this.game = game;
    this.settings = settings;
    this.bus = bus;
    this.index = null;
    this.connected = false;
    this.previousButtons = new Map();
    this.raf = 0;
    this.running = false;
    this.deadzone = settings.get("joystickDeadzone") || 0.12;
    this.mapping = {
      pass: 0,
      shoot: 1,
      tackle: 2,
      sprint: 7,
      jump: 3,
      pause: 9,
      camera: 8,
    };
    window.addEventListener("gamepadconnected", (event) => this.onConnect(event));
    window.addEventListener("gamepaddisconnected", (event) => this.onDisconnect(event));
    const existing = navigator.getGamepads?.() || [];
    const first = Array.from(existing).find((pad) => pad && pad.connected);
    if (first) { this.index = first.index; this.connected = true; this.start(); }
    settings.addEventListener("change", (event) => {
      if (event.detail.key === "joystickDeadzone") this.deadzone = event.detail.value;
    });
  }

  onConnect(event) {
    this.index = event.gamepad.index;
    this.connected = true;
    this.previousButtons.clear();
    this.dispatchEvent(new CustomEvent("connect", { detail: { id: event.gamepad.id, index: this.index } }));
    this.bus?.emit("device:change", { source: "gamepad", connected: true, id: event.gamepad.id });
    this.start();
  }

  onDisconnect(event) {
    if (this.index !== event.gamepad.index) return;
    this.connected = false;
    this.index = null;
    this.game.setMovement?.(0, 0, false);
    this.previousButtons.clear();
    this.dispatchEvent(new CustomEvent("disconnect", { detail: { id: event.gamepad.id } }));
    this.bus?.emit("device:change", { source: "gamepad", connected: false, id: event.gamepad.id });
  }

  applyDeadzone(value) {
    const magnitude = Math.abs(value);
    if (magnitude <= this.deadzone) return 0;
    const scaled = (magnitude - this.deadzone) / (1 - this.deadzone);
    return Math.sign(value) * clamp(scaled, 0, 1);
  }

  pressed(gamepad, buttonIndex) {
    return Boolean(gamepad.buttons[buttonIndex]?.pressed);
  }

  risingEdge(gamepad, buttonIndex) {
    const current = this.pressed(gamepad, buttonIndex);
    const previous = this.previousButtons.get(buttonIndex) || false;
    this.previousButtons.set(buttonIndex, current);
    return current && !previous;
  }

  poll() {
    if (!this.running || !this.connected || this.index === null) return;
    const gamepad = navigator.getGamepads?.()[this.index];
    if (!gamepad) return;
    const leftX = this.applyDeadzone(gamepad.axes[0] || 0);
    const leftY = this.applyDeadzone(-(gamepad.axes[1] || 0));
    const sprint = this.pressed(gamepad, this.mapping.sprint);
    this.game.setMovement?.(leftX, leftY, sprint);

    const actions = ["pass", "shoot", "tackle", "jump", "pause", "camera"];
    for (const action of actions) {
      const button = this.mapping[action];
      if (this.risingEdge(gamepad, button)) this.game.action?.(action);
    }
    this.risingEdge(gamepad, this.mapping.sprint);
  }

  frame() {
    if (!this.running) return;
    this.poll();
    this.raf = requestAnimationFrame(() => this.frame());
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.frame();
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.game.setMovement?.(0, 0, false);
  }

  remap(action, buttonIndex) {
    if (!(action in this.mapping)) throw new Error(`Unknown gamepad action: ${action}`);
    if (!Number.isInteger(buttonIndex) || buttonIndex < 0 || buttonIndex > 31) {
      throw new RangeError("Gamepad button index must be between 0 and 31");
    }
    this.mapping[action] = buttonIndex;
    this.previousButtons.delete(buttonIndex);
    this.dispatchEvent(new CustomEvent("remap", { detail: { action, buttonIndex } }));
  }

  getStatus() {
    if (!this.connected || this.index === null) return { connected: false };
    const gamepad = navigator.getGamepads?.()[this.index];
    return { connected: Boolean(gamepad), id: gamepad?.id || "Controller", mapping: { ...this.mapping } };
  }
}

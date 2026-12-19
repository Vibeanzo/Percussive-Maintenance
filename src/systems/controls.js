// One place that merges keyboard and touch into a single per-frame input state,
// with "pressed this frame" / "released this frame" edges.

import { touchState } from '../ui/touch.js';

const BUTTONS = ['jump', 'wrench', 'interact', 'tool', 'switchTool', 'radio', 'pause'];

export class Controls {
  constructor(scene) {
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = scene.input.keyboard.addKeys({
      left: K.A, right: K.D, up: K.W, down: K.S,
      left2: K.LEFT, right2: K.RIGHT, up2: K.UP, down2: K.DOWN,
      jump: K.SPACE, wrench: K.J, interact: K.E, tool: K.K, switchTool: K.Q,
      radio: K.R, pause: K.ESC,
    }, false); // false: don't capture, so DOM buttons and text keep working
    // Keep Space and arrows from scrolling the page.
    scene.input.keyboard.addCapture([K.SPACE, K.UP, K.DOWN, K.LEFT, K.RIGHT]);

    this.moveX = 0;
    this.moveY = 0;
    this.held = {};
    this.pressed = {};
    this.released = {};
    this.prev = {};
    this.enabled = true;
  }

  update() {
    const k = this.keys;
    const t = touchState;
    let kx = (k.right.isDown || k.right2.isDown ? 1 : 0) - (k.left.isDown || k.left2.isDown ? 1 : 0);
    let ky = (k.down.isDown || k.down2.isDown ? 1 : 0) - (k.up.isDown || k.up2.isDown ? 1 : 0);
    this.moveX = kx !== 0 ? kx : t.x;
    this.moveY = ky !== 0 ? ky : t.y;

    const raw = {
      jump: k.jump.isDown || t.jump,
      wrench: k.wrench.isDown || t.wrench,
      interact: k.interact.isDown || t.interact,
      tool: k.tool.isDown || t.tool,
      switchTool: k.switchTool.isDown || t.switchTool,
      radio: k.radio.isDown,
      pause: k.pause.isDown,
    };
    if (t.switchTool) t.switchTool = false; // one-shot from the HUD tool icon

    const latch = t.latch;
    for (const b of BUTTONS) {
      const now = this.enabled && raw[b];
      this.pressed[b] = (now && !this.prev[b]) || (this.enabled && !!latch[b] && !this.prev[b]);
      latch[b] = false;
      this.released[b] = !now && this.prev[b];
      this.held[b] = now;
      this.prev[b] = now;
    }
    if (!this.enabled) { this.moveX = 0; this.moveY = 0; }
    // Pause works even while gameplay input is disabled.
    this.pressed.pause = raw.pause && !this._pausePrev;
    this._pausePrev = raw.pause;
  }

  get up() { return this.moveY < -0.5; }
  get down() { return this.moveY > 0.5; }
}

// Anything the tech can inspect, smack, tap or use a tool on.
//
// Each handler is optional and receives (scene, obj):
//   inspect  - Hand button / E. Return nothing; call scene.think(...) etc.
//   smack    - wrench tap-press / J
//   tap      - wrench hold / hold J (gentle tap, e.g. sticky needles)
//   useTool  - (scene, obj, toolId) with the selected diagnostic tool
// Or pass strings for inspect/smack/tap as a shortcut for a thought bubble.
//
// fragile: 'fail' - smacking breaks it and fails the work order (key instrument)
//          'star' - smacking breaks it and costs the No Collateral Damage star
//          null   - smack is handled by the smack handler (or just clanks)

export class Interactable extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y, texture, opts = {}) {
    super(scene, x, y, texture);
    this.setOrigin(0.5, 1);
    scene.add.existing(this);
    this.opts = opts;
    this.name = opts.name || texture;
    this.handlers = {
      inspect: opts.inspect,
      smack: opts.smack,
      tap: opts.tap,
      useTool: opts.useTool,
    };
    this.fragile = opts.fragile || null;
    this.broken = false;
    this.enabled = opts.enabled !== false;
    this.setDepth(opts.depth ?? 20);

    this.hl = null;
    if (scene.textures.exists(texture + '_hl')) {
      this.hl = scene.add.image(x, y + 1, texture + '_hl').setOrigin(0.5, 1).setVisible(false);
      this.hl.setDepth(this.depth - 0.1);
    }
  }

  setTexture(key, frame) {
    super.setTexture(key, frame);
    if (this.hl && this.scene.textures.exists(key + '_hl')) this.hl.setTexture(key + '_hl');
    return this;
  }

  setHighlight(on) {
    if (!this.hl) return;
    this.hl.setVisible(on && this.enabled && this.visible);
    this.hl.setPosition(this.x, this.y + 1);
  }

  // Box used for range checks, in world coords.
  get box() {
    const pad = this.opts.pad || 0;
    return {
      left: this.x - this.displayWidth / 2 - pad,
      right: this.x + this.displayWidth / 2 + pad,
      top: this.y - this.displayHeight - pad,
      bottom: this.y + pad,
    };
  }

  run(kind, scene, extra) {
    const h = this.handlers[kind];
    if (typeof h === 'string') { scene.think(h); return true; }
    if (typeof h === 'function') { h(scene, this, extra); return true; }
    return false;
  }

  destroy(fromScene) {
    if (this.hl) this.hl.destroy();
    super.destroy(fromScene);
  }
}

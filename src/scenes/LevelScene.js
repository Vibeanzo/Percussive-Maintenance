// Runs any level: builds the tilemap from ASCII, spawns the tech, handles
// weather, targeting, wrench/inspect/tool actions, the work order flow
// (call-in -> travel -> investigate -> fix -> confirm) and star scoring.
//
// Level-specific logic lives in src/levels/*.js (see level1.js for the API).

import { GAME_WIDTH, GAME_HEIGHT, TILE, MOVE, WRENCH, INTERACT_RANGE, OPERATOR } from '../config.js';
import { TILES, TRUCK_DOOR_X } from '../art/sprites.js';
import { Player } from '../entities/Player.js';
import { Interactable } from '../entities/Interactable.js';
import { Controls } from '../systems/controls.js';
import { Wind } from '../systems/wind.js';
import { sfx, setWind, stopWind } from '../systems/audio.js';
import * as hud from '../ui/hud.js';
import { setHandVisible, setToolButton, resetTouch } from '../ui/touch.js';
import { LEVELS, nextLevelId } from '../levels/index.js';

export const TOOL_DEFS = {
  tempgun: { id: 'tempgun', name: 'Temp gun', icon: '🌡' },
  calibrator: { id: 'calibrator', name: 'Calibrator', icon: '⏲' },
  spares: { id: 'spares', name: 'Truck spares', icon: '📦' },
};

const CHAR_TILES = {
  '#': TILES.DIRT, 'I': TILES.ICE, 'C': TILES.CONCRETE, 'W': TILES.WALL, 'R': TILES.ROOF,
  '-': TILES.CATWALK, 'H': TILES.LADDER, 'T': TILES.LADDER_TOP, 'P': TILES.PIPE,
};
const SOLID = [TILES.DIRT, TILES.DIRT_SNOW, TILES.ICE, TILES.ICE_SNOW, TILES.CONCRETE, TILES.CONCRETE_SNOW,
  TILES.WALL, TILES.ROOF, TILES.ROOF_SNOW, TILES.PIPE, TILES.PIPE_SNOW];
const ONE_WAY = [TILES.CATWALK, TILES.LADDER_TOP];

export class LevelScene extends Phaser.Scene {
  constructor() { super('Level'); }

  init(data) {
    this.levelId = data.levelId;
    this.level = LEVELS[this.levelId];
  }

  create() {
    const L = this.level;
    this.dtAcc = 0;
    this.elapsed = 0;
    this.running = false;
    this.ended = false;
    this.workDone = false; // fix confirmed; waiting to drive off
    this.truck = null;
    this.findings = [];
    this.score = { guess: false, damage: false, notes: [], damaged: new Set() };
    this.interactables = [];
    this.focus = null;
    this.tools = (L.tools || []).map(id => TOOL_DEFS[id]);
    this.toolIndex = 0;

    document.body.classList.add('playing');
    this.buildBackground();
    this.buildMap();
    this.buildWeather();

    const spawn = L.spawn;
    this.player = new Player(this, spawn.x * TILE + TILE / 2, spawn.y * TILE);
    this.physics.add.collider(this.player, this.layer, null, (p, tile) => {
      if (ONE_WAY.includes(tile.index)) {
        return !(p.climbing || p.dropping > 0) && p.body.velocity.y >= 0;
      }
      return true;
    });
    this.events.on('jump', () => sfx('jump'));
    // Locked doors between areas (see addGate).
    this.gateBodies = this.physics.add.staticGroup();
    this.physics.add.collider(this.player, this.gateBodies);

    this.wind = L.wind ? new Wind(L.wind) : null;

    const cam = this.cameras.main;
    // Short maps sit at the bottom of the view with open sky above.
    const camTop = Math.min(0, this.worldH - GAME_HEIGHT);
    cam.setBounds(0, camTop, this.worldW, this.worldH - camTop);
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setFollowOffset(0, 18);
    cam.setDeadzone(30, 45);
    cam.setRoundPixels(true);
    cam.fadeIn(300, 17, 21, 28);

    this.controls = new Controls(this);
    this.laser = this.add.graphics().setDepth(40);

    // Level-specific objects and state.
    this.state = L.create ? L.create(this) : {};

    hud.setHandlers({
      onRadio: () => this.callIn(),
      onWorkOrder: () => this.openWorkOrder(),
      onPause: () => this.pauseGame(),
    });
    this.refreshToolUi();

    this.events.once('shutdown', () => this.cleanup());

    // Work order flow: the operator calls it in, then the card appears.
    this.player.frozen = true;
    this.controls.enabled = false;
    if (L.workOrder) {
      hud.showHud(false);
      this.time.delayedCall(500, () => hud.radio(L.workOrder.callIn));
      this.time.delayedCall(4200, () => {
        hud.hideRadio();
        hud.showWorkOrder(L.workOrder, { accept: true, onClose: () => this.startWork() });
      });
    } else {
      hud.showHud(true, { noRadio: true, noWorkOrder: true, noTimer: true });
      this.startWork();
      if (L.intro) this.time.delayedCall(400, () => hud.radio(L.intro.text, { who: L.intro.who, role: L.intro.role }));
    }
  }

  startWork() {
    this.running = true;
    this.player.frozen = false;
    this.controls.enabled = true;
    if (this.level.workOrder) hud.showHud(true);
    if (this.level.onStart) this.level.onStart(this);
  }

  // ---------------------------------------------------------------------------
  // World building
  // ---------------------------------------------------------------------------
  buildBackground() {
    this.sky = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'sky').setOrigin(0).setScrollFactor(0).setDepth(-10);
    this.hills = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'hills').setOrigin(0).setScrollFactor(0).setDepth(-9);
    this.plant = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'plant').setOrigin(0).setScrollFactor(0).setDepth(-8);
  }

  buildMap() {
    const L = this.level;
    const rows = L.map;
    const h = rows.length;
    const w = Math.max(...rows.map(r => r.length));
    this.worldW = w * TILE;
    this.worldH = h * TILE;
    this.interiors = (L.interiors || []).map(r => new Phaser.Geom.Rectangle(r.x * TILE, r.y * TILE, r.w * TILE, r.h * TILE));

    const inside = (x, y) => this.interiors.some(r => r.contains(x * TILE + 8, y * TILE + 8));
    const raw = rows.map(row => [...row.padEnd(w, '.')].map(ch => CHAR_TILES[ch] ?? -1));
    const data = raw.map((row, y) => row.map((t, x) => {
      const above = y > 0 ? raw[y - 1][x] : -1;
      const openAbove = !SOLID.includes(above);
      if (t === TILES.DIRT && openAbove && !inside(x, y - 1)) return TILES.DIRT_SNOW;
      if (t === TILES.CONCRETE && openAbove && !inside(x, y - 1)) return TILES.CONCRETE_SNOW;
      if (t === TILES.ROOF && openAbove) return TILES.ROOF_SNOW;
      if (t === TILES.PIPE && above !== TILES.PIPE) return TILES.PIPE_SNOW;
      return t;
    }));

    // Interior back walls behind the tiles.
    for (const r of this.interiors) {
      this.add.tileSprite(r.x, r.y, r.width, r.height, 'bg_interior').setOrigin(0).setDepth(5);
    }

    this.map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const ts = this.map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0);
    this.layer = this.map.createLayer(0, ts, 0, 0).setDepth(10);
    this.map.setCollision([...SOLID, ...ONE_WAY]);
    this.layer.forEachTile((t) => {
      if (ONE_WAY.includes(t.index)) t.setCollision(false, false, true, false);
    });
    this.physics.world.setBounds(0, -64, this.worldW, this.worldH + 128);
    this.physics.world.setBoundsCollision(true, true, false, false);
  }

  buildWeather() {
    const L = this.level;
    this.snowZone = new Phaser.Geom.Rectangle(0, 0, GAME_WIDTH + 80, GAME_HEIGHT + 20);
    const fade = (p, k, t) => (t < 0.15 ? t / 0.15 : t > 0.85 ? (1 - t) / 0.15 : 1);
    if (L.snow !== false) {
      this.snow = this.add.particles(0, 0, 'flake', {
        emitZone: { type: 'random', source: this.snowZone },
        lifespan: 3200,
        speedX: { min: -50, max: -20 },
        speedY: { min: 18, max: 40 },
        scale: { min: 0.5, max: 1 },
        alpha: { onEmit: () => 0, onUpdate: fade },
        frequency: 28,
      }).setDepth(4);
      this.snowFront = this.add.particles(0, 0, 'flake_s', {
        emitZone: { type: 'random', source: this.snowZone },
        lifespan: 2400,
        speedX: { min: -70, max: -40 },
        speedY: { min: 30, max: 55 },
        alpha: { onEmit: () => 0, onUpdate: (p, k, t) => fade(p, k, t) * 0.8 },
        frequency: 60,
      }).setDepth(45);
      this.streaks = this.add.particles(0, 0, 'streak', {
        emitZone: { type: 'random', source: this.snowZone },
        lifespan: 700,
        speedX: { min: -260, max: -200 },
        alpha: { onEmit: () => 0, onUpdate: (p, k, t) => fade(p, k, t) * 0.45 },
        frequency: 90,
        emitting: false,
      }).setDepth(44);
    }
    this.puffs = this.add.particles(0, 0, 'puff', {
      lifespan: 900, speedX: { min: 4, max: 14 }, speedY: { min: -10, max: -4 },
      scale: { start: 0.5, end: 1.3 }, alpha: { start: 0.65, end: 0 }, emitting: false,
    }).setDepth(31);
    this.sparks = this.add.particles(0, 0, 'spark', {
      lifespan: 320, speed: { min: 40, max: 110 }, gravityY: 300, emitting: false,
    }).setDepth(41);
    this.chips = this.add.particles(0, 0, 'chip', {
      lifespan: 600, speed: { min: 30, max: 80 }, angle: { min: 200, max: 340 }, gravityY: 400, emitting: false,
    }).setDepth(41);
    this.puffTimer = 1.5;
  }

  // ---------------------------------------------------------------------------
  // Helpers for level scripts
  // ---------------------------------------------------------------------------
  // Place an interactable with its base centre at tile coords (tx can be fractional).
  addInteractable(tx, ty, texture, opts) {
    const obj = new Interactable(this, tx * TILE, ty * TILE, texture, opts);
    this.interactables.push(obj);
    if (texture === 'truck') this.truck = obj; // the job ends back here
    return obj;
  }

  addProp(tx, ty, texture, depth = 15) {
    return this.add.image(tx * TILE, ty * TILE, texture).setOrigin(0.5, 1).setDepth(depth);
  }

  think(text, ms) { hud.think(text, ms); }

  radio(text, opts) { return hud.radio(text, opts); }

  addFinding(id, text) {
    if (this.findings.some(f => f.id === id)) return false;
    this.findings.push({ id, text });
    hud.toast('📋 Finding logged', 'info');
    return true;
  }

  hasFinding(id) { return this.findings.some(f => f.id === id); }

  // kind: 'damage' (No Collateral Damage star) or 'guess' (Root Cause star)
  penalize(kind, note, key) {
    if (key) {
      if (this.score.damaged.has(key)) return;
      this.score.damaged.add(key);
    }
    if (kind === 'damage') {
      if (!this.score.damage) hud.toast('☆ Collateral damage', 'bad');
      this.score.damage = true;
    } else if (kind === 'guess') {
      if (!this.score.guess) hud.toast('☆ Guessing costs stars', 'bad');
      this.score.guess = true;
    } else if (kind === 'time') {
      this.elapsed += 20;
      hud.toast('⏱ +20 s', 'bad');
    }
    if (note) this.score.notes.push(note);
    sfx('bad');
  }

  breakObject(obj) {
    obj.broken = true;
    sfx('crunch');
    this.cameras.main.shake(180, 0.01);
    this.sparks.emitParticleAt(obj.x, obj.y - obj.displayHeight / 2, 14);
    obj.setTint(0x6b6b6b);
    obj.setAngle(-12);
    obj.debris = this.add.image(obj.x + 5, obj.y + 2, 'broken').setOrigin(0.5, 1).setDepth(19);
  }

  // Swap in a good replacement for a broken object.
  repairObject(obj) {
    obj.broken = false;
    obj.clearTint();
    obj.setAngle(0);
    if (obj.debris) { obj.debris.destroy(); obj.debris = null; }
    sfx('door');
    this.sparks.emitParticleAt(obj.x, obj.y - obj.displayHeight / 2, 6);
  }

  // A locked door that blocks the way until gate.open(). Sits on floor row `floorRow` at column tx.
  addGate(tx, floorRow, { lockedText = "Locked. Gotta finish up here first." } = {}) {
    const gate = this.addInteractable(tx + 0.5, floorRow, 'door_locked', {
      name: 'door',
      depth: 17,
      inspect: (sc) => sc.think(gate.isOpen ? "It's open." : lockedText),
      smack: (sc) => sc.think(gate.isOpen ? 'Leave the door alone.' : "Smacking it won't unlock it."),
    });
    gate.isOpen = false;
    const zone = this.add.zone(tx * TILE + TILE / 2, floorRow * TILE - TILE * 1.5, 10, TILE * 3);
    this.gateBodies.add(zone);
    gate.open = () => {
      if (gate.isOpen) return;
      gate.isOpen = true;
      gate.setTexture('door_open');
      zone.body.enable = false;
      sfx('door');
    };
    return gate;
  }

  unlockTool(id) {
    if (this.tools.some(t => t.id === id)) return;
    this.tools.push(TOOL_DEFS[id]);
    this.toolIndex = this.tools.length - 1;
    this.refreshToolUi();
    sfx('pickup');
    hud.toast(`New tool: ${TOOL_DEFS[id].icon} ${TOOL_DEFS[id].name}`, 'info');
  }

  selectTool(id) {
    const i = this.tools.findIndex(t => t.id === id);
    if (i >= 0 && i !== this.toolIndex) { this.toolIndex = i; this.refreshToolUi(); }
  }

  setObjective(text) { hud.setObjective(text); }

  fail(reason, stamp = 'BROKE A GOOD INSTRUMENT') {
    if (this.ended) return;
    this.ended = true;
    this.running = false;
    this.player.frozen = true;
    this.controls.enabled = false;
    sfx('bad');
    const L = this.level;
    this.time.delayedCall(1400, () => {
      hud.showResult({
        failed: true, number: L.workOrder.number, title: L.title, reason, stamp,
        notes: this.score.notes, lesson: L.lesson,
      }, this.resultHandlers(false));
    });
  }

  // The fix is confirmed: stop the clock and score it, then the tech heads
  // back to the truck. The result card shows once they drive off.
  complete() {
    if (this.ended || this.workDone) return;
    this.workDone = true;
    const L = this.level;
    const wo = L.workOrder;
    const stars = L.noStars ? null : {
      root: !this.score.guess,
      rootWhy: this.score.guess ? 'Called it in before finding the cause' : '',
      damage: !this.score.damage,
      damageWhy: this.score.damage ? 'Broke or swapped something that was fine' : '',
      time: this.elapsed <= wo.par,
    };
    this.pendingResult = {
      failed: false, noStars: !!L.noStars, number: wo.number, title: L.title, stars, time: this.elapsed, par: wo.par,
      stamp: L.stamp, lesson: L.lesson, notes: this.score.notes,
    };
    if (L.onComplete) L.onComplete(this);
    sfx('good');
    if (!this.truck) { this.time.delayedCall(4200, () => this.finish()); return; }
    this.time.delayedCall(2600, () => {
      if (!this.ended) this.setObjective(`Job's done. Head back to the truck and ${hud.key('interact')} to drive off`);
    });
  }

  // Climb into the truck and drive off; then show the result.
  driveOff() {
    if (this.ended) return;
    this.ended = true;
    this.running = false;
    this.controls.enabled = false;
    const p = this.player;
    p.frozen = true;
    p.cutscene = true; // the scene animates him now
    p.body.setVelocity(0, 0);
    this.setObjective(null);
    hud.hideThought();
    setHandVisible(false);
    if (this.focus) { this.focus.setHighlight(false); this.focus = null; }
    const t = this.truck;
    t.enabled = false;
    if (t.hl) t.hl.setVisible(false);
    const doorX = t.x - t.width / 2 + TRUCK_DOOR_X;
    t.setTexture('truck_door');
    sfx('door');
    p.setFacing(doorX >= p.x ? 1 : -1);
    p.play('walk', true);
    this.tweens.add({
      targets: p, x: doorX, duration: Math.min(500, Math.abs(doorX - p.x) * 6 + 120),
      onUpdate: () => p.body.updateFromGameObject(),
      onComplete: () => {
        p.setVisible(false);
        p.wrench.setVisible(false);
        p.body.enable = false;
        this.time.delayedCall(250, () => { t.setTexture('truck_drive'); sfx('door'); });
        this.time.delayedCall(800, () => this.driveAway(t));
      },
    });
  }

  driveAway(t) {
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.setBounds(0, cam.getBounds().y, this.worldW + 400, cam.getBounds().height);
    cam.startFollow(t, true, 0.08, 0.08);
    const dust = this.add.particles(0, 0, 'puff', {
      lifespan: 700, speed: { min: 10, max: 40 }, angle: { min: 180, max: 230 }, gravityY: -20,
      scale: { start: 1.2, end: 0.2 }, alpha: { start: 0.7, end: 0 }, tint: 0xb89a7a, emitting: false,
    }).setDepth(t.depth + 1);
    const startX = t.x;
    let wheel = 0;
    this.tweens.add({
      targets: t, x: startX + 520, duration: 3000, ease: 'Quad.easeIn',
      onUpdate: () => {
        const turn = Math.floor((t.x - startX) / 6) % 2;
        if (turn !== wheel) { wheel = turn; t.setTexture(turn ? 'truck_drive2' : 'truck_drive'); }
        if (Math.random() < 0.5) dust.emitParticleAt(t.x - t.width / 2 + 30, t.y - 2, 1);
      },
    });
    this.time.delayedCall(2600, () => this.finish());
  }

  finish() {
    this.ended = true;
    this.running = false;
    this.controls.enabled = false;
    this.player.frozen = true;
    hud.showResult(this.pendingResult, this.resultHandlers(true));
  }


  resultHandlers(passed) {
    const next = nextLevelId(this.levelId);
    return {
      onRetry: () => this.scene.restart({ levelId: this.levelId }),
      onNext: passed && next ? () => this.scene.start('Level', { levelId: next }) : null,
      onMenu: () => this.scene.start('Title'),
    };
  }

  // ---------------------------------------------------------------------------
  // Player actions
  // ---------------------------------------------------------------------------
  findFocus() {
    const p = this.player.body;
    let best = null, bestD = Infinity;
    for (const o of this.interactables) {
      if (!o.enabled || !o.visible) continue;
      const b = o.box;
      const dx = p.center.x < b.left ? b.left - p.center.x : p.center.x > b.right ? p.center.x - b.right : 0;
      const vOverlap = p.bottom > b.top - 6 && p.top < b.bottom + 6;
      if (!vOverlap || dx > INTERACT_RANGE) continue;
      // Prefer things in front of the tech.
      const cx = (b.left + b.right) / 2;
      const behind = Math.sign(cx - p.center.x) === -this.player.facing && dx > 0;
      const d = dx + (behind ? 12 : 0) + Math.abs((b.top + b.bottom) / 2 - p.center.y) * 0.2;
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }

  onInteract() {
    const o = this.focus;
    if (!o) return;
    if (this.workDone && o === this.truck) { this.driveOff(); return; }
    if (o.broken && o.opts.brokenText) { this.think(o.opts.brokenText); return; }
    if (!o.run('inspect', this)) this.think(`It's a ${o.name}.`);
  }

  // Called by the Player at the moment the wrench connects.
  onWrench(kind) {
    const p = this.player;
    const reach = WRENCH.reach;
    const wp = p.wrenchPoint(reach);
    const pb = p.body;
    let target = null, bestD = Infinity;
    for (const o of this.interactables) {
      if (!o.enabled || !o.visible) continue;
      const b = o.box;
      const x0 = Math.min(pb.center.x, wp.x), x1 = Math.max(pb.center.x, wp.x);
      const hitX = b.right >= x0 && b.left <= x1;
      const hitY = pb.bottom > b.top - 4 && pb.top < b.bottom + 4;
      if (!hitX || !hitY) continue;
      const d = Math.abs((b.left + b.right) / 2 - pb.center.x);
      if (d < bestD) { bestD = d; target = o; }
    }

    if (!target) {
      sfx(kind === 'smack' ? 'whoosh' : 'tick');
      return;
    }

    if (kind === 'tap') {
      sfx('tick');
      if (target.broken) { this.think('Nothing left to tap.'); return; }
      if (!target.run('tap', this)) this.think('Tap, tap. Nothing changes.');
      return;
    }

    // Smack!
    sfx('clank');
    this.cameras.main.shake(90, 0.006);
    this.sparks.emitParticleAt(wp.x, wp.y, 6);
    if (target.broken) { this.think('Already broken. Stop it.'); return; }
    if (target.run('smack', this)) return;
    if (target.fragile === 'fail') {
      this.breakObject(target);
      this.think('...uh oh.');
      this.fail(target.opts.failText || `Smacked the ${target.name} and broke it.`);
    } else if (target.fragile === 'star') {
      this.breakObject(target);
      this.think(target.opts.breakText || `Oops. That ${target.name} was fine.`);
      this.penalize('damage', `Broke the ${target.name}.`, target.name);
    } else {
      this.think('CLANG. Nothing happens.');
    }
  }

  currentTool() { return this.tools[this.toolIndex] || null; }

  cycleTool() {
    if (this.tools.length < 2) return;
    this.toolIndex = (this.toolIndex + 1) % this.tools.length;
    sfx('pickup');
    this.refreshToolUi();
    hud.toast(`${this.currentTool().icon} ${this.currentTool().name}`, 'info');
  }

  refreshToolUi() {
    const t = this.currentTool();
    hud.setTool(t);
    setToolButton(t);
  }

  onUseTool() {
    const tool = this.currentTool();
    if (!tool) return;
    const o = this.focus;
    if (tool.id === 'tempgun') this.drawLaser(o);
    if (o && o.run('useTool', this, tool.id)) return;
    if (tool.id === 'tempgun') {
      const air = this.player.indoors ? (this.state.indoorTemp ?? 15) : (this.level.airTemp ?? -24);
      this.think(`Air: ${Math.round(air)}°C.${this.player.indoors ? '' : ' Yep, it\'s cold out.'}`);
    } else {
      this.think(`Nothing to use the ${tool.name.toLowerCase()} on here.`);
    }
  }

  drawLaser(target) {
    const p = this.player;
    const sx = p.body.center.x + p.facing * 7, sy = p.body.center.y - 1;
    const tx = target ? target.x : sx + p.facing * 50;
    const ty = target ? target.y - target.displayHeight / 2 : sy;
    this.laser.clear();
    this.laser.lineStyle(1, 0xff3b3b, 0.8);
    this.laser.lineBetween(sx, sy, tx, ty);
    this.laser.fillStyle(0xff3b3b, 1);
    this.laser.fillRect(tx - 1, ty - 1, 2, 2);
    sfx('tick');
    this.time.delayedCall(350, () => this.laser.clear());
  }

  // The Confirm step: radio the operator to test the equipment.
  callIn() {
    if (!this.running || this.ended || this.callInBusy) return;
    if (!this.level.callIn) return;
    if (this.workDone) { this.think('Job\'s done. Back to the truck.'); return; }
    this.callInBusy = true;
    this.time.delayedCall(1200, () => { this.callInBusy = false; });
    hud.radio(`${OPERATOR.name}, give it a try now.`, { who: 'You', role: 'Instrument Tech' });
    this.time.delayedCall(1700, () => this.level.callIn(this));
  }

  openWorkOrder() {
    if (!this.level.workOrder || this.ended || !this.running) return;
    this.scene.pause();
    hud.showWorkOrder(this.level.workOrder, {
      findings: this.findings,
      timeText: hud.fmtTime(this.elapsed),
      onClose: () => this.resumeGame(),
    });
  }

  pauseGame() {
    if (this.ended || hud.modalOpen()) return;
    this.scene.pause();
    hud.showPause({
      onResume: () => this.resumeGame(),
      onRestart: () => { this.scene.resume(); this.scene.restart({ levelId: this.levelId }); },
      onMenu: () => { this.scene.resume(); this.scene.start('Title'); },
    });
  }

  resumeGame() {
    resetTouch();
    this.scene.resume();
  }

  cleanup() {
    document.body.classList.remove('playing');
    hud.hideRadio();
    hud.hideThought();
    hud.closeModal();
    hud.showHud(false);
    setHandVisible(false);
    setToolButton(null);
    hud.setTool(null);
    hud.setObjective(null);
    stopWind();
    resetTouch();
  }

  // ---------------------------------------------------------------------------
  // Main loop
  // ---------------------------------------------------------------------------
  update(time, delta) {
    const dt = Math.min(delta / 1000, 1 / 30);
    const c = this.controls;
    c.update();
    const p = this.player;
    const cam = this.cameras.main;

    if (c.pressed.pause && !hud.modalOpen()) { this.pauseGame(); return; }
    if (c.pressed.radio) this.callIn();
    if (c.pressed.switchTool) this.cycleTool();

    if (this.wind) this.wind.update(dt);
    p.indoors = this.interiors.some(r => r.contains(p.body.center.x, p.body.center.y));
    p.update(dt, c, this.wind);

    // Fell off the world? Put them back at the start.
    if (p.y > this.worldH + 60) {
      const s = this.level.spawn;
      p.setPosition(s.x * TILE + TILE / 2, s.y * TILE);
      p.body.setVelocity(0, 0);
    }

    // Targeting + highlight.
    const focus = this.running ? this.findFocus() : null;
    if (focus !== this.focus) {
      if (this.focus) this.focus.setHighlight(false);
      if (focus) focus.setHighlight(true);
      this.focus = focus;
      setHandVisible(!!focus);
    } else if (focus) {
      focus.setHighlight(true);
    }
    if (this.running) {
      if (c.pressed.interact) this.onInteract();
      if (c.pressed.tool) this.onUseTool();
    }

    if (this.level.update) this.level.update(this, dt);

    if (this.running && !this.workDone) {
      this.elapsed += dt;
      hud.setTimer(this.elapsed, this.level.workOrder?.par);
    }

    // Parallax.
    this.hills.tilePositionX = cam.scrollX * 0.12;
    this.plant.tilePositionX = cam.scrollX * 0.3;
    this.plant.tilePositionY = (cam.scrollY - (this.worldH - GAME_HEIGHT)) * 0.15;
    this.hills.tilePositionY = (cam.scrollY - (this.worldH - GAME_HEIGHT)) * 0.08;

    this.updateWeather(dt);
    this.positionBubble();
  }

  updateWeather(dt) {
    const cam = this.cameras.main;
    const w = this.wind ? this.wind.value() : 0.15;
    this.snowZone.x = cam.scrollX - 20;
    this.snowZone.y = cam.scrollY - 20;
    if (this.snow) {
      const push = -w * 140;
      for (const em of [this.snow, this.snowFront]) {
        em.forEachAlive((pt) => {
          if (pt._baseVX === undefined || pt.lifeCurrent > pt.life - 20) pt._baseVX = pt.velocityX;
          pt.velocityX = pt._baseVX + push;
        });
      }
      this.streaks.emitting = w > 0.55;
    }
    setWind(Math.min(1, w), this.player.indoors);

    // Breath puffs in the cold.
    const p = this.player;
    this.puffTimer -= dt;
    if (this.puffTimer <= 0 && !p.indoors) {
      this.puffTimer = 2 + Math.random() * 1.5;
      if (!p.climbing) this.puffs.emitParticleAt(p.x + p.facing * 9, p.y - 29, 2);
    }
    if (p.facing < 0) this.puffs.speedX = { min: -14, max: -4 };
  }

  positionBubble() {
    const rect = this.game.canvas.getBoundingClientRect();
    const scale = rect.width / GAME_WIDTH;
    const cam = this.cameras.main;
    const x = rect.left + (this.player.x - cam.worldView.x) * scale;
    const y = rect.top + (this.player.y - 49 - cam.worldView.y) * scale;
    hud.positionThought(x, y);
  }
}

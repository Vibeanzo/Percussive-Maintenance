// The instrument tech: weighty but forgiving movement (coyote time, jump
// buffering, variable jump height), ladders, ice slip, wind push, and the
// wrench (quick press = smack, brief hold = gentle tap).

import { MOVE, WRENCH, TILE } from '../config.js';
import { TILES, PLAYER_FRAME_W, PLAYER_FRAME_H } from '../art/sprites.js';
import { WRENCH_PIVOT } from '../art/tech.js';

const BODY_W = 12;
const BODY_H = 34;
// Frames have the head centred, so the hitbox is centred too and flipping needs no shift.
const BODY_OFF_X = (PLAYER_FRAME_W - BODY_W) / 2;
const WRENCH_W = 15; // the swing sprite; it pivots at the end of its handle

export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'tech', 'idle0');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    this.setDepth(30);
    this.body.setSize(BODY_W, BODY_H);
    this.body.setMaxVelocityY(MOVE.maxFall);
    this.facing = 1;
    this.applyBodyOffset();

    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCut = false;
    this.climbing = false;
    this.dropping = 0;
    this.onIce = false;
    this.indoors = false;
    this.frozen = false; // input locked (cutscenes, modals)
    this.cutscene = false; // the scene moves and animates him (e.g. climbing into the truck)

    this.wrenchHeld = 0;
    this.wrenchTapFired = false;
    this.wrenchCooldown = 0;
    this.action = null; // { kind, t }

    // The wrench is drawn in his hand; during a swing it is this separate sprite.
    this.wrench = scene.add.image(x, y, 'wrench').setDepth(31).setVisible(false);
    this.once(Phaser.GameObjects.Events.DESTROY, () => this.wrench.destroy());

    makeAnims(scene);
    this.play('idle');
  }

  applyBodyOffset() {
    this.body.setOffset(BODY_OFF_X, PLAYER_FRAME_H - BODY_H);
  }

  get grounded() {
    return this.body.blocked.down || this.body.touching.down;
  }

  // Tile under a world point on the main layer.
  tileAt(x, y) {
    const t = this.scene.layer.getTileAtWorldXY(x, y, true);
    return t ? t.index : -1;
  }

  isLadder(x, y) {
    const i = this.tileAt(x, y);
    return i === TILES.LADDER || i === TILES.LADDER_TOP;
  }

  update(dt, controls, wind) {
    if (this.cutscene) return;
    const body = this.body;
    const cx = body.center.x;
    const bottom = body.bottom;

    this.wrenchCooldown = Math.max(0, this.wrenchCooldown - dt);
    this.dropping = Math.max(0, this.dropping - dt);

    if (this.frozen) {
      body.setVelocityX(body.velocity.x * 0.8);
      if (this.climbing) body.setVelocityY(0);
      this.animate(0);
      return;
    }

    const mx = controls.moveX;

    // ----- Ladders -------------------------------------------------------
    if (!this.climbing) {
      const ladderHere = this.isLadder(cx, body.center.y);
      const ladderBelow = this.isLadder(cx, bottom + 2);
      if ((controls.up && ladderHere) || (controls.down && this.grounded && ladderBelow)) {
        this.startClimb();
      }
    }

    if (this.climbing) {
      const my = Math.abs(controls.moveY) > 0.3 ? Math.sign(controls.moveY) : 0;
      body.setVelocity(0, my * MOVE.climbSpeed);
      const feetOnLadder = this.isLadder(cx, body.bottom - 1);
      const bodyOnLadder = this.isLadder(cx, body.center.y) || this.isLadder(cx, body.bottom + 1);

      if (my < 0 && !feetOnLadder) {
        // Climbed off the top: stand on the ladder-top platform.
        const tileY = Math.floor((body.bottom + 1) / TILE) * TILE;
        this.stopClimb();
        this.y = tileY; // sprite origin is at the feet: snap them to the platform top
        body.updateFromGameObject();
        body.setVelocityY(0);
      } else if (!bodyOnLadder) {
        this.stopClimb();
      } else if (my > 0 && body.blocked.down && !this.isLadder(cx, body.bottom + 2)) {
        this.stopClimb(); // reached solid floor at the bottom
      } else if (controls.pressed.jump) {
        this.stopClimb();
        if (mx !== 0) {
          body.setVelocity(mx * MOVE.runSpeed, -MOVE.jumpVelocity * 0.7);
          this.scene.events.emit('jump');
        }
      }
      if (Math.abs(mx) > 0.5) this.setFacing(Math.sign(mx));
      this.handleWrench(dt, controls);
      this.animate(dt);
      return;
    }

    // ----- Ground / ice / wind ------------------------------------------
    const grounded = this.grounded;
    const under = this.tileAt(cx, bottom + 2);
    this.onIce = grounded && (under === TILES.ICE || under === TILES.ICE_SNOW);

    if (grounded) this.coyote = MOVE.coyoteTime;
    else this.coyote = Math.max(0, this.coyote - dt);

    const acting = this.action && this.action.kind === 'smack';
    const speedScale = acting ? 0.35 : 1;
    let target = mx * MOVE.runSpeed * speedScale;

    // Wind: pushes hardest in the air and on ice; barely nudges you standing on dry ground.
    let windPush = 0;
    if (wind && !this.indoors) {
      const f = wind.force(MOVE.windMaxPush);
      const k = !grounded ? 0.85 : this.onIce ? 1.0 : (Math.abs(mx) > 0.1 ? 0.6 : 0.12);
      windPush = f * k;
      target += windPush;
    }

    let accel;
    if (!grounded) accel = Math.abs(mx) > 0.1 ? MOVE.airAccel : MOVE.airDecel;
    else if (this.onIce) accel = Math.abs(mx) > 0.1 ? MOVE.iceAccel : MOVE.iceDecel;
    else accel = Math.abs(mx) > 0.1 ? MOVE.groundAccel : MOVE.groundDecel;

    body.setVelocityX(approach(body.velocity.x, target, accel * dt));
    if (Math.abs(mx) > 0.2 && !acting) this.setFacing(Math.sign(mx));

    // ----- Jumping -------------------------------------------------------
    if (controls.pressed.jump) {
      if (controls.down && grounded && this.standingOnOneWay()) {
        this.dropping = 0.25; // drop through a catwalk
      } else {
        this.jumpBuffer = MOVE.jumpBuffer;
      }
    } else {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    }

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      body.setVelocityY(-MOVE.jumpVelocity);
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.jumpCut = false;
      this.scene.events.emit('jump');
    }
    if (!controls.held.jump && body.velocity.y < 0 && !this.jumpCut) {
      body.setVelocityY(body.velocity.y * MOVE.jumpCutFactor);
      this.jumpCut = true;
    }
    if (grounded) this.jumpCut = false;

    this.handleWrench(dt, controls);
    this.animate(dt);
  }

  standingOnOneWay() {
    const i = this.tileAt(this.body.center.x, this.body.bottom + 2);
    return i === TILES.CATWALK;
  }

  startClimb() {
    this.climbing = true;
    this.body.setAllowGravity(false);
    this.body.setVelocity(0, 0);
    // Snap to the ladder's centre.
    const col = Math.floor(this.body.center.x / TILE);
    this.x = col * TILE + TILE / 2;
    this.body.updateFromGameObject();
  }

  stopClimb() {
    this.climbing = false;
    this.body.setAllowGravity(true);
  }

  setFacing(dir) {
    if (dir === this.facing) return;
    this.facing = dir;
    this.setFlipX(dir < 0);
    this.applyBodyOffset();
  }

  // Wrench timing: release before tapHoldTime = smack; keep holding = gentle tap.
  handleWrench(dt, controls) {
    if (this.action) {
      this.action.t += dt;
      const a = this.action;
      if (a.kind === 'smack') {
        if (!a.hitDone && a.t >= 0.09) {
          a.hitDone = true;
          this.scene.onWrench('smack');
        }
        if (a.t >= 0.3) this.action = null;
      } else if (a.kind === 'tap') {
        if (a.t >= 0.35) this.action = null;
      }
    }

    if (controls.pressed.wrench && this.wrenchCooldown <= 0 && !this.action) {
      this.wrenchHeld = 0.0001;
      this.wrenchTapFired = false;
    }
    if (this.wrenchHeld > 0) {
      if (controls.held.wrench) {
        this.wrenchHeld += dt;
        if (!this.wrenchTapFired && this.wrenchHeld >= WRENCH.tapHoldTime) {
          this.wrenchTapFired = true;
          this.action = { kind: 'tap', t: 0 };
          this.wrenchCooldown = WRENCH.cooldown;
          this.scene.onWrench('tap');
        }
      } else {
        if (!this.wrenchTapFired) {
          this.action = { kind: 'smack', t: 0, hitDone: false };
          this.wrenchCooldown = WRENCH.cooldown;
        }
        this.wrenchHeld = 0;
      }
    }
  }

  animate() {
    const body = this.body;
    const a = this.action;
    // Wrench pose: [body frame, pivot, angle in degrees facing right]
    let swing = null;
    if (a && a.kind === 'smack') swing = a.t < 0.09 ? ['windup', 'up', -105] : ['hit', 'fwd', 35];
    else if (a && a.kind === 'tap') swing = ['hit', 'fwd', a.t < 0.12 ? -12 : 6];
    else if (this.wrenchHeld > 0.08 && !this.wrenchTapFired) swing = ['hit', 'fwd', -25];
    if (this.climbing) swing = null;
    this.poseWrench(swing);

    if (this.climbing) {
      if (Math.abs(body.velocity.y) > 1) this.playIf('climb');
      else this.anims.pause();
      return;
    }
    if (this.anims.isPaused) this.anims.resume();
    if (swing) { this.anims.stop(); this.setFrame(swing[0]); return; }

    if (!this.grounded) {
      this.anims.stop();
      this.setFrame(body.velocity.y < 0 ? 'jump' : 'fall');
    } else if (Math.abs(body.velocity.x) > 12) {
      const speed = Math.abs(body.velocity.x);
      if (speed < MOVE.runSpeed * 0.6) {
        this.playIf('walk');
        this.anims.timeScale = Math.max(0.6, speed / (MOVE.runSpeed * 0.45));
      } else {
        this.playIf('run');
        this.anims.timeScale = Math.max(0.7, Math.min(1.3, speed / MOVE.runSpeed));
      }
    } else {
      this.playIf('idle');
      this.anims.timeScale = 1;
    }
  }

  poseWrench(swing) {
    const w = this.wrench;
    if (!swing) { w.setVisible(false); return; }
    const [, pivotKey, angle] = swing;
    const pivot = WRENCH_PIVOT[pivotKey];
    const f = this.facing;
    w.setVisible(true);
    w.setPosition(this.x + f * pivot.x, this.y + pivot.y);
    w.setFlipX(f < 0);
    w.setOrigin(f > 0 ? 1.5 / WRENCH_W : 1 - 1.5 / WRENCH_W, 0.5);
    w.setAngle(angle * f);
  }

  playIf(key) {
    if (!this.anims.isPlaying || this.anims.currentAnim?.key !== key) this.play(key);
  }

  // Point in front of the tech where the wrench lands.
  wrenchPoint(reach) {
    return { x: this.body.center.x + this.facing * reach, y: this.body.center.y - 2 };
  }
}

function approach(v, target, step) {
  if (v < target) return Math.min(v + step, target);
  if (v > target) return Math.max(v - step, target);
  return v;
}

function makeAnims(scene) {
  if (scene.anims.exists('idle')) return;
  const seq = (prefix, n) => Array.from({ length: n }, (_, i) => ({ key: 'tech', frame: prefix + i }));
  scene.anims.create({ key: 'idle', frames: [{ key: 'tech', frame: 'idle0', duration: 900 }, { key: 'tech', frame: 'idle1', duration: 600 }], repeat: -1 });
  scene.anims.create({ key: 'walk', frames: seq('walk', 6), frameRate: 10, repeat: -1 });
  scene.anims.create({ key: 'run', frames: seq('run', 6), frameRate: 13, repeat: -1 });
  scene.anims.create({ key: 'climb', frames: seq('climb', 2), frameRate: 6, repeat: -1 });
}

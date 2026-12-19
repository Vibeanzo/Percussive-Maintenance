// The instrument tech: weighty but forgiving movement (coyote time, jump
// buffering, variable jump height), ladders, ice slip, wind push, and the
// wrench (quick press = smack, brief hold = gentle tap).

import { MOVE, WRENCH, TILE } from '../config.js';
import { TILES, PLAYER_FRAME_W, PLAYER_FRAME_H } from '../art/sprites.js';

const BODY_W = 10;
const BODY_H = 21;
// The hitbox sits on the torso (frame columns 4-13 facing right); flipping mirrors it.
const OFF_RIGHT = 4;
const OFF_LEFT = PLAYER_FRAME_W - OFF_RIGHT - BODY_W;
// How far the body centre is from the sprite's x when facing right (negative = left of it).
const BODY_SHIFT = OFF_RIGHT + BODY_W / 2 - PLAYER_FRAME_W / 2;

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

    this.wrenchHeld = 0;
    this.wrenchTapFired = false;
    this.wrenchCooldown = 0;
    this.action = null; // { kind, t }

    makeAnims(scene);
    this.play('idle');
  }

  applyBodyOffset() {
    this.body.setOffset(this.facing > 0 ? OFF_RIGHT : OFF_LEFT, PLAYER_FRAME_H - BODY_H);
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
    this.x = col * TILE + TILE / 2 - BODY_SHIFT * this.facing;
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
    if (this.climbing) {
      if (Math.abs(body.velocity.y) > 1) this.playIf('climb');
      else this.anims.pause();
      return;
    }
    if (this.anims.isPaused) this.anims.resume();
    if (a && a.kind === 'smack') { this.setFrame(a.t < 0.09 ? 'windup' : 'hit'); this.anims.stop(); return; }
    if (a && a.kind === 'tap') { this.setFrame(a.t < 0.12 ? 'hit' : 'idle0'); this.anims.stop(); return; }
    if (this.wrenchHeld > 0.08 && !this.wrenchTapFired) { this.setFrame('hit'); this.anims.stop(); return; }

    if (!this.grounded) {
      this.anims.stop();
      this.setFrame(body.velocity.y < 0 ? 'jump' : 'fall');
    } else if (Math.abs(body.velocity.x) > 12) {
      this.playIf('run');
      this.anims.timeScale = Math.max(0.6, Math.min(1.4, Math.abs(body.velocity.x) / 80));
    } else {
      this.playIf('idle');
      this.anims.timeScale = 1;
    }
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
  scene.anims.create({ key: 'idle', frames: [{ key: 'tech', frame: 'idle0', duration: 900 }, { key: 'tech', frame: 'idle1', duration: 600 }], repeat: -1 });
  scene.anims.create({ key: 'run', frames: ['run0', 'run1', 'run2', 'run3'].map(f => ({ key: 'tech', frame: f })), frameRate: 10, repeat: -1 });
  scene.anims.create({ key: 'climb', frames: ['climb0', 'climb1'].map(f => ({ key: 'tech', frame: f })), frameRate: 6, repeat: -1 });
}

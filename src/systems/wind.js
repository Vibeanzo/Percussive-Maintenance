// Gusty prairie wind: calm spells broken up by gusts. value() is 0..1;
// force() is a signed horizontal push in px/s (negative = blowing left).

export class Wind {
  constructor({ strength = 1, direction = -1, calm = [2.5, 4.5], gust = [1.5, 3] } = {}) {
    this.strength = strength;
    this.direction = direction;
    this.calmRange = calm;
    this.gustRange = gust;
    this.level = 0;          // smoothed 0..1
    this.target = 0.15;
    this.gusting = false;
    this.timer = rand(...calm);
    this.onGust = null;      // callback when a gust starts
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.gusting = !this.gusting;
      if (this.gusting) {
        this.target = 0.7 + Math.random() * 0.3;
        this.timer = rand(...this.gustRange);
        if (this.onGust) this.onGust();
      } else {
        this.target = 0.1 + Math.random() * 0.15;
        this.timer = rand(...this.calmRange);
      }
    }
    const rate = this.gusting ? 2.5 : 1.2;
    this.level += (this.target - this.level) * Math.min(1, rate * dt);
  }

  value() { return this.level * this.strength; }

  force(maxPush) { return this.direction * this.value() * maxPush; }
}

function rand(a, b) { return a + Math.random() * (b - a); }

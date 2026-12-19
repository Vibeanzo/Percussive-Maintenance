import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { showTitle, showHud } from '../ui/hud.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    showHud(false);
    this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'sky').setOrigin(0);
    this.hills = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'hills').setOrigin(0);
    this.plant = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'plant').setOrigin(0);
    // Snowy ground strip.
    const g = this.add.graphics();
    g.fillStyle(0xf4f8ff).fillRect(0, GAME_HEIGHT - 22, GAME_WIDTH, 22);
    g.fillStyle(0xc9daee).fillRect(0, GAME_HEIGHT - 17, GAME_WIDTH, 1);

    this.add.image(60, GAME_HEIGHT - 16, 'truck').setOrigin(0.5, 1);
    this.tech = this.add.sprite(100, GAME_HEIGHT - 16, 'tech', 'idle0').setOrigin(0.5, 1);
    if (!this.anims.exists('title-idle')) {
      this.anims.create({ key: 'title-idle', frames: [{ key: 'tech', frame: 'idle0', duration: 900 }, { key: 'tech', frame: 'idle1', duration: 600 }], repeat: -1 });
    }
    this.tech.play('title-idle');

    this.add.particles(0, 0, 'flake', {
      x: { min: 0, max: GAME_WIDTH + 60 }, y: -4,
      lifespan: 5000, speedX: { min: -40, max: -15 }, speedY: { min: 20, max: 40 },
      scale: { min: 0.5, max: 1 }, frequency: 60,
    });

    showTitle([
      { label: 'Work Order #1000: Calibration Rounds', sub: 'Tutorial. Gord sends you around the plant.', onClick: () => this.scene.start('Level', { levelId: 'tutorial' }) },
      { label: 'Work Order #1001: Cold Snap', sub: "Pump won't start. \"The temp switch is broken.\"", onClick: () => this.scene.start('Level', { levelId: 'level1' }) },
      { label: 'Test Yard', sub: 'Movement and tools sandbox', onClick: () => this.scene.start('Level', { levelId: 'sandbox' }) },
      { label: 'Work Orders #1002 to #1005', sub: 'Coming soon', disabled: true, onClick: () => {} },
    ]);
  }

  update(time) {
    this.hills.tilePositionX = time * 0.003;
    this.plant.tilePositionX = time * 0.008;
  }
}

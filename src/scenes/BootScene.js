import { generateArt } from '../art/sprites.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    generateArt(this);
    const params = new URLSearchParams(location.search);
    const level = params.get('level');
    if (level) this.scene.start('Level', { levelId: level });
    else this.scene.start('Title');
  }
}

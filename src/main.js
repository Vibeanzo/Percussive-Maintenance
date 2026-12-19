import { GAME_WIDTH, GAME_HEIGHT, MOVE } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { LevelScene } from './scenes/LevelScene.js';
import { initHud } from './ui/hud.js';
import { initTouch } from './ui/touch.js';

initHud();
initTouch();

const debug = new URLSearchParams(location.search).has('debug');

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#9fbfdd',
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: MOVE.gravity }, debug, tileBias: 20 },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: { activePointers: 4 },
  scene: [BootScene, TitleScene, LevelScene],
});

window.__game = game; // handy for debugging in the console

// All game art is generated at boot from pixel maps and small drawing routines,
// so the 8-bit look lives in code and every sprite is an easy text edit.

import { TILE, GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { TECH_FRAMES, TECH_PAL, TECH_FRAME_W, TECH_FRAME_H } from './tech.js';

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------
export const PAL = {
  K: '#1a1c2c', // outline
  H: '#2f6fe0', // hard hat blue
  h: '#86b6ff', // hard hat highlight
  d: '#1d48a3', // hard hat brim
  S: '#eab48a', // skin
  s: '#c48a5c', // skin shade
  r: '#6b4423', // beard / hair
  g: '#15161c', // dark safety glasses
  G: '#6f8fb8', // glasses glint
  B: '#2850a8', // coveralls
  b: '#1b3473', // coverall shade / belt
  Y: '#ffd23f', // hi-vis yellow
  v: '#c3cbd4', // reflective silver
  R: '#5b6573', // chest radio
  P: '#8a5a2e', // tool pouch
  p: '#e08a2c', // hammer handle
  L: '#5c636e', // gloves
  l: '#3e434c', // glove shade
  T: '#8a5530', // boots
  t: '#5a3418', // boot soles
  M: '#c7d0d9', // wrench steel
  m: '#6f7b88', // wrench shade
  W: '#ffffff',
};

export const COLORS = {
  snow: '#f4f8ff',
  snowShade: '#c9daee',
  snowDeep: '#a9c1dd',
  dirt: '#4e4440',
  dirtDark: '#433a37',
  steel: '#5d6b7a',
  steelDark: '#465260',
  steelLight: '#7d8b9a',
  safetyYellow: '#ffd23f',
  safetyOrange: '#f28c28',
  safetyRed: '#e5383b',
  highlight: '#ffe14d',
};

// ---------------------------------------------------------------------------
// The instrument tech: built by the rig in src/art/tech.js (32 x 45 frames,
// facing right, feet on the bottom row, body centred). He carries the wrench
// in hand; during a swing it becomes the separate 'wrench' sprite below.
// ---------------------------------------------------------------------------
export const PLAYER_FRAME_W = TECH_FRAME_W;
export const PLAYER_FRAME_H = TECH_FRAME_H;
export const PLAYER_FRAMES = TECH_FRAMES;
export const PLAYER_PAL = TECH_PAL;

// Crescent wrench, handle on the left (pivot), jaw on the right.
const WRENCH_MAP = [
  '.........KK.KK.',
  'KKKKKKKKKWWKWWK',
  'KWWWWWWWWWWWWvK',
  'KvvvvvvvvvWWWWK',
  'KKKKKKKKKWWKWWK',
  '.........KK.KK.',
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function paintMap(ctx, map, ox = 0, oy = 0, pal = PAL) {
  for (let y = 0; y < map.length; y++) {
    const row = map[y];
    for (let x = 0; x < row.length; x++) {
      const c = row[x];
      if (c === '.' || c === ' ') continue;
      ctx.fillStyle = pal[c] || '#ff00ff';
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function canvasTexture(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx, w, h);
  tex.refresh();
  return tex;
}

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// Deterministic pseudo-random so tiles look the same every load.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Builds "<key>_hl": the same image with a 1px highlight outline, for "you can interact with this".
export function makeOutline(scene, key, color = COLORS.highlight) {
  const src = scene.textures.get(key).getSourceImage();
  const w = src.width, h = src.height;
  const tmp = document.createElement('canvas');
  tmp.width = w; tmp.height = h;
  const tctx = tmp.getContext('2d');
  tctx.drawImage(src, 0, 0);
  const data = tctx.getImageData(0, 0, w, h).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
  canvasTexture(scene, key + '_hl', w + 2, h + 2, (ctx) => {
    ctx.fillStyle = color;
    for (let y = -1; y <= h; y++) {
      for (let x = -1; x <= w; x++) {
        if (solid(x, y)) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
          ctx.fillRect(x + 1, y + 1, 1, 1);
        }
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Tiny 3x5 LCD font for instrument displays
// ---------------------------------------------------------------------------
const GLYPHS = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '011', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  '-': ['000', '000', '111', '000', '000'],
  '.': ['000', '000', '000', '000', '010'],
  'C': ['111', '100', '100', '100', '111'],
  'L': ['100', '100', '100', '100', '111'],
  'O': ['111', '101', '101', '101', '111'],
  'W': ['101', '101', '101', '111', '101'],
  'P': ['111', '101', '111', '100', '100'],
  'S': ['111', '100', '111', '001', '111'],
  'I': ['111', '010', '010', '010', '111'],
  'E': ['111', '100', '111', '100', '111'],
  'R': ['110', '101', '110', '101', '101'],
  'H': ['101', '101', '111', '101', '101'],
  'K': ['101', '110', '100', '110', '101'],
  'o': ['111', '101', '111', '000', '000'], // degree sign
  ' ': ['000', '000', '000', '000', '000'],
};

// Draws text into a Phaser Graphics object with the 3x5 font. Returns the width used.
export function drawLcdText(g, x, y, text, color) {
  g.fillStyle(color, 1);
  let cx = x;
  for (const ch of String(text)) {
    const glyph = GLYPHS[ch] || GLYPHS[' '];
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        if (glyph[gy][gx] === '1') g.fillRect(cx + gx, y + gy, 1, 1);
      }
    }
    cx += 4;
  }
  return cx - x;
}

// ---------------------------------------------------------------------------
// Tiles. Index order here is the tile index in the tilemap.
// ---------------------------------------------------------------------------
export const TILES = {
  EMPTY: -1,
  DIRT: 0,
  DIRT_SNOW: 1,
  ICE: 2,
  CONCRETE: 3,
  CONCRETE_SNOW: 4,
  WALL: 5,
  ROOF: 6,
  ROOF_SNOW: 7,
  CATWALK: 8,
  LADDER: 9,
  LADDER_TOP: 10,
  PIPE: 11,
  PIPE_SNOW: 12,
  ICE_SNOW: 13,
};
const TILE_COUNT = 14;

function drawTile(ctx, index, ox) {
  const r = rng(index * 977 + 13);
  const T = TILE;
  const snowCap = (depth = 4) => {
    rect(ctx, COLORS.snow, ox, 0, T, depth);
    rect(ctx, COLORS.snowShade, ox, depth, T, 1);
    // lumpy lower edge
    for (let x = 0; x < T; x += 3) {
      if (r() > 0.45) rect(ctx, COLORS.snow, ox + x, depth, 2, 1);
      if (r() > 0.7) rect(ctx, COLORS.snowShade, ox + x + 1, depth + 1, 1, 1);
    }
    rect(ctx, '#ffffff', ox + 2, 1, 3, 1);
    rect(ctx, '#ffffff', ox + 10, 1, 2, 1);
  };
  switch (index) {
    case TILES.DIRT:
    case TILES.DIRT_SNOW: {
      rect(ctx, COLORS.dirt, ox, 0, T, T);
      for (let i = 0; i < 6; i++) {
        rect(ctx, r() > 0.5 ? COLORS.dirtDark : '#5f5047', ox + Math.floor(r() * 15), Math.floor(r() * 15), 2, 1);
      }
      if (r() > 0.4) rect(ctx, '#7a7f88', ox + Math.floor(r() * 13), 3 + Math.floor(r() * 10), 2, 1); // gravel
      if (index === TILES.DIRT_SNOW) snowCap(6);
      break;
    }
    case TILES.ICE:
    case TILES.ICE_SNOW: {
      rect(ctx, '#a8dcf7', ox, 0, T, T);
      rect(ctx, '#7fc0e6', ox, T - 3, T, 3);
      rect(ctx, '#d9f3ff', ox, 0, T, 2);
      for (let i = 0; i < 3; i++) {
        const sx = Math.floor(r() * 10) + 2, sy = Math.floor(r() * 8) + 4;
        rect(ctx, '#ffffff', ox + sx, sy, 1, 1);
        rect(ctx, '#ffffff', ox + sx + 1, sy - 1, 1, 1);
        rect(ctx, '#ffffff', ox + sx + 2, sy - 2, 1, 1);
      }
      rect(ctx, '#5fa3cf', ox, 0, 1, T);
      if (index === TILES.ICE_SNOW) {
        rect(ctx, COLORS.snow, ox, 0, T, 2);
        rect(ctx, COLORS.snow, ox + 3, 2, 4, 1);
      }
      break;
    }
    case TILES.CONCRETE:
    case TILES.CONCRETE_SNOW: {
      rect(ctx, '#959ca5', ox, 0, T, T);
      rect(ctx, '#b4bac1', ox, 0, T, 2);
      rect(ctx, '#7b828b', ox, T - 1, T, 1);
      rect(ctx, '#7b828b', ox + T - 1, 0, 1, T);
      for (let i = 0; i < 6; i++) rect(ctx, '#868d96', ox + Math.floor(r() * 15), 3 + Math.floor(r() * 12), 1, 1);
      if (index === TILES.CONCRETE_SNOW) snowCap(3);
      break;
    }
    case TILES.WALL: {
      for (let x = 0; x < T; x++) {
        rect(ctx, x % 4 < 2 ? COLORS.steel : COLORS.steelDark, ox + x, 0, 1, T);
      }
      rect(ctx, COLORS.steelLight, ox, 0, T, 1);
      rect(ctx, '#3a4450', ox, 8, T, 1);
      break;
    }
    case TILES.ROOF:
    case TILES.ROOF_SNOW: {
      rect(ctx, '#3a4350', ox, 0, T, T);
      rect(ctx, '#4b5564', ox, 0, T, 3);
      rect(ctx, '#2a313b', ox, T - 2, T, 2);
      for (let x = 2; x < T; x += 5) rect(ctx, '#323a45', ox + x, 4, 1, 9);
      if (index === TILES.ROOF_SNOW) snowCap(5);
      break;
    }
    case TILES.CATWALK: {
      rect(ctx, '#8a96a3', ox, 0, T, 4);
      for (let x = 1; x < T; x += 3) rect(ctx, '#4a5562', ox + x, 1, 2, 2);
      rect(ctx, COLORS.safetyYellow, ox, 4, T, 2); // toe kick
      rect(ctx, '#b8951f', ox, 6, T, 1);
      break;
    }
    case TILES.LADDER:
    case TILES.LADDER_TOP: {
      rect(ctx, COLORS.safetyYellow, ox + 2, 0, 2, T);
      rect(ctx, COLORS.safetyYellow, ox + 12, 0, 2, T);
      rect(ctx, '#b8951f', ox + 3, 0, 1, T);
      rect(ctx, '#b8951f', ox + 13, 0, 1, T);
      for (let y = 2; y < T; y += 5) rect(ctx, '#c9d1d9', ox + 4, y, 8, 1);
      if (index === TILES.LADDER_TOP) {
        rect(ctx, '#8a96a3', ox, 0, T, 4);
        for (let x = 1; x < T; x += 3) rect(ctx, '#4a5562', ox + x, 1, 2, 2);
      }
      break;
    }
    case TILES.PIPE:
    case TILES.PIPE_SNOW: {
      for (let p = 0; p < 2; p++) {
        const py = p * 8;
        rect(ctx, '#c9d1d9', ox, py, T, 7);
        rect(ctx, '#eef2f6', ox, py + 1, T, 2);
        rect(ctx, '#8d98a3', ox, py + 5, T, 2);
        rect(ctx, '#2c333c', ox, py + 7, T, 1);
        rect(ctx, '#a7b1bb', ox + 7, py, 1, 7); // jacket seam
      }
      if (index === TILES.PIPE_SNOW) snowCap(3);
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Props and interactables
// ---------------------------------------------------------------------------
function outlineBox(ctx, x, y, w, h, fill, stroke = PAL.K) {
  rect(ctx, stroke, x, y, w, h);
  rect(ctx, fill, x + 1, y + 1, w - 2, h - 2);
}

// PM Instrumentation service truck: white crew-cab pickup facing right, amber
// light bar, yellow stripe and blue swoosh, door logo, bed rack with toolboxes,
// hose reel and an orange whip flag. 168 x 72.
// mode: 'park' | 'door' (driver door open) | 'drive' / 'drive2' (tech at the wheel; wheels turn)
export const TRUCK_W = 168;
export const TRUCK_H = 72;
const TRUCK_WHEELS = [36, 128]; // wheel centres (x); they sit on the bottom row
const TRUCK_DOOR_X = 112;        // where the tech climbs in, from the truck's left edge

function disc(ctx, color, cx, cy, r) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      if (dx * dx + dy * dy <= r * r) rect(ctx, color, x, y, 1, 1);
    }
  }
}

const PM_GLYPHS = {
  P: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
  M: ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X', 'X...X', 'X...X'],
};
function drawPmLogo(ctx, x, y) {
  const navy = '#1b2a6b';
  ['P', 'M'].forEach((ch, n) => PM_GLYPHS[ch].forEach((row, r) => {
    [...row].forEach((c, k) => { if (c === 'X') rect(ctx, navy, x + n * 7 + k, y + r, 2, 1); }); // bold
  }));
  // yellow crescent sweeping round the letters
  const Y = COLORS.safetyYellow;
  for (const [dx, dy] of [[14, -1], [15, 0], [16, 1], [16, 2], [17, 3], [16, 4], [16, 5], [15, 6], [14, 7], [15, -1], [16, 0], [17, 1], [17, 2], [18, 3], [17, 4], [17, 5], [16, 6]]) rect(ctx, Y, x + dx, y + dy, 1, 1);
  rect(ctx, '#5b6573', x, y + 9, 19, 1); // "INSTRUMENTATION"
}

function drawTruckWheel(ctx, cx, turn) {
  const cy = TRUCK_H - 12;
  disc(ctx, PAL.K, cx, cy, 12);
  disc(ctx, '#2a2a30', cx, cy, 11);
  // knobby tread with mud caked on the lower half
  for (let a = 0; a < 16; a++) {
    const t = (a / 16) * Math.PI * 2 + (turn ? Math.PI / 16 : 0);
    const x = Math.round(cx - 0.5 + Math.cos(t) * 10), y = Math.round(cy - 0.5 + Math.sin(t) * 10);
    rect(ctx, Math.sin(t) > 0.2 ? '#7a5634' : '#3c3c44', x, y, 1, 1);
  }
  disc(ctx, '#5b6573', cx, cy, 6.5);
  disc(ctx, '#b4bcc6', cx, cy, 5.5);
  disc(ctx, '#7d8794', cx, cy, 2.5);
  for (let a = 0; a < 5; a++) {
    const t = (a / 5) * Math.PI * 2 + (turn ? Math.PI / 5 : 0);
    rect(ctx, '#2a2a30', Math.round(cx - 0.5 + Math.cos(t) * 4), Math.round(cy - 0.5 + Math.sin(t) * 4), 1, 1);
  }
}

function drawTruck(ctx, mode = 'park') {
  const K = PAL.K;
  const WHITE = '#eef1f4', SHADE = '#c7cfd8', GLASS = '#2b3d55', GLASS_HI = '#5f7896';
  const Y = COLORS.safetyYellow, BLUE = '#2456c8';

  // --- bed rack and cargo (behind the bed walls) ---
  rect(ctx, K, 8, 13, 56, 3);            // top rail
  rect(ctx, '#8a929c', 9, 14, 54, 1);
  for (const x of [8, 34, 61]) { rect(ctx, K, x, 13, 3, 22); rect(ctx, '#8a929c', x + 1, 14, 1, 20); }
  outlineBox(ctx, 36, 18, 24, 17, '#aab2bc');                    // diamond-plate box
  for (let yy = 20; yy < 34; yy += 3) for (let xx = 38 + (yy % 2); xx < 58; xx += 3) rect(ctx, '#d6dce2', xx, yy, 1, 1);
  outlineBox(ctx, 21, 24, 14, 11, COLORS.safetyRed);              // red toolbox
  rect(ctx, '#ff7a7a', 22, 25, 12, 1);
  rect(ctx, K, 25, 22, 6, 2); rect(ctx, '#5b6573', 26, 22, 4, 1);
  disc(ctx, K, 15, 29, 6.5); disc(ctx, '#e0b020', 15, 29, 5.5);    // hose reel
  disc(ctx, '#a07810', 15, 29, 3); disc(ctx, K, 15, 29, 1.5);
  rect(ctx, '#3a3a40', 54, 0, 1, 20);                              // whip
  for (let r = 0; r < 7; r++) rect(ctx, COLORS.safetyOrange, 55, 1 + r, 9 - Math.abs(3 - r) * 2, 1); // flag

  // --- body ---
  outlineBox(ctx, 2, 34, 66, 24, WHITE);                 // bed side
  rect(ctx, SHADE, 3, 50, 64, 7);
  rect(ctx, K, 2, 34, 66, 1);
  // cab with the roof and windshield slope
  outlineBox(ctx, 66, 16, 56, 42, WHITE);
  // raked windshield between the roof and the hood
  for (let r = 0; r < 14; r++) {
    const w = Math.floor(r * 0.6) + 1;
    rect(ctx, r < 6 ? GLASS_HI : GLASS, 121, 16 + r, w, 1);
    rect(ctx, K, 121 + w, 16 + r, 1, 1);
  }
  rect(ctx, K, 121, 16, 1, 15);
  rect(ctx, SHADE, 67, 50, 54, 7);
  // hood
  outlineBox(ctx, 122, 30, 44, 28, WHITE);
  rect(ctx, K, 122, 30, 44, 1);
  rect(ctx, SHADE, 123, 50, 42, 7);
  rect(ctx, '#ffffff', 124, 31, 30, 1);                  // hood highlight
  // windows
  outlineBox(ctx, 74, 19, 23, 13, GLASS);
  outlineBox(ctx, 99, 19, 20, 13, GLASS);
  rect(ctx, GLASS_HI, 76, 21, 6, 1); rect(ctx, GLASS_HI, 76, 22, 3, 1);
  rect(ctx, GLASS_HI, 101, 21, 5, 1);
  // door seams and handles
  rect(ctx, K, 97, 19, 2, 38);
  rect(ctx, K, 121, 32, 1, 25);
  rect(ctx, '#5b6573', 89, 40, 5, 2);
  rect(ctx, '#5b6573', 113, 40, 5, 2);
  // stripes and logo
  rect(ctx, Y, 3, 36, 162, 2);
  rect(ctx, '#c9a400', 3, 38, 162, 1);
  for (let x = 40; x < 98; x++) {
    const thick = x < 50 ? 1 : 2;
    rect(ctx, BLUE, x, 52 - Math.floor((x - 40) / 20), 1, thick);
  }
  drawPmLogo(ctx, 77, 40);
  // mirror, light bar
  outlineBox(ctx, 122, 27, 6, 7, '#3a3f48');
  outlineBox(ctx, 82, 11, 30, 6, '#ff9f1a');
  for (let x = 84; x < 110; x += 4) rect(ctx, '#ffe08a', x, 12, 2, 2);
  // lights, grille, bumpers
  rect(ctx, K, 1, 37, 5, 11); rect(ctx, COLORS.safetyRed, 2, 38, 3, 9); rect(ctx, '#ff9a9a', 2, 38, 1, 3);
  outlineBox(ctx, 157, 33, 9, 8, '#fff2b0'); rect(ctx, '#ffffff', 158, 34, 3, 2);
  outlineBox(ctx, 160, 41, 7, 10, '#2a2f38');
  for (let y = 43; y < 50; y += 2) rect(ctx, '#6d7682', 161, y, 5, 1);
  outlineBox(ctx, 148, 54, 20, 6, '#6d7682');
  outlineBox(ctx, 0, 54, 12, 6, '#6d7682');
  // rocker panel and step
  rect(ctx, K, 66, 57, 56, 3); rect(ctx, '#3a3f48', 70, 58, 48, 1);
  // wheel arches (dark flares) with mud splatter around them
  for (const wx of TRUCK_WHEELS) {
    disc(ctx, K, wx, TRUCK_H - 12, 14.5);
    disc(ctx, '#1c1d22', wx, TRUCK_H - 12, 13.5);
  }
  for (const [x, y] of [[18, 52], [22, 55], [52, 54], [56, 51], [110, 55], [114, 52], [144, 53], [140, 56], [150, 50]]) rect(ctx, '#8a6a48', x, y, 2, 1);
  // snow on the roof, hood and rack
  rect(ctx, COLORS.snow, 67, 15, 14, 1); rect(ctx, COLORS.snow, 113, 15, 7, 1);
  rect(ctx, COLORS.snow, 124, 29, 26, 1);
  rect(ctx, COLORS.snow, 9, 12, 24, 1);

  // --- driver door / driver ---
  if (mode === 'door') {
    rect(ctx, '#20242c', 99, 19, 22, 38);               // open doorway: dark cab
    rect(ctx, '#4a3a30', 101, 36, 12, 10);              // seat
    rect(ctx, '#5b4a3e', 101, 28, 4, 10);
    outlineBox(ctx, 121, 18, 9, 40, WHITE);             // door swung toward us at the hinge
    rect(ctx, GLASS, 122, 20, 7, 12);
    rect(ctx, Y, 122, 36, 7, 2);
  }
  if (mode === 'drive' || mode === 'drive2') {
    // the tech at the wheel: hard hat, glasses, beard
    disc(ctx, K, 108, 27, 6.5);
    disc(ctx, '#0868e8', 108, 27, 5.5);
    rect(ctx, '#58a8f8', 105, 23, 3, 1);
    rect(ctx, K, 101, 26, 15, 2);
    rect(ctx, '#f4a468', 104, 28, 9, 4);
    rect(ctx, '#2c2c36', 107, 28, 6, 1);
    rect(ctx, '#64341a', 104, 30, 9, 2);
  }
  for (const wx of TRUCK_WHEELS) drawTruckWheel(ctx, wx, mode === 'drive2');
}
export { TRUCK_DOOR_X };

function drawDoorClosed(ctx) {
  // 16 x 48 steel man-door, face-on.
  outlineBox(ctx, 0, 0, 16, 48, '#7189a3');
  rect(ctx, '#8aa1ba', 2, 2, 12, 21);
  rect(ctx, '#8aa1ba', 2, 25, 12, 21);
  rect(ctx, '#5d728a', 2, 23, 12, 2);
  rect(ctx, COLORS.safetyYellow, 11, 24, 3, 2); // handle
  rect(ctx, PAL.K, 11, 26, 3, 1);
  rect(ctx, '#ffffff', 4, 5, 7, 4); // sign
  rect(ctx, COLORS.safetyRed, 5, 6, 5, 2);
  rect(ctx, '#5d728a', 2, 44, 12, 2); // kick plate
}

function drawDoorOpen(ctx) {
  // Empty doorway: blowing snow outside, a frosty latch strike on the frame.
  rect(ctx, '#20262f', 0, 0, 16, 48);
  rect(ctx, '#b9d3ea', 1, 1, 14, 46); // the bright outdoors through the opening
  rect(ctx, '#e6eef8', 1, 34, 14, 13);
  for (const [x, y] of [[3, 7], [9, 15], [6, 24], [12, 5], [4, 30], [11, 28]]) rect(ctx, '#ffffff', x, y, 1, 1);
  // frame
  rect(ctx, PAL.K, 0, 0, 1, 48);
  rect(ctx, PAL.K, 15, 0, 1, 48);
  rect(ctx, PAL.K, 0, 0, 16, 1);
  // iced-up latch strike on the frame
  rect(ctx, '#c9f0ff', 12, 21, 4, 7);
  rect(ctx, '#ffffff', 13, 22, 2, 2);
  rect(ctx, '#7fc0e6', 12, 27, 4, 1);
}

function drawDoorPanel(ctx, w) {
  // The door slab swung out against the wind; drawn right-aligned in a 12 x 48 canvas.
  const x = 12 - w;
  rect(ctx, PAL.K, x, 0, w, 48);
  rect(ctx, '#7189a3', x + 1, 1, w - 2, 46);
  rect(ctx, '#5d728a', x + 1, 23, w - 2, 2);
  rect(ctx, COLORS.safetyYellow, x + 1, 24, 1, 2);
}

function drawTempSwitch(ctx) {
  // 14 x 16 wall-mounted low-temperature switch with an LCD window.
  outlineBox(ctx, 0, 2, 14, 14, '#d5dae0');
  rect(ctx, '#aeb5bd', 1, 14, 12, 1);
  rect(ctx, PAL.K, 1, 4, 12, 7);
  rect(ctx, '#2d3a2e', 2, 5, 10, 5); // LCD background (digits drawn live)
  rect(ctx, PAL.K, 6, 0, 2, 2); // conduit
  rect(ctx, '#6f7b88', 6, 0, 2, 1);
  rect(ctx, '#596472', 3, 12, 8, 1);
}

function drawPump(ctx) {
  // 34 x 18: orange pump volute on the left, grey motor on the right, steel skid below.
  // skid
  outlineBox(ctx, 0, 14, 34, 4, '#596472');
  // volute
  rect(ctx, PAL.K, 1, 2, 13, 13);
  rect(ctx, COLORS.safetyOrange, 2, 3, 11, 11);
  rect(ctx, '#ffb366', 3, 4, 4, 2);
  rect(ctx, '#c2661c', 2, 11, 11, 3);
  rect(ctx, PAL.K, 6, 7, 3, 3);
  // suction / discharge flanges
  outlineBox(ctx, 5, 0, 5, 3, '#9aa5b1');
  // coupling guard
  outlineBox(ctx, 13, 6, 6, 7, COLORS.safetyYellow);
  // motor
  outlineBox(ctx, 18, 3, 15, 11, '#6d7f93');
  for (let x = 20; x < 32; x += 2) rect(ctx, '#56677a', x, 4, 1, 9);
  rect(ctx, '#8aa1ba', 19, 4, 13, 1);
  outlineBox(ctx, 22, 1, 6, 3, '#56677a'); // junction box
}

function drawPanel(ctx) {
  // 14 x 22 local control station: red LOW TEMP light, green RUN light.
  outlineBox(ctx, 0, 0, 14, 22, '#c3c9d0');
  rect(ctx, '#e3e7eb', 1, 1, 12, 2);
  outlineBox(ctx, 2, 4, 10, 4, '#ffffff');
  rect(ctx, PAL.K, 3, 5, 8, 1);
  rect(ctx, PAL.K, 3, 6, 5, 1);
  // light sockets (lamps drawn live)
  rect(ctx, PAL.K, 3, 10, 4, 4);
  rect(ctx, PAL.K, 8, 10, 4, 4);
  // start/stop buttons
  rect(ctx, PAL.K, 3, 16, 4, 4);
  rect(ctx, '#3fa34d', 4, 17, 2, 2);
  rect(ctx, PAL.K, 8, 16, 4, 4);
  rect(ctx, COLORS.safetyRed, 9, 17, 2, 2);
}

function drawHeater(ctx, frame) {
  // 22 x 16 ceiling-hung unit heater, louvers glowing; frame flips the fan blur.
  rect(ctx, PAL.K, 10, 0, 2, 3); // hanger rod
  outlineBox(ctx, 0, 3, 22, 13, '#b5462e');
  rect(ctx, '#d2603f', 1, 4, 20, 2);
  for (let y = 7; y < 15; y += 2) rect(ctx, '#5a1f14', 2, y, 18, 1);
  rect(ctx, frame ? '#ffb347' : '#ff8c42', 3, 8, 16, 1);
  rect(ctx, frame ? '#ff8c42' : '#ffb347', 3, 12, 16, 1);
}

function drawDrift(ctx) {
  // 40 x 10 snow drift that blew in through the open door.
  ctx.fillStyle = COLORS.snow;
  const heights = [2, 3, 4, 5, 6, 7, 8, 8, 9, 9, 9, 8, 8, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1];
  heights.forEach((h, x) => {
    rect(ctx, COLORS.snow, x, 10 - h, 1, h);
    rect(ctx, COLORS.snowShade, x, 10 - Math.max(1, Math.floor(h / 3)), 1, Math.max(1, Math.floor(h / 3)));
  });
  rect(ctx, '#ffffff', 6, 3, 5, 1);
}

function drawSnowbank(ctx) {
  const heights = [2, 4, 5, 6, 7, 7, 8, 8, 8, 7, 7, 6, 6, 5, 4, 3, 2];
  heights.forEach((h, x) => {
    rect(ctx, COLORS.snow, x, 8 - h, 1, h);
    rect(ctx, COLORS.snowShade, x, 7, 1, 1);
  });
}

// Generic placeholder objects for the test yard.
function drawValve(ctx, stuck) {
  // 16 x 16 hand valve with a red wheel; "stuck" version is crusted with ice.
  rect(ctx, PAL.K, 0, 11, 16, 5);
  rect(ctx, '#9aa5b1', 0, 12, 16, 3);
  outlineBox(ctx, 5, 8, 6, 7, '#6d7f93');
  rect(ctx, PAL.K, 7, 3, 2, 6);
  rect(ctx, PAL.K, 2, 1, 12, 4);
  rect(ctx, COLORS.safetyRed, 3, 2, 10, 2);
  if (stuck) {
    rect(ctx, '#c9f0ff', 2, 0, 4, 2);
    rect(ctx, '#c9f0ff', 9, 4, 5, 2);
    rect(ctx, '#ffffff', 3, 0, 1, 1);
  }
}

function drawGauge(ctx) {
  // 14 x 18 local pressure gauge on a stem (needle drawn live).
  rect(ctx, PAL.K, 6, 12, 2, 6);
  rect(ctx, '#9aa5b1', 6, 12, 1, 6);
  ctx.fillStyle = PAL.K;
  const circle = [
    '....KKKKKK....',
    '..KKWWWWWWKK..',
    '.KWWWWWWWWWWK.',
    '.KWWWWWWWWWWK.',
    'KWWWWWWWWWWWWK',
    'KWWWWWWWWWWWWK',
    'KWWWWWWWWWWWWK',
    'KWWWWWWWWWWWWK',
    '.KWWWWWWWWWWK.',
    '.KWWWWWWWWWWK.',
    '..KKWWWWWWKK..',
    '....KKKKKK....',
  ];
  paintMap(ctx, circle, 0, 0);
  rect(ctx, COLORS.safetyRed, 10, 3, 1, 1); // red line on the dial
}

function drawTransmitter(ctx) {
  // 12 x 16 pressure transmitter: a dome housing on a stem — delicate!
  rect(ctx, PAL.K, 5, 11, 2, 5);
  outlineBox(ctx, 1, 2, 10, 10, '#3c8fd6');
  rect(ctx, '#7fb8e0', 2, 3, 4, 2);
  outlineBox(ctx, 3, 0, 6, 3, '#9aa5b1');
  rect(ctx, PAL.K, 3, 6, 6, 3);
  rect(ctx, '#7dff9a', 4, 7, 4, 1);
}

function drawBrokenBits(ctx) {
  // 12 x 6 debris left behind when something gets smacked into pieces.
  rect(ctx, '#9aa5b1', 0, 4, 3, 2);
  rect(ctx, PAL.K, 4, 3, 2, 3);
  rect(ctx, '#d5dae0', 7, 4, 4, 2);
  rect(ctx, COLORS.safetyRed, 9, 2, 1, 1);
}


// ---------------------------------------------------------------------------
// Tutorial (Work Order #1000) art
// ---------------------------------------------------------------------------
function drawDoorLocked(ctx) {
  drawDoorClosed(ctx);
  rect(ctx, PAL.K, 4, 3, 8, 5);
  rect(ctx, '#7a1c1c', 5, 4, 6, 3);
  rect(ctx, COLORS.safetyRed, 6, 4, 4, 2); // red "locked" lamp
}

function drawExFan(ctx, frame) {
  // 22 x 22 wall exhaust fan, face-on. frame 0: + blades, 1: x blades.
  outlineBox(ctx, 0, 0, 22, 22, '#6d7f93');
  const cx = 11, cy = 11;
  for (let y = 0; y < 22; y++) for (let x = 0; x < 22; x++) {
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    if (d < 9.5) rect(ctx, d > 8.5 ? PAL.K : '#2a313b', x, y, 1, 1);
  }
  ctx.fillStyle = '#c7d0d9';
  for (let i = -7; i <= 7; i++) {
    if (Math.abs(i) < 2) continue;
    if (frame === 0) { ctx.fillRect(cx + i, cy - 1, 1, 2); ctx.fillRect(cx - 1, cy + i, 2, 1); }
    else { ctx.fillRect(cx + i - 1, cy + i - 1, 2, 2); ctx.fillRect(cx + i - 1, cy - i - 1, 2, 2); }
  }
  rect(ctx, COLORS.safetyYellow, cx - 2, cy - 2, 4, 4);
}

function drawTreater(ctx) {
  // 176 x 56 horizontal treater: capsule vessel on two saddles, firebox at the left end.
  const W = 176, cy = 24, R = 20, x1 = 26, x2 = 150;
  const inside = (x, y) => {
    if (y < cy - R || y > cy + R) return false;
    if (x >= x1 && x <= x2) return true;
    const c = x < x1 ? x1 : x2;
    return Math.hypot(x - c, y - cy) <= R;
  };
  // saddles first
  for (const sx of [42, 122]) { outlineBox(ctx, sx, 36, 14, 20, '#4a5562'); rect(ctx, '#3a4350', sx + 1, 50, 12, 5); }
  for (let y = 0; y < 56; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    let c = '#b9c4cf';
    if (y < cy - 13) c = '#dbe2e8';
    if (y > cy + 10) c = '#93a0ad';
    rect(ctx, edge ? PAL.K : c, x, y, 1, 1);
  }
  // weld seams and a name plate
  for (const wx of [x1, 88, x2]) for (let y = cy - R + 2; y <= cy + R - 2; y++) rect(ctx, '#8794a1', wx, y, 1, 1);
  outlineBox(ctx, 70, 14, 30, 10, '#e9edf2');
  rect(ctx, PAL.K, 73, 17, 10, 1); rect(ctx, PAL.K, 73, 20, 20, 1);
  // nozzles on top
  outlineBox(ctx, 108, 0, 8, 6, '#9aa5b1');
  outlineBox(ctx, 56, 1, 6, 5, '#9aa5b1');
  // firebox at the left end, window glow is drawn live
  outlineBox(ctx, 0, 16, 16, 20, '#4a5562');
  rect(ctx, PAL.K, 3, 21, 9, 9);
  // stack
  outlineBox(ctx, 4, 0, 6, 17, '#5d6b7a');
}

function drawPsh(ctx) {
  // 12 x 16 high-pressure switch: red cap, grey body, stem.
  outlineBox(ctx, 1, 2, 10, 9, '#d5dae0');
  outlineBox(ctx, 2, 0, 8, 3, COLORS.safetyRed);
  rect(ctx, PAL.K, 3, 5, 6, 3);
  rect(ctx, '#ffffff', 4, 6, 4, 1);
  rect(ctx, PAL.K, 5, 11, 2, 5);
  rect(ctx, '#9aa5b1', 5, 11, 1, 5);
}

function drawSdv(ctx, open) {
  // 20 x 26 actuated shutdown valve on a pipe, with an open/closed indicator on top.
  rect(ctx, PAL.K, 0, 19, 20, 7);
  rect(ctx, '#9aa5b1', 0, 20, 20, 5);
  rect(ctx, '#c7d0d9', 0, 20, 20, 1);
  outlineBox(ctx, 5, 15, 10, 11, '#6d7f93');
  rect(ctx, PAL.K, 9, 10, 2, 6);
  outlineBox(ctx, 2, 4, 16, 7, COLORS.safetyYellow);
  rect(ctx, '#b8951f', 3, 9, 14, 1);
  // indicator: green bar along the pipe = OPEN, red bar across = CLOSED
  outlineBox(ctx, 5, 0, 10, 5, '#2a313b');
  if (open) rect(ctx, '#6dff7a', 6, 2, 8, 1);
  else { rect(ctx, '#ff3b3b', 9, 1, 2, 3); rect(ctx, '#ff3b3b', 7, 2, 6, 1); }
}

function drawBeacon(ctx, on) {
  // 8 x 8 amber beacon on a wall bracket.
  rect(ctx, PAL.K, 1, 6, 6, 2);
  rect(ctx, PAL.K, 1, 1, 6, 6);
  rect(ctx, on ? '#ffd27a' : '#8a5a1c', 2, 2, 4, 4);
  if (on) rect(ctx, '#fff4d6', 3, 2, 1, 2);
}

function drawCooler(ctx) {
  // 224 x 96 aerial cooler sitting on its deck: finned tube bundle, plenum, two fans, motors.
  const W = 224;
  // tube bundle
  outlineBox(ctx, 0, 0, W, 30, '#8d98a3');
  for (let y = 3; y < 28; y += 3) rect(ctx, '#b9c4cf', 10, y, W - 20, 1);
  for (let x = 12; x < W - 12; x += 2) rect(ctx, '#7b8692', x, 2, 1, 26);
  outlineBox(ctx, 0, 0, 12, 30, '#6d7f93');      // headers
  outlineBox(ctx, W - 12, 0, 12, 30, '#6d7f93');
  for (let y = 4; y < 28; y += 5) { rect(ctx, PAL.K, 4, y, 3, 2); rect(ctx, PAL.K, W - 8, y, 3, 2); }
  // plenum
  for (let y = 30; y < 44; y++) {
    const inset = Math.floor((y - 30) * 0.8);
    rect(ctx, y === 43 ? PAL.K : '#5d6b7a', 10 + inset, y, W - 20 - inset * 2, 1);
    rect(ctx, PAL.K, 10 + inset, y, 1, 1);
    rect(ctx, PAL.K, W - 11 - inset, y, 1, 1);
  }
  // fan rings (blades drawn live) and drive shafts to the motors
  for (const fx of [56, 168]) {
    outlineBox(ctx, fx - 40, 44, 80, 8, '#4a5562');
    rect(ctx, '#2a313b', fx - 38, 46, 76, 4);
    rect(ctx, PAL.K, fx - 1, 52, 3, 28);
    rect(ctx, '#9aa5b1', fx, 52, 1, 28);
    outlineBox(ctx, fx - 10, 78, 20, 18, '#3c8fd6'); // motor
    for (let x = fx - 8; x < fx + 8; x += 2) rect(ctx, '#2f6fb0', x, 80, 1, 14);
  }
}

function drawVibSwitch(ctx) {
  // 12 x 14 vibration switch: dark box, red reset button, little window.
  outlineBox(ctx, 0, 3, 12, 11, '#3c4654');
  rect(ctx, '#56606e', 1, 4, 10, 1);
  outlineBox(ctx, 4, 0, 4, 4, COLORS.safetyRed);
  outlineBox(ctx, 2, 6, 8, 5, '#c9f0ff');
  rect(ctx, PAL.K, 5, 7, 1, 3); // dial pointer
}

export function generateTutorialArt(scene) {
  canvasTexture(scene, 'door_locked', 16, 48, drawDoorLocked);
  canvasTexture(scene, 'exfan', 22, 22, (c) => drawExFan(c, 0));
  canvasTexture(scene, 'exfan_b', 22, 22, (c) => drawExFan(c, 1));
  canvasTexture(scene, 'treater', 176, 56, drawTreater);
  canvasTexture(scene, 'psh', 12, 16, drawPsh);
  canvasTexture(scene, 'sdv_open', 20, 26, (c) => drawSdv(c, true));
  canvasTexture(scene, 'sdv_closed', 20, 26, (c) => drawSdv(c, false));
  canvasTexture(scene, 'beacon', 8, 8, (c) => drawBeacon(c, false));
  canvasTexture(scene, 'beacon_on', 8, 8, (c) => drawBeacon(c, true));
  canvasTexture(scene, 'cooler', 224, 96, drawCooler);
  canvasTexture(scene, 'vibswitch', 12, 14, drawVibSwitch);
  for (const key of ['door_locked', 'exfan', 'treater', 'psh', 'sdv_open', 'sdv_closed', 'vibswitch']) makeOutline(scene, key);
}

// ---------------------------------------------------------------------------
// Backgrounds
// ---------------------------------------------------------------------------
function drawSky(ctx, w, h) {
  const bands = ['#9fbfdd', '#a9c7e3', '#b4cfe8', '#bfd7ec', '#cadff0', '#d5e6f4'];
  const bh = Math.ceil(h / bands.length);
  bands.forEach((c, i) => rect(ctx, c, 0, i * bh, w, bh));
}

function drawHills(ctx, w, h) {
  const r = rng(42);
  for (let x = 0; x < w; x++) {
    const y = Math.floor(h - 58 - Math.sin(x / 37) * 7 - Math.sin(x / 13 + 1) * 2);
    rect(ctx, '#e3edf7', x, y, 1, h - y);
    rect(ctx, '#ffffff', x, y, 1, 1);
  }
  // distant fence posts and power poles
  for (let x = 20; x < w; x += 80 + Math.floor(r() * 40)) {
    rect(ctx, "#8e9fb2", x, h - 90, 1, 30);
    rect(ctx, "#8e9fb2", x - 4, h - 87, 9, 1);
  }
}

function drawPlant(ctx, w, h) {
  // Far-off plant silhouettes: tanks, a flare stack, a pipe rack.
  const c = '#93a9bf';
  const c2 = '#a5b9cc';
  const base = h - 50;
  // tank farm
  rect(ctx, c, 30, base - 26, 34, 26);
  rect(ctx, c2, 30, base - 26, 34, 3);
  rect(ctx, c, 70, base - 18, 24, 18);
  rect(ctx, c2, 70, base - 18, 24, 3);
  // flare stack with a little flame
  rect(ctx, c, 140, base - 70, 3, 70);
  rect(ctx, '#ffb347', 139, base - 75, 5, 4);
  rect(ctx, '#ffe08a', 140, base - 76, 3, 2);
  // pipe rack
  rect(ctx, c, 170, base - 22, 90, 2);
  rect(ctx, c, 170, base - 14, 90, 2);
  for (let x = 172; x < 260; x += 14) rect(ctx, c, x, base - 22, 2, 22);
  // process building + stack
  rect(ctx, c, 285, base - 30, 40, 30);
  rect(ctx, c2, 285, base - 30, 40, 2);
  rect(ctx, c, 312, base - 52, 5, 22);
  // separator vessel
  rect(ctx, c, 360, base - 16, 40, 12);
  rect(ctx, c, 366, base - 4, 3, 4);
  rect(ctx, c, 392, base - 4, 3, 4);
  // ground strip
  rect(ctx, '#dbe6f1', 0, base, w, h - base);
}

function drawBgInterior(ctx) {
  // 16 x 16 interior wall of the pump building: insulated steel liner panels.
  rect(ctx, '#3a4553', 0, 0, 16, 16);
  rect(ctx, '#434f5f', 1, 0, 6, 16);
  rect(ctx, '#434f5f', 9, 0, 6, 16);
  rect(ctx, '#2e3743', 8, 0, 1, 16);
  rect(ctx, '#2e3743', 0, 15, 16, 1);
}

// ---------------------------------------------------------------------------
// Boot-time generation
// ---------------------------------------------------------------------------
export function generateArt(scene) {
  // Player spritesheet.
  const names = Object.keys(PLAYER_FRAMES);
  const tex = canvasTexture(scene, 'tech', PLAYER_FRAME_W * names.length, PLAYER_FRAME_H, (ctx) => {
    names.forEach((n, i) => paintMap(ctx, PLAYER_FRAMES[n], i * PLAYER_FRAME_W, 0, PLAYER_PAL));
  });
  names.forEach((n, i) => tex.add(n, 0, i * PLAYER_FRAME_W, 0, PLAYER_FRAME_W, PLAYER_FRAME_H));

  canvasTexture(scene, 'wrench', WRENCH_MAP[0].length, WRENCH_MAP.length, (ctx) => paintMap(ctx, WRENCH_MAP));

  // Tileset.
  canvasTexture(scene, 'tiles', TILE * TILE_COUNT, TILE, (ctx) => {
    for (let i = 0; i < TILE_COUNT; i++) drawTile(ctx, i, i * TILE);
  });

  canvasTexture(scene, 'bg_interior', 16, 16, drawBgInterior);
  canvasTexture(scene, 'sky', 64, GAME_HEIGHT, drawSky);
  canvasTexture(scene, 'hills', GAME_WIDTH * 1.5, GAME_HEIGHT, drawHills);
  canvasTexture(scene, 'plant', 420, GAME_HEIGHT, drawPlant);

  // Props and interactables.
  canvasTexture(scene, 'truck', TRUCK_W, TRUCK_H, (c) => drawTruck(c, 'park'));
  canvasTexture(scene, 'truck_door', TRUCK_W, TRUCK_H, (c) => drawTruck(c, 'door'));
  canvasTexture(scene, 'truck_drive', TRUCK_W, TRUCK_H, (c) => drawTruck(c, 'drive'));
  canvasTexture(scene, 'truck_drive2', TRUCK_W, TRUCK_H, (c) => drawTruck(c, 'drive2'));
  canvasTexture(scene, 'door_closed', 16, 48, drawDoorClosed);
  canvasTexture(scene, 'door_open', 16, 48, drawDoorOpen);
  canvasTexture(scene, 'door_panel_a', 12, 48, (c) => drawDoorPanel(c, 6));
  canvasTexture(scene, 'door_panel_b', 12, 48, (c) => drawDoorPanel(c, 11));
  canvasTexture(scene, 'tempswitch', 14, 16, drawTempSwitch);
  canvasTexture(scene, 'pump', 34, 18, drawPump);
  canvasTexture(scene, 'panel', 14, 22, drawPanel);
  canvasTexture(scene, 'heater', 22, 16, (c) => drawHeater(c, 0));
  canvasTexture(scene, 'heater_b', 22, 16, (c) => drawHeater(c, 1));
  canvasTexture(scene, 'drift', 40, 10, drawDrift);
  canvasTexture(scene, 'snowbank', 17, 8, drawSnowbank);
  canvasTexture(scene, 'valve', 16, 16, (c) => drawValve(c, false));
  canvasTexture(scene, 'valve_stuck', 16, 16, (c) => drawValve(c, true));
  canvasTexture(scene, 'gauge', 14, 18, drawGauge);
  canvasTexture(scene, 'transmitter', 12, 16, drawTransmitter);
  canvasTexture(scene, 'broken', 12, 6, drawBrokenBits);

  // Particles.
  canvasTexture(scene, 'flake', 2, 2, (c) => rect(c, '#ffffff', 0, 0, 2, 2));
  canvasTexture(scene, 'flake_s', 1, 1, (c) => rect(c, '#ffffff', 0, 0, 1, 1));
  canvasTexture(scene, 'streak', 10, 1, (c) => rect(c, '#ffffff', 0, 0, 10, 1));
  canvasTexture(scene, 'puff', 4, 4, (c) => { rect(c, '#ffffff', 1, 0, 2, 4); rect(c, '#ffffff', 0, 1, 4, 2); });
  canvasTexture(scene, 'chip', 2, 2, (c) => rect(c, '#c9f0ff', 0, 0, 2, 2));
  canvasTexture(scene, 'spark', 1, 1, (c) => rect(c, '#ffe14d', 0, 0, 1, 1));

  for (const key of ['door_open', 'door_closed', 'tempswitch', 'pump', 'panel', 'heater', 'drift',
    'valve', 'valve_stuck', 'gauge', 'transmitter', 'truck']) {
    makeOutline(scene, key);
  }
  generateTutorialArt(scene);
}

// Draws a gauge needle with crisp pixels. frac 0..1 sweeps from bottom-left, over the top, to bottom-right.
export function drawNeedle(g, cx, cy, frac, len, color) {
  const a = Phaser.Math.DegToRad(225 - frac * 270);
  const x1 = Math.round(cx + Math.cos(a) * len);
  const y1 = Math.round(cy - Math.sin(a) * len);
  g.fillStyle(color, 1);
  let x0 = cx, y0 = cy;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let i = 0; i < 32; i++) {
    g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// The instrument tech: bearded, dark safety glasses, blue hard hat, blue
// coveralls with hi-vis yellow and silver stripes, grey gloves, brown boots,
// chest radio, hammer in the pouch, crescent wrench in hand.
//
// The upper body is traced from the user's reference image. Every frame is
// built from parts by the rig below: legs, the back-arm swing, the wrench
// arm poses and the back view on ladders are drawn here, not traced.
// One character per pixel; '.' is transparent; colours are in TECH_PAL.
// Frames are TECH_FRAME_W x TECH_FRAME_H, facing right, feet on the bottom
// row, body centred on column TECH_FRAME_W / 2.

export const TECH_FRAME_W = 32;
export const TECH_FRAME_H = 45;

export const TECH_PAL = {
  K: '#10101a', // outline
  H: '#0868e8', // hat / coverall bright
  h: '#58a8f8', // hat shine
  B: '#0450c8', // coverall
  d: '#022a84', // coverall shade
  Y: '#f8d808', // hi-vis yellow
  y: '#c8a008', // hi-vis shade
  v: '#8a8a96', // reflective silver
  S: '#f4a468', // skin
  r: '#64341a', // beard / boot shade
  R: '#965428', // boots
  g: '#2c2c36', // safety glasses
  G: '#5a5a6a', // glasses glint / glove
  W: '#e8e8ee', // wrench
  O: '#f08c10', // hammer handle
};

// Upper body (rows 0-32), traced, with the face cleaned up by hand.
// The legs start at row 33 and are drawn by leg() below.
const UPPER = [
  '.........KKKKKK.........',
  '.......KKKHHhhhK........',
  '......KhhhhdHHhhK.......',
  '.....KHHHHHHdHhhhK......',
  '....KHBBHHHhHdHHHK......',
  '....KBBdHHHhHdHHHBK.....',
  '...KBBdBBBHHHdHHHBK.....',
  '...KBBdBBdddHdHHHBKK....',
  '...KBddBdHhhhHHHHhhhK...',
  '..KKHhhhHHKKKKKKKKKKK...',
  '..KHHHKKKrrSSSSSSSSK....',
  '....KrrSKgggggKggggK....',
  '....KrSSKgGgggKgGggK....',
  '....KrSSSKKKKKSKKKKK....',
  '.....KrSSSSSSSSSSSSK....',
  '.....KrrSSrrrSSrrrSK....',
  '......KrrrrrrrrrrrrK....',
  '.......KKrrrrrrrrKK.....',
  '.....KKYYdKSKKKKK.......',
  '....KBBdYYdKSSKdK.......',
  '...KBBBBdYYdKKdBYK......',
  '..KBBBBddYYdddBKYK......',
  '..KBBBBdKddddBKKKK......',
  '.KYYYBdKKdYYdBKvWK......',
  '.KYYYYYKddYYdBKGGK......',
  'KBBBBdKKddYYdBKKKK......',
  'KYYYYYKvvvvvdvvvRK......',
  'KBBBBK.KyYYYdYYYKK......',
  '.KKGGK.KRKKdddddKv......',
  '.KvvvvKKOKYKddddKG......',
  '.KvvvGKOOOgKBBBKKG......',
  '.KGvGGKRrOKdBBBKKv......',
  '..KGGgKKROKBdKBKKK......',
];
const OX = 4; // UPPER column 0 sits at this frame column
const LEG_TOP = 33;

// One leg, hip at the top: pants, the hi-vis/silver shin band, then the boot.
const PANTS = ['KdBBBdK', 'KdBBBdK', 'KdBBBdK', 'KYYYYYK', 'KvvvvvK', 'KYYYYYK', 'KdBBBdK', 'KdBBBdK'];
const BOOT = ['KrRRRRK..', 'KrrRRRRRK', 'KrrrrrrrK', 'KKKKKKKKK'];
const BACK_SHADE = { B: 'd', Y: 'y', R: 'r', v: 'G' };

// Back arm (behind the body): UPPER rows 22-32, columns 0-6.
const BACK_ARM = { x0: 0, x1: 6, y0: 22, y1: 32 };
// Front hand + wrench (in front of the body), drawn over the body unless the
// wrench is being swung. [frame column, frame row, pixels]
const HAND = [
  [25, 19, 'KK.KK'],
  [24, 20, 'KWWKWWK'],
  [24, 21, 'KWvKWvK'],
  [24, 22, 'KWWWWWK'],
  [25, 23, 'KWWWK'],
  [24, 24, 'KWWK'],
  [23, 25, 'KWWK'],
  [21, 26, 'KKWWK'],
  [20, 27, 'KGGGWK'],
  [20, 28, 'KGGGGK'],
  [20, 29, 'KGGGGK'],
  [20, 30, 'KGgGK'],
  [21, 31, 'KKK'],
];

// Wrench arm poses for the swing; the wrench itself is a separate sprite
// pivoting at the glove. Coordinates are frame columns/rows.
const ARM_UP = [ // arm raised in front of the face, ready to come down
  [25, 9, 'KKKK'],
  [24, 10, 'KGGGGK'],
  [24, 11, 'KGGGGK'],
  [24, 12, 'KKGGKK'],
  [24, 13, 'KYYYK'],
  [23, 14, 'KBBBK'],
  [23, 15, 'KBBBK'],
  [22, 16, 'KBBBK'],
  [21, 17, 'KBBBK'],
  [20, 18, 'KBBBK'],
  [20, 19, 'KBBK'],
];
const ARM_FWD = [ // arm thrust forward at chest height
  [18, 22, 'KKKKKKKKK'],
  [18, 23, 'KBBBBYYKGGK'],
  [18, 24, 'KBBBBYYKGGGK'],
  [18, 25, 'KKKKKKKKGGK'],
  [26, 26, 'KKK'],
];
// Where the glove is in each pose, relative to the feet at the frame centre.
export const WRENCH_PIVOT = {
  up: { x: 27 - TECH_FRAME_W / 2, y: 11 - TECH_FRAME_H },
  fwd: { x: 27 - TECH_FRAME_W / 2, y: 24 - TECH_FRAME_H },
};

// ---------------------------------------------------------------------------
// Rig
// ---------------------------------------------------------------------------
function blank() {
  return Array.from({ length: TECH_FRAME_H }, () => Array(TECH_FRAME_W).fill('.'));
}

function put(g, x, y, c) {
  if (c === '.' || y < 0 || y >= TECH_FRAME_H || x < 0 || x >= TECH_FRAME_W) return;
  g[y][x] = c;
}

function inRegion(r, x, y) {
  return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
}

// Draw one leg from the hip down. footDx slants it (shear), lift shortens
// it so the boot comes up (a bent knee).
function leg(g, hipX, footDx, lift, back) {
  const pants = PANTS.slice(0, PANTS.length - lift);
  const rows = [...pants, ...BOOT];
  const n = rows.length;
  rows.forEach((row, i) => {
    const off = Math.round(footDx * (n === 1 ? 0 : i / (n - 1)));
    const yy = LEG_TOP + i; // the hip stays put; a shorter leg lifts the boot
    for (let x = 0; x < row.length; x++) {
      let c = row[x];
      if (back && BACK_SHADE[c]) c = BACK_SHADE[c];
      put(g, hipX + off + x, yy, c);
    }
  });
}

// Upper body with the back arm swung by armDx, optionally without the
// front hand/wrench. bob moves the whole upper body down, lean moves it forward.
function upper(g, { bob = 0, lean = 0, armDx = 0, noFrontArm = false }) {
  // Back arm first, so the body covers it.
  for (let y = 0; y < UPPER.length; y++) {
    for (let x = 0; x < UPPER[y].length; x++) {
      if (inRegion(BACK_ARM, x, y)) put(g, OX + x + lean + armDx, y + bob, UPPER[y][x]);
    }
  }
  for (let y = 0; y < UPPER.length; y++) {
    for (let x = 0; x < UPPER[y].length; x++) {
      if (inRegion(BACK_ARM, x, y)) continue;
      put(g, OX + x + lean, y + bob, UPPER[y][x]);
    }
  }
  if (!noFrontArm) overlay(g, HAND, bob, lean);
}

function overlay(g, parts, dy = 0, dx = 0) {
  for (const [x, y, s] of parts) for (let i = 0; i < s.length; i++) put(g, x + i + dx, y + dy, s[i]);
}

// Fill 1px see-through gaps the arm swing leaves next to the body.
function sealGaps(g) {
  for (let y = 18; y < LEG_TOP + 2; y++) {
    for (let x = 1; x < TECH_FRAME_W - 1; x++) {
      if (g[y][x] === '.' && g[y][x - 1] !== '.' && g[y][x + 1] !== '.') g[y][x] = 'K';
    }
  }
}

const HIP_BACK = OX + 1;
const HIP_FRONT = OX + 7;

function pose({ back = [0, 0], front = [0, 0], bob = 0, lean = 0, armDx = 0, arm = null }) {
  const g = blank();
  leg(g, HIP_BACK, back[0], back[1], true);
  leg(g, HIP_FRONT, front[0], front[1], false);
  upper(g, { bob, lean, armDx, noFrontArm: !!arm });
  if (arm === 'up') overlay(g, ARM_UP, bob, lean);
  if (arm === 'fwd') overlay(g, ARM_FWD, bob, lean);
  sealGaps(g);
  return g.map(r => r.join(''));
}

// A stride cycle: legs swing opposite each other; the lifted leg bends.
function cycle(n, { stride, lift, lean = 0, arm = 1 }) {
  const frames = [];
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2;
    const s = Math.cos(t);
    const l = Math.sin(t);
    frames.push(pose({
      back: [Math.round(-stride * s), Math.max(0, Math.round(lift * l))],
      front: [Math.round(stride * s), Math.max(0, Math.round(-lift * l))],
      bob: Math.abs(l) > 0.5 ? 0 : 1,
      lean,
      armDx: Math.round(arm * s),
    }));
  }
  return frames;
}

// ---------------------------------------------------------------------------
// Back view for ladders: arms reaching up, one hand higher than the other.
// ---------------------------------------------------------------------------
const CLIMB = [
  '..........KKKKKK..........',
  '........KKHHHHHHKK........',
  '.......KHHhhHHHHHHK.......',
  '..KKK.KHhhHHHHHHHHHK......',
  '.KGGGKHHhHHHHHHHHHHdK.....',
  '.KGGGKHHHHHHHHHHHHHdK.....',
  '.KKGKHHHHHHHHHHHHHHHdK....',
  '..KYKBHHHHHHHHHHHHHHdK....',
  '..KBKBBBBBBBBBBBBBBBdK....',
  '..KBKKKKKKKKKKKKKKKKKKK...',
  '..KBK..KrrrrrrrrrrrrK.....',
  '..KBK..KrrRrrrrrrRrrK.....',
  '..KBK.KSKrrrrrrrrrrKSK.KKK',
  '..KBK.KSKrrrrrrrrrrKSKKGGG',
  '..KBK..KKrrrrrrrrrrKKKGGGK',
  '..KBK....KrrrrrrrrK...KGK.',
  '..KBK....KSSSSSSSSK...KYK.',
  '..KBBKKKKKKKKKKKKKKKKKKBK.',
  '..KBBBBBBBBBBBBBBBBBBBBBK.',
  '...KBYYBBBBBBBBBBBBBYYBK..',
  '...KBBYYBBBBBBBBBBBYYBBK..',
  '...KBBBYYBBBBBBBBBYYBBBK..',
  '...KBBBBYYBBBBBBBYYBBBBK..',
  '...KBBBBBYYBBBBBYYBBBBBK..',
  '...KBBBBBBYYBBBYYBBBBBBK..',
  '...KBBBBBBBYYYYYBBBBBBBK..',
  '...KYYYYYYYYYYYYYYYYYYYK..',
  '...KvvvvvvvvvvvvvvvvvvvK..',
  '...KYYYYYYYYYYYYYYYYYYYK..',
  '...KdBBBBBBBBBBBBBBBBBdK..',
  '...KdBBBBBBBBKBBBBBBBBdK..',
  '....KdBBBBBBKKdBBBBBBdK...',
  '....KdBBBBBdK.KdBBBBBdK...',
  '....KdBBBBBdK.KdBBBBBdK...',
  '....KYYYYYYYK.KdBBBBBdK...',
  '....KvvvvvvvK.KYYYYYYYK...',
  '....KYYYYYYYK.KvvvvvvvK...',
  '....KdBBBBBdK.KYYYYYYYK...',
  '....KdBBBBBdK.KrrRRRrrK...',
  '....KdBBBBBdK.KrrrrrrrK...',
  '....KrrRRRrrK..KKKKKKK....',
  '....KrrrrrrrK.............',
  '....KrrrrrrrK.............',
  '.....KKKKKKK..............',
  '..........................',
];

function centre(map, shift = 0) {
  const pad = TECH_FRAME_W - map[0].length;
  const left = Math.floor(pad / 2) + shift;
  return map.map(r => '.'.repeat(left) + r + '.'.repeat(pad - left));
}

function mirror(map) {
  return map.map(r => r.split('').reverse().join(''));
}

// ---------------------------------------------------------------------------
// Frames (order sets frame indexes)
// ---------------------------------------------------------------------------
const walk = cycle(6, { stride: 3, lift: 2, arm: 1 });
const run = cycle(6, { stride: 5, lift: 4, lean: 1, arm: 2 });

export const TECH_FRAMES = {
  idle0: pose({}),
  idle1: pose({ bob: 1 }),
  ...Object.fromEntries(walk.map((f, i) => ['walk' + i, f])),
  ...Object.fromEntries(run.map((f, i) => ['run' + i, f])),
  jump: pose({ back: [-3, 3], front: [3, 5], armDx: -1 }),
  fall: pose({ back: [-2, 0], front: [4, 3], armDx: -2 }),
  windup: pose({ arm: 'up' }),
  hit: pose({ arm: 'fwd', lean: 1, back: [-2, 0], front: [2, 0] }),
  climb0: centre(CLIMB),
  climb1: centre(mirror(CLIMB), -1),
};

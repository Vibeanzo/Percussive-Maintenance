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

// Hips line up with the legs in the reference image (UPPER columns 5 and 11).
const HIP_BACK = OX + 5;
const HIP_FRONT = OX + 11;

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
// Back view for ladders, same proportions as the front: the big hard hat,
// broad shoulders, thick striped sleeves and gloves, hi-vis X on the back.
// One hand reaches high while the opposite knee comes up; climb1 mirrors it.
// ---------------------------------------------------------------------------
const CX = TECH_FRAME_W / 2; // body centre line (between columns CX-1 and CX)

function span(g, y, x0, x1, fill) {
  // An outlined horizontal run: K at both ends, fill between.
  put(g, x0, y, 'K');
  put(g, x1, y, 'K');
  for (let x = x0 + 1; x < x1; x++) put(g, x, y, typeof fill === 'function' ? fill(x) : fill);
}

// A sleeve from the shoulder straight up to a glove at gloveTop.
function sleeve(g, x0, gloveTop, shoulderY) {
  const w = 5; // outline + 3 + outline
  for (let x = x0; x < x0 + w; x++) put(g, x, gloveTop - 1, 'K');
  for (let y = gloveTop; y < gloveTop + 4; y++) span(g, y, x0, x0 + w - 1, (x) => (x === x0 + 1 ? 'v' : 'G'));
  put(g, x0 + 2, gloveTop + 4, 'K'); // knuckle line
  const cuff = gloveTop + 5;
  for (let y = cuff; y <= shoulderY; y++) {
    const band = y - cuff;
    const c = band < 2 ? 'B' : band < 4 ? 'Y' : band === 4 ? 'v' : band === 5 ? 'Y' : 'B';
    span(g, y, x0, x0 + w - 1, (x) => (c === 'B' && x === x0 + 1 ? 'd' : c));
  }
}

function backLeg(g, x0, lift) {
  const pants = ['KdBBBdK', 'KdBBBdK', 'KYYYYYK', 'KvvvvvK', 'KYYYYYK', 'KdBBBdK', 'KdBBBdK', 'KdBBBdK'].slice(0, 8 - lift);
  const boot = ['KrRRRrK', 'KrRRRrK', 'KrrrrrK', '.KKKKK.'];
  [...pants, ...boot].forEach((row, i) => [...row].forEach((c, k) => put(g, x0 + k, LEG_TOP + i, c)));
}

function climbFrame() {
  const g = blank();
  // Kept about as wide as the front view so he fits the ladder: arms tucked
  // in beside the body, the hat brim the widest part.
  // Legs: the left one straight, the right knee up on a rung.
  backLeg(g, CX - 7, 0);
  backLeg(g, CX, 4);
  // Arms behind the torso edges: left reaches high, right grabs at head height.
  sleeve(g, CX - 11, 2, 22);
  sleeve(g, CX + 6, 10, 22);
  // Torso: shoulders, hi-vis X, belt band.
  for (let y = 18; y <= LEG_TOP; y++) {
    const half = y === 18 ? 6 : 7;
    const x0 = CX - half, x1 = CX + half - 1;
    const yy = y - 19;
    span(g, y, x0, x1, (x) => {
      const dl = x - (x0 + 1), dr = (x1 - 1) - x;
      if (y >= 27 && y <= 29) return y === 28 ? 'v' : 'Y';
      if (yy >= 0 && yy <= 5 && (dl === yy || dr === yy)) return 'Y';
      if (yy > 5 && yy <= 7 && (x === CX - 1 || x === CX)) return 'Y';
      if (x === x0 + 1 || x === x1 - 1) return 'd';
      return 'B';
    });
  }
  span(g, LEG_TOP, CX - 7, CX + 6, (x) => (x === CX - 1 || x === CX ? 'K' : 'd'));
  // Neck and the back of the head: brown hair, ears either side.
  for (let y = 15; y <= 17; y++) span(g, y, CX - 3, CX + 2, 'S');
  for (let y = 10; y <= 15; y++) span(g, y, CX - 5, CX + 4, (x) => (y === 14 && x > CX - 3 && x < CX + 2 ? 'R' : 'r'));
  span(g, 12, CX - 7, CX - 5, 'S'); span(g, 13, CX - 7, CX - 5, 'S');
  span(g, 12, CX + 4, CX + 6, 'S'); span(g, 13, CX + 4, CX + 6, 'S');
  // Hard hat: dome, ridge, and the brim.
  const hat = [3, 4, 5, 6, 7, 7, 7, 7, 7];
  hat.forEach((half, y) => span(g, y, CX - half, CX + half - 1, (x) => {
    if (y === 0) return 'K';
    if (x === CX - 1 || x === CX) return y < 7 ? 'h' : 'H';   // centre ridge
    if (x < CX - half + 3 && y < 6) return 'h';
    if (x > CX + half - 3) return 'd';
    return y > 6 ? 'B' : 'H';
  }));
  span(g, 9, CX - 9, CX + 8, (x) => (x < CX - 5 ? 'h' : 'H'));
  for (let x = CX - 9; x <= CX + 8; x++) put(g, x, 10, x < CX - 5 || x > CX + 4 ? 'K' : g[10][x]);
  sealGaps(g);
  return g.map(r => r.join(''));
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
  climb0: climbFrame(),
  climb1: mirror(climbFrame()),
};

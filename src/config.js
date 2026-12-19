// Global tuning knobs. Most "feel" changes should only need edits here.

export const GAME_WIDTH = 320;
export const GAME_HEIGHT = 180;
export const TILE = 16;

// The recurring control-room operator who radios in every work order.
export const OPERATOR = {
  name: 'Gord',
  role: 'Control Room',
};

// Player movement, in pixels and seconds.
export const MOVE = {
  gravity: 820,
  runSpeed: 92,
  groundAccel: 900,
  groundDecel: 1200,
  airAccel: 620,
  airDecel: 380,
  iceAccel: 260,     // ice: slow to get going...
  iceDecel: 110,     // ...and slow to stop (the "slip")
  jumpVelocity: 285, // ~3 tiles high
  jumpCutFactor: 0.45, // releasing jump early cuts upward speed (short hops)
  maxFall: 340,
  coyoteTime: 0.1,   // can still jump this long after walking off a ledge
  jumpBuffer: 0.12,  // a jump pressed this long before landing still counts
  climbSpeed: 60,
  windMaxPush: 70,   // top extra speed a full gust can add
};

// Wrench: a press shorter than this is a smack; holding at least this long is a gentle tap.
export const WRENCH = {
  tapHoldTime: 0.22,
  reach: 22,         // pixels in front of the tech
  cooldown: 0.35,
};

export const INTERACT_RANGE = 22;

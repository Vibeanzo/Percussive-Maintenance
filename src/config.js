// Global tuning knobs. Most "feel" changes should only need edits here.

export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;
export const TILE = 16;

// The recurring control-room operator who radios in every work order.
export const OPERATOR = {
  name: 'Gord',
  role: 'Control Room',
};

// Player movement, in pixels and seconds.
export const MOVE = {
  gravity: 1000,
  runSpeed: 118,
  groundAccel: 1100,
  groundDecel: 1450,
  airAccel: 760,
  airDecel: 460,
  iceAccel: 320,     // ice: slow to get going...
  iceDecel: 135,     // ...and slow to stop (the "slip")
  jumpVelocity: 345, // ~3.7 tiles high
  jumpCutFactor: 0.45, // releasing jump early cuts upward speed (short hops)
  maxFall: 430,
  coyoteTime: 0.1,   // can still jump this long after walking off a ledge
  jumpBuffer: 0.12,  // a jump pressed this long before landing still counts
  climbSpeed: 78,
  windMaxPush: 88,   // top extra speed a full gust can add
};

// Wrench: a press shorter than this is a smack; holding at least this long is a gentle tap.
export const WRENCH = {
  tapHoldTime: 0.22,
  reach: 28,         // pixels in front of the tech
  cooldown: 0.35,
};

export const INTERACT_RANGE = 30;

// Work Order 1: Cold Snap
// Complaint: pump won't start, "the temp switch is broken".
// Real cause: the pump house door blew open and its latch froze; snow is blowing
// in and the building is cold. The low-temp switch is doing its job.
// Fix: smack the iced latch free, close the door, let the heater warm the
// building, then call it in.
//
// Level API (used by LevelScene):
//   map / interiors / spawn / wind / workOrder / stamp / lesson / tools
//   create(scene) -> state     build objects, return level state
//   update(scene, dt)          per-frame logic
//   callIn(scene)              the Confirm step, when the player radios in

import { TILE, OPERATOR } from '../config.js';
import { drawLcdText } from '../art/sprites.js';
import { sfx } from '../systems/audio.js';

const TRIP = 5;     // °C: switch trips below this
const RESET = 6;    // °C: and resets at or above this

export default {
  id: 'level1',
  title: 'Cold Snap',
  number: 1,
  airTemp: -27,
  wind: { strength: 1, direction: -1, calm: [2.5, 4.5], gust: [1.5, 3] },
  spawn: { x: 7, y: 12 },
  tools: [],

  // Tiles: # ground  I ice  C concrete  W wall  R roof  - catwalk  H ladder  T ladder top  P pipes
  map: [
    '....................................................................................................',
    '....................................................................................................',
    '...............................................................TRRRRRRRRRRRRRRRRRRRRRRRRR...........',
    '...............................................................HW.......................W...........',
    '...............................................................HW.......................W...........',
    '...............................................................HW.......................W...........',
    '...............................................................HW.......................W...........',
    '......................T-------.................................HW.......................W...........',
    '......................H.PPPPP..................................HW...................................',
    '......................H.PPPPP..................................HW...................................',
    '......................H.PPPPP...................###.......IICCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC....',
    '..............###.....H.PPPPP................######.....IIIICCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC....',
    '####################################.....###########################################################',
    '####################################.....###########################################################',
    '####################################################################################################',
  ],
  // Indoor areas: no wind, muffled sound, back wall drawn behind.
  interiors: [{ x: 65, y: 3, w: 23, h: 7 }],

  workOrder: {
    number: '1001',
    site: 'Pump House 3, North Yard',
    equipment: 'P-301 transfer pump',
    priority: 'High',
    par: 150,
    complaint: "P-301 won't start. Pretty sure that low-temp switch is busted again.",
    callIn: "Morning! P-301 out at Pump House 3 won't start. Pretty sure that low-temp switch is busted again. Can you go swap it?",
  },
  stamp: 'NOT AN INSTRUMENT PROBLEM',
  lesson: 'Look around before blaming the instrument.',

  create(scene) {
    const s = {
      temp: 1.6,
      indoorTemp: 1.6,
      alarm: true,
      doorOpen: true,
      latchFrozen: true,
      pumpRunning: false,
      announcedClear: false,
      hint1: false,
      hint2: false,
      flutter: 0,
      panelSwing: false,
      heaterT: 0,
    };

    // --- Scenery ---------------------------------------------------------
    scene.addProp(11, 12, 'snowbank', 16);
    scene.addProp(33, 12, 'snowbank', 16);
    scene.addProp(53, 12, 'snowbank', 16);
    scene.addProp(97.5, 12, 'snowbank', 16);

    // Pump piping disappearing into the floor and wall.
    const pipes = scene.add.graphics().setDepth(12);
    pipes.fillStyle(0x1a1c2c).fillRect(75 * TILE - 2, 150, 6, 10);
    pipes.fillStyle(0x9aa5b1).fillRect(75 * TILE - 1, 150, 4, 10);
    pipes.fillStyle(0x1a1c2c).fillRect(65 * TILE, 152, 140, 5);
    pipes.fillStyle(0x6f7b88).fillRect(65 * TILE, 153, 140, 3);
    // conduit from the switch up to the ceiling
    pipes.fillStyle(0x6f7b88).fillRect(71 * TILE - 1, 48, 2, 80);

    // --- Interactables ---------------------------------------------------
    scene.addInteractable(3.5, 12, 'truck', {
      name: 'truck',
      depth: 14,
      inspect: 'My truck. Spare parts, cold coffee, and a heater that actually works.',
      smack: (sc) => sc.think('Hey! Not the truck.'),
      tap: 'Tink. Still a truck.',
    });

    // The door panel flapping outside the doorway (just scenery).
    s.panel = scene.add.image(89 * TILE + 6, 10 * TILE, 'door_panel_a').setOrigin(0.5, 1).setDepth(18).setFlipX(true);

    s.door = scene.addInteractable(88.5, 10, 'door_open', {
      name: 'door',
      depth: 17,
      inspect: (sc, o) => {
        if (!s.doorOpen) { sc.think("Door's shut tight. Much better."); return; }
        if (s.latchFrozen) {
          sc.think("Door's wide open... and the latch is iced up solid.");
          sc.addFinding('door', 'Pump house door blown open. Latch is frozen, so it won\'t stay shut.');
          return;
        }
        // Close it.
        s.doorOpen = false;
        o.setTexture('door_closed');
        s.panel.setVisible(false);
        s.doorSnow.emitting = false;
        sfx('door');
        sc.cameras.main.shake(60, 0.004);
        sc.think('There. Now let the heater catch up.');
        sc.addFinding('closed', 'Closed the door. Building is warming up.');
      },
      smack: (sc) => {
        if (!s.doorOpen) { sc.think("Door's shut. Leave it be."); return; }
        if (!s.latchFrozen) { sc.think('Latch is free. Just close the door.'); return; }
        s.latchFrozen = false;
        sfx('ice');
        sc.chips.emitParticleAt(88 * TILE + 14, 10 * TILE - 14, 12);
        sc.think('Ice popped right off the latch!');
        sc.addFinding('latch', 'Smacked the ice off the latch.');
      },
      tap: (sc) => sc.think(s.latchFrozen ? 'Tink. Solid ice in that latch. Gonna need more than a tap.' : 'Latch moves freely now.'),
    });

    // Snow blowing in through the open door.
    s.doorSnow = scene.add.particles(0, 0, 'flake', {
      x: 88 * TILE + 4,
      y: { min: 10 * TILE - 30, max: 10 * TILE - 4 },
      lifespan: 1300,
      speedX: { min: -70, max: -25 },
      speedY: { min: 5, max: 30 },
      scale: { min: 0.5, max: 1 },
      alpha: { start: 1, end: 0.2 },
      frequency: 70,
    }).setDepth(25);

    s.drift = scene.addInteractable(85.6, 10, 'drift', {
      name: 'snow drift',
      depth: 16,
      inspect: (sc) => {
        sc.think('Snow drifted right in through the door.');
        sc.addFinding('drift', 'Snow drifted inside the building.');
      },
      smack: (sc) => {
        sc.chips.emitParticleAt(s.drift.x, s.drift.y - 6, 10);
        sc.think('Poof. Very satisfying. Fixes nothing.');
      },
      tap: 'Yep. Snow.',
    });
    s.drift.setFlipX(true);
    if (s.drift.hl) s.drift.hl.setFlipX(true);

    s.panelBox = scene.addInteractable(82, 10, 'panel', {
      name: 'control panel',
      inspect: (sc) => {
        if (s.pumpRunning) { sc.think('Green RUN light. Beautiful.'); return; }
        if (s.alarm) {
          sc.think("LOW TEMP light's on. The pump's locked out until the building warms up.");
          sc.addFinding('panel', 'Local panel shows LOW TEMP. Pump is locked out by the low-temp switch.');
        } else {
          sc.think("LOW TEMP light's out. Ready to run. Time to call it in.");
        }
      },
      smack: (sc) => {
        sc.think('CLANG. Cracked a lamp lens. Good job.');
        sc.penalize('damage', 'Smacked the control panel.', 'panel');
      },
      tap: 'Tap. Lamps are solid, not flickering.',
    });

    s.pump = scene.addInteractable(76.5, 10, 'pump', {
      name: 'pump',
      inspect: (sc) => sc.think(s.pumpRunning ? 'Humming along nicely.' : "Pump looks fine. It's just not being allowed to start."),
      smack: (sc) => {
        sc.think("CLANG! The pump didn't deserve that.");
        sc.penalize('damage', 'Smacked the pump for no reason.', 'pump');
      },
      tap: 'Tap, tap. Sounds solid. Nothing seized.',
    });

    s.sw = scene.addInteractable(71, 9, 'tempswitch', {
      name: 'low-temp switch',
      fragile: 'fail',
      failText: 'You smacked the low-temp switch to bits. It was working fine: the building really was cold.',
      inspect: (sc) => {
        const t = Math.round(s.temp);
        if (s.alarm) {
          sc.think(`Reads ${t}°C. Trips below ${TRIP}°C. It's not lying, it IS cold in here.`);
          sc.addFinding('switch', `Low-temp switch reads ${t}°C, below its ${TRIP}°C trip. Reading looks real.`);
        } else {
          sc.think(`Reads ${t}°C. Above the ${RESET}°C reset. Alarm's clear.`);
        }
      },
      tap: 'Tap, tap. Reading holds steady. Not a sticky display.',
    });

    s.heater = scene.addInteractable(67.8, 8.6, 'heater', {
      name: 'unit heater',
      inspect: (sc) => {
        if (s.doorOpen) {
          sc.think("Heater's running flat out. Can't keep up with that door open.");
          sc.addFinding('heater', 'Unit heater running full but losing the fight with the open door.');
        } else {
          sc.think("Heater's winning now. Should warm up quick.");
        }
      },
      smack: (sc) => {
        sc.think('Heater rattles. Still running. Probably shouldn\'t do that.');
        sc.penalize('damage', 'Smacked the unit heater.', 'heater');
      },
      tap: 'Tap. Warm. Running fine.',
    });

    s.g = scene.add.graphics().setDepth(22);
    return s;
  },

  onStart(scene) {
    scene.think('Pump House 3 is out east. Past the pipe rack.', 3200);
  },

  update(scene, dt) {
    const s = scene.state;
    if (!s) return;

    // --- Building temperature -------------------------------------------
    if (s.doorOpen) {
      const target = 1.2 + Math.sin(scene.time.now / 1500) * 0.6;
      s.temp += (target - s.temp) * Math.min(1, dt * 0.5);
    } else {
      s.temp = Math.min(14, s.temp + 0.5 * dt);
    }
    s.indoorTemp = s.temp;
    if (s.alarm && s.temp >= RESET) s.alarm = false;
    if (!s.alarm && s.temp < TRIP) s.alarm = true;

    if (!s.alarm && !s.announcedClear && scene.running) {
      s.announcedClear = true;
      scene.radio("Hey, that low temp alarm on P-301 just cleared on my screen. Want me to try a start? Hit Call it in.");
    }

    // --- Hints if stuck --------------------------------------------------
    if (scene.running && s.doorOpen) {
      if (!s.hint1 && scene.elapsed > 70 && !scene.hasFinding('door')) {
        s.hint1 = true;
        scene.radio("Blowing hard out there today, eh? Snow's coming in sideways.");
      }
      if (!s.hint2 && scene.elapsed > 140) {
        s.hint2 = true;
        scene.radio("Y'know, last time this happened somebody'd left the door open...");
      }
    }

    // --- Door flapping in the wind ---------------------------------------
    if (s.doorOpen && scene.wind) {
      s.flutter -= dt;
      const w = scene.wind.value();
      if (w > 0.55 && s.flutter <= 0) {
        s.flutter = 0.18 + Math.random() * 0.35;
        s.panelSwing = !s.panelSwing;
        s.panel.setTexture(s.panelSwing ? 'door_panel_b' : 'door_panel_a');
        const dist = Math.abs(scene.player.x - s.panel.x);
        if (!s.panelSwing && dist < 260) sfx('bang');
      }
      s.doorSnow.frequency = w > 0.55 ? 30 : 90;
    }

    // --- Heater fan ------------------------------------------------------
    s.heaterT += dt;
    if (s.heaterT > 0.15) {
      s.heaterT = 0;
      s.heater.setTexture(s.heater.texture.key === 'heater' ? 'heater_b' : 'heater');
    }

    // --- Pump running wobble ----------------------------------------------
    if (s.pumpRunning) {
      s.pump.y = 10 * TILE + (Math.floor(scene.time.now / 60) % 2 ? 0 : -1);
    }

    // --- Live instrument displays -----------------------------------------
    const g = s.g;
    g.clear();
    if (!s.sw.broken) {
      const t = Math.round(s.temp);
      const txt = String(t);
      const lx = s.sw.x - 7 + 2, ly = s.sw.y - 16 + 5;
      drawLcdText(g, lx + (txt.length === 1 ? 3 : 1), ly, txt, 0x7dff9a);
      if (s.alarm && Math.floor(scene.time.now / 400) % 2) {
        g.fillStyle(0xe5383b).fillRect(s.sw.x - 7 + 11, s.sw.y - 16 + 12, 2, 1);
      }
    }
    const px = s.panelBox.x - 7, py = s.panelBox.y - 22;
    g.fillStyle(s.alarm ? 0xff3b3b : 0x5a1f1f).fillRect(px + 4, py + 11, 2, 2);
    g.fillStyle(s.pumpRunning ? 0x6dff7a : 0x1f4a26).fillRect(px + 9, py + 11, 2, 2);
  },

  // Confirm step.
  callIn(scene) {
    const s = scene.state;
    if (s.pumpRunning) return;
    if (s.alarm) {
      if (s.doorOpen) {
        scene.radio('Tried it. Nothing. Still showing LOW TEMP on P-301.');
        scene.penalize('guess', 'Called it in before finding the real cause.', 'guess-early');
      } else {
        scene.radio("Still got the low temp alarm. Building's warming up though. Give it a minute.");
      }
      return;
    }
    s.pumpRunning = true;
    sfx('pump');
    scene.radio("Starting P-301... and she's running! Nice work. Guess the switch wasn't busted after all, eh?");
    scene.complete();
  },
};

// Test Yard: a movement and interaction sandbox (build steps 1 and 2).
// Jump steps, a gap, ladders and catwalks, an ice rink, a wind-free shed,
// and placeholder objects for every interaction type.

import { TILE } from '../config.js';
import { drawNeedle } from '../art/sprites.js';

export default {
  id: 'sandbox',
  title: 'Test Yard',
  airTemp: -22,
  wind: { strength: 0.8, direction: -1, calm: [3, 5], gust: [1.5, 2.5] },
  spawn: { x: 3, y: 12 },
  tools: ['tempgun', 'calibrator'],
  intro: {
    who: 'Foreman',
    role: 'Test Yard',
    text: 'Welcome to the test yard. Try jumping, ladders, the ice and the wind. Smack the frozen valve, give the gauge on the catwalk a gentle tap, and keep your wrench off that transmitter.',
  },

  map: [
    '................................................................................',
    '................................................................................',
    '....................................T-----......................................',
    '....................................H...........................................',
    '....................................H...................RRRRRRRRRRRRRRR.........',
    '....................................H...................W.............W.........',
    '...........................T---------...................W.............W.........',
    '...........................H............................W.............W.........',
    '...........................H............................W.............W.........',
    '..............##...........H............................W.............W.........',
    '...........##.##...........H..............................................PPP...',
    '........##.##.##...........H..................II..........................PPP...',
    '###################...####################IIIIIIIIIII###CCCCCCCCCCCCCCC#########',
    '###################...##########################################################',
    '###################...##########################################################',
  ],
  interiors: [{ x: 57, y: 5, w: 13, h: 7 }],

  create(scene) {
    const s = { valveStuck: true, gaugeStuck: true, gaugeValue: 0.15, gaugeTarget: 0.15, trueValue: 0.62 };

    s.valve = scene.addInteractable(6, 12, 'valve_stuck', {
      name: 'hand valve',
      inspect: (sc) => sc.think(s.valveStuck ? "Valve's frozen solid. Won't budge by hand." : 'Valve turns freely now.'),
      smack: (sc, o) => {
        if (!s.valveStuck) { sc.think("It's already free."); return; }
        s.valveStuck = false;
        o.setTexture('valve');
        sc.chips.emitParticleAt(o.x, o.y - 12, 10);
        sc.think('CLANK! Broke it loose. Smack works on stuck stuff.');
      },
      tap: 'Tink. Still frozen. This needs a real smack.',
      useTool: (sc, o, tool) => sc.think(tool === 'tempgun' ? 'Reads -19°C. Frozen, all right.' : "That's a valve, not a transmitter."),
    });

    s.gauge = scene.addInteractable(31, 6, 'gauge', {
      name: 'pressure gauge',
      fragile: 'star',
      breakText: 'Smashed the gauge. Gentle taps for gauges, remember.',
      inspect: (sc) => sc.think(s.gaugeStuck ? 'Gauge reads low... the needle looks lazy. Maybe give it a gentle tap (hold the wrench).' : 'Needle moves freely now. Reads about 62 psi.'),
      tap: (sc) => {
        if (s.gaugeStuck) {
          s.gaugeStuck = false;
          s.gaugeTarget = s.trueValue;
          sc.think('Tap, tap... the needle jumped! It was sticking.');
        } else {
          sc.think('Tap, tap. Needle holds steady now.');
        }
      },
      useTool: (sc, o, tool) => {
        if (tool === 'calibrator') sc.think('Calibrator says 62 psi. ' + (s.gaugeStuck ? 'The gauge is reading way low.' : 'The gauge agrees now.'));
        else sc.think('Reads -21°C.');
      },
    });

    s.tx = scene.addInteractable(34.5, 6, 'transmitter', {
      name: 'pressure transmitter',
      fragile: 'star', // in a real work order key instruments use 'fail'
      breakText: 'Broke the transmitter. In a real work order, that fails the job.',
      inspect: 'A pressure transmitter. Delicate electronics. Wrench stays holstered.',
      tap: 'Tap. Display steady at 62 psi.',
      useTool: (sc, o, tool) => sc.think(tool === 'calibrator' ? 'Applied 50 psi. Transmitter reads 50.1. Spot on.' : 'Reads -18°C.'),
    });

    s.heater = scene.addInteractable(60, 11.2, 'heater', {
      name: 'unit heater',
      inspect: 'A unit heater. Nice and toasty in the shed: no wind in here.',
      smack: (sc) => { sc.think('Heater rattles.'); sc.penalize('damage', 'Smacked the heater.', 'heater'); },
      useTool: (sc, o, tool) => sc.think(tool === 'tempgun' ? 'Reads 68°C. Hot!' : "Nothing to calibrate on a heater."),
    });

    scene.addInteractable(66, 12, 'panel', {
      name: 'control panel',
      inspect: 'A panel. Lights and buttons. Nothing to see in the test yard.',
      useTool: (sc, o, tool) => sc.think(tool === 'tempgun' ? 'Reads 16°C.' : 'Nothing to hook up to.'),
    });

    scene.addProp(17, 12, 'snowbank', 16);
    scene.addProp(78, 12, 'snowbank', 16);

    s.g = scene.add.graphics().setDepth(22);
    s.indoorTemp = 16;
    return s;
  },

  update(scene, dt) {
    const s = scene.state;
    if (!s || s.gauge.broken) { if (s) s.g.clear(); return; }
    // A sticky needle creeps; a free one settles quickly with a little wobble.
    const rate = s.gaugeStuck ? 0.05 : 6;
    s.gaugeValue += (s.gaugeTarget - s.gaugeValue) * Math.min(1, rate * dt);
    const wobble = s.gaugeStuck ? 0 : Math.sin(scene.time.now / 120) * 0.008;
    s.g.clear();
    drawNeedle(s.g, Math.round(s.gauge.x - 7 + 7), Math.round(s.gauge.y - 18 + 6), s.gaugeValue + wobble, 4, 0x1a1c2c);
  },
};

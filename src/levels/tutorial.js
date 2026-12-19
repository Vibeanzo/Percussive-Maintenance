// Work Order #1000: Calibration Rounds (tutorial)
//
// Gord sends the tech around the plant to calibrate instruments. Each
// building teaches something and unlocks the door to the next:
//   1. Pump building: exhaust-fan temp switch trips early. Verify with the
//      temp gun, try to adjust it, break it with a smack (tap = smack!),
//      fetch a spare from the truck, install it, calibrate with a light touch.
//   2. Treater building: calibrate the PT and PSH. Testing the PSH trips the
//      treater (amber beacon). Call it in; ops can't restart because the inlet
//      shutdown valve stuck closed. Follow the line, check the drawing, smack
//      the valve open, call it in again.
//   3. Aerial coolers: bump-test the vibration switch with a smack. It trips
//      the cooler: too sensitive. Light touch to turn it down and reset.
// The truck follows the tech from building to building with spares.

import { TILE } from '../config.js';
import { drawLcdText } from '../art/sprites.js';
import { sfx } from '../systems/audio.js';
import { key } from '../ui/hud.js';

const T = TILE;
const TRUCK_STOPS = [5.5, 34.5, 74];

export default {
  id: 'tutorial',
  title: 'Calibration Rounds',
  number: 0,
  noStars: true,
  airTemp: -18,
  wind: { strength: 0.5, direction: -1, calm: [3, 5], gust: [1.5, 2.5] },
  spawn: { x: 9, y: 12 },
  tools: [],

  // Tiles: # ground  W wall  R roof  - catwalk  H ladder  T ladder top
  map: [
    '....................................................................................................',
    '....................................................................................................',
    '....................................................................................................',
    '......................................RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.............................',
    '......................................W...............................W.............................',
    '..............RRRRRRRRRRRRRRRRR.......W...............................W.............................',
    '..............W...............W.......W...............................W.............................',
    '..............W...............W.......W..T--------------..............W.............................',
    '..............W...............W.......W..H............................W......T---------------.......',
    '.........................................H...................................H......................',
    '.........................................H...................................H......................',
    '.........##..............................H...................................H......................',
    '####################################################################################################',
    '####################################################################################################',
    '####################################################################################################',
  ],
  interiors: [
    { x: 15, y: 6, w: 15, h: 6 },  // pump building
    { x: 39, y: 4, w: 31, h: 8 },  // treater building
  ],

  workOrder: {
    number: '1000',
    site: 'North Yard: pump bldg, treater bldg, aerial coolers',
    equipment: 'Routine calibrations',
    priority: 'Routine',
    par: 600,
    complaint: 'Nothing broken today. Run your calibration rounds: pump building temp switch, treater PSH and PT, then the cooler vibration switch.',
    callIn: "Morning! Quiet one for once. Need you to run your calibration rounds: pump building, treater building, then the aerial coolers. I'll have the summer student follow you around with the truck.",
  },
  stamp: 'TRAINING COMPLETE',
  lesson: 'Tap is a smack. Hold for a light touch. Verify before you adjust.',

  create(scene) {
    const s = {
      stage: 'goB1',
      indoorTemp: 27,
      b1FansOn: true,
      b1Tripped: true,
      hasPart: false,
      treaterOn: true,
      coolerOn: true,
      fanSpeed: 1,
      fanPhase: 0,
      fanT: 0,
      beaconT: 0,
    };

    // --- Scenery -----------------------------------------------------------
    scene.addProp(3, 12, 'snowbank', 16);
    scene.addProp(36, 12, 'snowbank', 16);
    scene.addProp(97, 12, 'snowbank', 16);
    scene.addProp(14.5, 12, 'door_open', 17);  // pump building entrance
    scene.addProp(38.5, 12, 'door_open', 17);  // treater building entrance

    const deco = scene.add.graphics().setDepth(12);
    // Pump building: suction/discharge piping
    deco.fillStyle(0x1a1c2c).fillRect(15 * T, 181, 6 * T, 7);
    deco.fillStyle(0x9aa5b1).fillRect(15 * T, 182, 6 * T, 5);
    // Treater building: outlet line from the treater to the wall, through the PT and SDV
    deco.fillStyle(0x1a1c2c).fillRect(54 * T, 184, 16 * T, 8);
    deco.fillStyle(0x9aa5b1).fillRect(54 * T, 185, 16 * T, 6);
    deco.fillStyle(0xc7d0d9).fillRect(54 * T, 185, 16 * T, 1);
    deco.fillStyle(0xffd23f).fillRect(66 * T, 185, 2, 6); // flow arrow tick marks
    deco.fillStyle(0xffd23f).fillRect(60 * T, 185, 2, 6);
    // Aerial cooler steel under the deck
    deco.fillStyle(0x1a1c2c);
    for (const cx of [78 * T + 2, 85 * T, 92 * T + 8]) deco.fillRect(cx, 8 * T + 4, 6, 4 * T - 4);
    deco.fillStyle(0x6d7f93);
    for (const cx of [78 * T + 3, 85 * T + 1, 92 * T + 9]) deco.fillRect(cx, 8 * T + 4, 4, 4 * T - 4);

    // --- The truck (follows you around) -----------------------------------
    s.truck = scene.addInteractable(TRUCK_STOPS[0], 12, 'truck', {
      name: 'truck',
      depth: 14,
      inspect: (sc) => {
        if (s.stage === 'b1_part') {
          s.hasPart = true;
          s.stage = 'b1_install';
          sfx('pickup');
          sc.think('Grabbed a spare temp switch out of the back.');
          sc.setObjective(`Install the new switch: ${key('interact')} on the broken one`);
        } else {
          sc.think('Truck. Spares, tools, and the summer student\'s snack wrappers.');
        }
      },
      smack: 'Hey! Not the truck.',
    });

    // --- Building 1: pump building ----------------------------------------
    scene.addInteractable(19, 12, 'pump', {
      name: 'pump',
      inspect: 'Pump\'s running fine. Not on today\'s list.',
      smack: 'CLANG. The pump wasn\'t on the list either.',
      useTool: (sc, o, t) => sc.think(t === 'tempgun' ? 'Motor reads 41°C. Normal.' : 'Nothing to calibrate on a pump.'),
    });
    s.exfan = scene.add.image(26.5 * T, 8.6 * T, 'exfan').setOrigin(0.5, 1).setDepth(11);

    s.tsw = scene.addInteractable(23.5, 11, 'tempswitch', {
      name: 'temp switch',
      inspect: (sc, o) => this.b1Inspect(sc, s, o),
      smack: (sc, o) => this.b1Smack(sc, s, o),
      tap: (sc, o) => this.b1Tap(sc, s, o),
      useTool: (sc, o, t) => this.b1Tool(sc, s, t),
    });

    s.gate1 = scene.addGate(30, 12, { lockedText: "Locked. Finish the pump building first." });

    // --- Building 2: treater building -------------------------------------
    s.treater = scene.addInteractable(48.5, 12, 'treater', {
      name: 'treater',
      depth: 12,
      inspect: (sc) => sc.think(s.treaterOn ? 'Horizontal treater. Burner\'s lit, running smooth.' : 'Treater\'s down. That amber beacon means equipment\'s shut in.'),
      smack: (sc) => sc.think('BONG. Big pressure vessel. Let\'s not.'),
      useTool: (sc, o, t) => sc.think(t === 'tempgun' ? `Shell reads ${s.treaterOn ? 62 : 51}°C.` : 'Calibrator goes on instruments, not the vessel.'),
    });

    s.psh = scene.addInteractable(50, 7, 'psh', {
      name: 'high-pressure switch',
      inspect: 'PSH, the high-pressure switch. Shuts the treater down at 1400 kPa.',
      smack: 'Easy! That\'s a delicate instrument. No smacking.',
      tap: 'Tap. Solid.',
      useTool: (sc, o, t) => this.pshTool(sc, s, t),
    });

    s.pt = scene.addInteractable(58, 11.6, 'transmitter', {
      name: 'pressure transmitter',
      inspect: (sc) => sc.think(s.ptOk ? 'PT checked. Reads true.' : `PT, pressure transmitter on the outlet line. Test it with the calibrator (${key('tool')}).`),
      smack: 'Whoa. Delicate electronics. Wrench stays holstered.',
      tap: 'Tap. Reading holds steady.',
      useTool: (sc, o, t) => {
        if (t === 'tempgun') { sc.think('Line reads 48°C.'); return; }
        s.ptOk = true;
        sc.think('Applied 1000 kPa... PT reads 1000. Right on.');
        sc.addFinding('pt', 'PT tested at 1000 kPa: accurate.');
        this.b2Progress(sc, s);
      },
    });

    s.sdv = scene.addInteractable(64, 12, 'sdv_open', {
      name: 'shutdown valve',
      inspect: (sc) => this.sdvInspect(sc, s),
      smack: (sc, o) => this.sdvSmack(sc, s, o),
      tap: (sc) => sc.think(s.sdvClosed ? 'Tap. Actuator\'s stuck. Needs more than a tap.' : 'Tap. Valve\'s happy.'),
      useTool: (sc, o, t) => sc.think(t === 'tempgun' ? 'Valve body reads 45°C.' : 'It\'s a valve, not a transmitter.'),
    });

    s.beacon = scene.add.image(60 * T, 6.5 * T, 'beacon').setOrigin(0.5, 1).setDepth(11);
    s.glow = scene.add.rectangle(39 * T, 4 * T, 31 * T, 8 * T, 0xffa020, 0).setOrigin(0).setDepth(26);

    s.gate2 = scene.addGate(70, 12, { lockedText: "Locked. Get the treater back online first." });

    // --- Building 3: aerial coolers ---------------------------------------
    s.cooler = scene.add.image(85.2 * T, 8 * T, 'cooler').setOrigin(0.5, 1).setDepth(11);
    s.vib = scene.addInteractable(82.7, 7.75, 'vibswitch', {
      name: 'vibration switch',
      inspect: 'Vibration switch on the fan motor. Shuts the cooler down if the fan starts shaking.',
      smack: (sc, o) => this.vibSmack(sc, s, o),
      tap: (sc, o) => this.vibTap(sc, s, o),
      useTool: (sc, o, t) => sc.think(t === 'tempgun' ? 'Motor reads 38°C.' : 'Vibration switches get a bump test, not a calibrator.'),
    });

    s.g = scene.add.graphics().setDepth(22);
    return s;
  },

  onStart(scene) {
    scene.unlockTool('tempgun');
    scene.setObjective('Head into the pump building and check the temp switch');
    scene.think('Pump building first. It\'s right here.', 2600);
  },

  // ---------------------------------------------------------------------------
  // Building 1 handlers
  // ---------------------------------------------------------------------------
  b1Inspect(sc, s, o) {
    switch (s.stage) {
      case 'goB1':
      case 'b1_check':
        s.stage = 'b1_check';
        sc.think('Exhaust fan switch. Set to kick the fans on at 30°C... and they\'re running. What\'s the room at?');
        sc.setObjective(`Check the room temp: point the temp gun (${key('tool')}) at the switch`);
        break;
      case 'b1_adjust':
        sc.think('Trips early. Needs an adjustment on the setpoint screw.');
        break;
      case 'b1_part':
        sc.think('Yep. That\'s broken. Spare\'s on the truck.');
        break;
      case 'b1_install':
        sc.repairObject(o);
        s.stage = 'b1_cal';
        sc.think('New switch is in. Factory setpoint\'s off, though.');
        sc.setObjective(`Calibrate it with a LIGHT TOUCH: hold ${key('wrench')}`);
        break;
      case 'b1_cal':
        sc.think(`Needs a light touch on the setpoint screw. Hold ${key('wrench')}, don't tap it.`);
        break;
      default:
        sc.think('Calibrated. Fans kick on at 30°C now.');
    }
  },

  b1Tool(sc, s, tool) {
    if (tool !== 'tempgun') { sc.think('That\'s a temperature switch. Temp gun\'s the right tool.'); return; }
    sc.think('Room reads 27°C. Fans came on below the 30°C setpoint. Switch is tripping early.');
    sc.addFinding('b1temp', 'Pump bldg: room 27°C, exhaust fans on. Temp switch trips early (setpoint 30°C).');
    if (s.stage === 'goB1' || s.stage === 'b1_check') {
      s.stage = 'b1_adjust';
      sc.setObjective('Adjust the switch\'s setpoint with your wrench');
    }
  },

  b1Smack(sc, s, o) {
    if (s.stage === 'goB1' || s.stage === 'b1_check') { sc.think('Hold on. Verify the temperature before touching anything.'); return; }
    if (s.stage === 'b1_adjust' || s.stage === 'b1_cal') {
      sc.breakObject(o);
      const again = s.stage === 'b1_cal';
      s.stage = 'b1_part';
      s.b1FansOn = false;
      sc.think(again ? 'Not again...' : '...that was a smack. Not an adjustment.');
      sc.time.delayedCall(1300, () => sc.radio(again
        ? `Heard that one too. Truck's got another spare. Remember: HOLD ${key('wrench')} for a light touch.`
        : `Heard that from the control room! A quick tap of the wrench is a smack. HOLD ${key('wrench')} for a light touch. Grab a spare off the truck.`));
      sc.setObjective('Grab a spare temp switch from the truck');
      return;
    }
    if (s.stage === 'b1_part' || s.stage === 'b1_install') { sc.think('It\'s already broken. Go get the spare.'); return; }
    sc.think('It\'s calibrated. Leave it be.');
  },

  b1Tap(sc, s, o) {
    if (s.stage === 'goB1' || s.stage === 'b1_check') { sc.think('Verify the temperature first.'); return; }
    if (s.stage === 'b1_adjust' || s.stage === 'b1_cal') {
      sc.think('Light touch on the setpoint screw... trips at 30°C now. Fans shut off.');
      sc.addFinding('b1cal', 'Temp switch calibrated to 30°C. Exhaust fans off.');
      s.b1FansOn = false;
      s.b1Tripped = false;
      s.stage = 'b1_done';
      sfx('good');
      sc.time.delayedCall(1500, () => {
        s.gate1.open();
        sc.radio('Nice work. Treater building is next door. I\'ll get the summer student to bring your truck around.');
        sc.setObjective('Head to the treater building');
        s.stage = 'goB2';
        this.moveTruck(sc, s, 1);
      });
      return;
    }
    sc.think('Tap. Nothing changes.');
  },

  // ---------------------------------------------------------------------------
  // Building 2 handlers
  // ---------------------------------------------------------------------------
  pshTool(sc, s, tool) {
    if (tool === 'tempgun') { sc.think('Reads 52°C.'); return; }
    if (s.pshOk) { sc.think('Already tested. Trips right at 1400 kPa.'); return; }
    s.pshOk = true;
    sc.think('Ramping pressure... CLICK! Tripped at 1400 kPa. Setpoint\'s 1400. Accurate!');
    sc.addFinding('psh', 'PSH tested: trips at 1400 kPa. Accurate.');
    sfx('bad');
    s.treaterOn = false;
    s.sdvClosed = true;
    s.sdv.setTexture('sdv_closed');
    s.stage = 'b2_callin';
    sc.time.delayedCall(1800, () => sc.radio('Whoa! Treater just shut down on high pressure. Was that you?'));
    sc.time.delayedCall(4200, () => {
      sc.think('Oops. Testing it tripped the treater. Switch is good, though.');
      sc.setObjective(`Call it in (${key('radio')}) so ops can restart the treater`);
    });
  },

  b2Progress(sc, s) {
    if (s.stage === 'b2_test' && !s.pshOk) {
      sc.setObjective(`Now test the PSH on the catwalk above the treater (${key('tool')} with the calibrator)`);
    }
  },

  sdvInspect(sc, s) {
    if (!s.sdvClosed) { sc.think('Inlet shutdown valve. Indicator says OPEN. Matches the drawing.'); return; }
    sc.think('Indicator says CLOSED. Checked the drawing: this valve is normally OPEN.');
    sc.addFinding('sdv', 'Inlet SDV stuck CLOSED after the trip. Drawing shows it normally OPEN.');
    if (s.stage === 'b2_valve' || s.stage === 'b2_callin') sc.setObjective(`It's stuck. Give the valve a smack (${key('wrench')})`);
  },

  sdvSmack(sc, s, o) {
    if (!s.sdvClosed) { sc.think('Valve\'s open and happy. Leave it.'); return; }
    s.sdvClosed = false;
    o.setTexture('sdv_open');
    sc.chips.emitParticleAt(o.x, o.y - 18, 8);
    sc.think('CLANK! Broke it loose. Indicator says OPEN.');
    sc.addFinding('sdvopen', 'Smacked the SDV free. It\'s open.');
    s.stage = 'b2_restart';
    sc.setObjective(`Call it in (${key('radio')}) to restart the treater`);
  },

  // ---------------------------------------------------------------------------
  // Building 3 handlers
  // ---------------------------------------------------------------------------
  vibSmack(sc, s) {
    if (s.stage === 'goB3' || s.stage === 'b3_test') {
      s.stage = 'b3_adjust';
      s.coolerOn = false;
      sfx('bad');
      sc.time.delayedCall(700, () => sc.radio('Cooler just tripped on high vibration!'));
      sc.time.delayedCall(1000, () => sc.think('One little bump and it trips? Way too sensitive.'));
      sc.addFinding('vib', 'Vibration switch trips on a light bump test: too sensitive.');
      sc.setObjective(`Turn down the sensitivity with a LIGHT TOUCH: hold ${key('wrench')}`);
      return;
    }
    if (s.stage === 'b3_adjust') { sc.think('Smacking it just trips it again. Light touch!'); return; }
    sc.think('It passed. No need to keep bumping it.');
  },

  vibTap(sc, s) {
    if (s.stage === 'goB3' || s.stage === 'b3_test') { sc.think('A tap won\'t bump-test it. This one needs a real smack.'); return; }
    if (s.stage !== 'b3_adjust') { sc.think('Tap. All good.'); return; }
    s.stage = 'b3_done';
    s.coolerOn = true;
    sfx('good');
    sc.think('Light touch on the sensitivity dial... and reset. Fans spooling up.');
    sc.addFinding('vibcal', 'Turned down vibration sensitivity and reset. Cooler running.');
    sc.setObjective(null);
    sc.time.delayedCall(1800, () => {
      sc.radio('Cooler\'s back up! That\'s your rounds done. Good work. Head back to the truck. Hang onto your radio, I\'ve got a real one coming in...');
      sc.complete();
    });
  },

  // ---------------------------------------------------------------------------
  moveTruck(sc, s, stop) {
    const truck = s.truck;
    truck.enabled = false;
    truck.setDepth(4); // drives along the back road, behind the buildings
    if (truck.hl) truck.hl.setVisible(false);
    sc.tweens.add({
      targets: truck,
      x: TRUCK_STOPS[stop] * T,
      duration: 3200,
      ease: 'Sine.easeInOut',
      onUpdate: () => { truck.y = 12 * T + (Math.floor(sc.time.now / 90) % 2); },
      onComplete: () => {
        truck.y = 12 * T; // stays on the back road, behind the buildings
        truck.enabled = true;
      },
    });
  },

  update(scene, dt) {
    const s = scene.state;
    if (!s) return;
    const p = scene.player;

    // Area triggers.
    if (scene.running && s.stage === 'goB1' && p.x > 15 * T) {
      s.stage = 'b1_check';
      scene.setObjective('Inspect the temp switch on the wall');
    }
    if (scene.running && s.stage === 'goB2' && p.x > 39 * T) {
      s.stage = 'b2_test';
      scene.unlockTool('calibrator');
      scene.radio(`Treater building. Test the PT on the outlet line and the PSH up on the catwalk with your calibrator. ${key('switchTool')} switches tools.`);
      scene.setObjective(`Test the PT and the PSH with the calibrator (${key('tool')})`);
    }
    if (scene.running && s.stage === 'goB3' && p.x > 76 * T) {
      s.stage = 'b3_test';
      scene.radio('Aerial coolers. Climb up and bump-test the vibration switch on the fan motor. Give it a good smack.');
      scene.setObjective(`Climb the ladder and bump-test the vibration switch: smack it (${key('wrench')})`);
    }

    // Indoor temperature reading for the temp gun's air shot.
    s.indoorTemp = p.x < 31 * T ? 27 : 24;

    // Pump building exhaust fan spin.
    s.fanT += dt;
    if (s.fanT > 0.08) {
      s.fanT = 0;
      if (s.b1FansOn) s.exfan.setTexture(s.exfan.texture.key === 'exfan' ? 'exfan_b' : 'exfan');
    }

    const g = s.g;
    g.clear();

    // Temp switch display + tripped LED.
    if (!s.tsw.broken) {
      const lx = s.tsw.x - 7 + 2, ly = s.tsw.y - 16 + 5;
      drawLcdText(g, lx + 1, ly, '27', 0x7dff9a);
      if (s.b1Tripped && Math.floor(scene.time.now / 400) % 2) {
        g.fillStyle(0xe5383b).fillRect(s.tsw.x - 7 + 11, s.tsw.y - 16 + 12, 2, 1);
      }
    }

    // Treater burner window and the amber "equipment down" beacon.
    const tx = s.treater.x - 88, ty = s.treater.y - 56;
    if (s.treaterOn) {
      const f = Math.random();
      g.fillStyle(f > 0.5 ? 0xff8c42 : 0xffb347).fillRect(tx + 4, ty + 22, 7, 7);
      g.fillStyle(0xffe08a).fillRect(tx + 6, ty + 24, 3, 3);
      s.beacon.setTexture('beacon');
      s.glow.setFillStyle(0xffa020, 0);
    } else {
      s.beaconT += dt;
      const on = Math.floor(s.beaconT / 0.35) % 2 === 0;
      s.beacon.setTexture(on ? 'beacon_on' : 'beacon');
      s.glow.setFillStyle(0xffa020, on ? 0.12 : 0.03);
      if (on) {
        g.fillStyle(0xffd27a, 0.35).fillCircle(s.beacon.x, s.beacon.y - 4, 9);
      }
    }

    // Aerial cooler fans: blades sweeping across the fan rings.
    s.fanSpeed += ((s.coolerOn ? 1 : 0) - s.fanSpeed) * Math.min(1, dt * (s.coolerOn ? 0.8 : 0.6));
    s.fanPhase = (s.fanPhase + s.fanSpeed * dt * 3) % 1;
    const cx0 = s.cooler.x - 112, cy0 = s.cooler.y - 96 + 46;
    for (const fx of [56, 168]) {
      for (let k = 0; k < 3; k++) {
        const ph = (s.fanPhase + k / 3) % 1;
        const bx = cx0 + fx - 36 + Math.round(Math.sin(ph * Math.PI * 2) * 34 + 34);
        g.fillStyle(s.fanSpeed > 0.5 ? 0xc7d0d9 : 0x9aa5b1, s.fanSpeed > 0.5 ? 0.7 : 1).fillRect(bx, cy0, s.fanSpeed > 0.5 ? 6 : 3, 4);
      }
    }
  },

  // Confirm step: radio ops.
  callIn(scene) {
    const s = scene.state;
    switch (s.stage) {
      case 'b2_callin':
      case 'b2_valve':
        s.stage = 'b2_valve';
        scene.radio("Tried a restart. No go. It's saying the inlet shutdown valve isn't in the right position. Follow the line and check it?");
        scene.setObjective('Follow the outlet line and check the shutdown valve');
        break;
      case 'b2_restart':
        s.treaterOn = true;
        s.stage = 'b2_done';
        sfx('pump');
        scene.radio("Restarting... she's lit! Treater's back online. Last stop: the aerial coolers out back.");
        scene.time.delayedCall(1500, () => {
          s.gate2.open();
          s.stage = 'goB3';
          scene.setObjective('Head out to the aerial coolers');
          this.moveTruck(scene, s, 2);
        });
        break;
      case 'b3_adjust':
        scene.radio(`Cooler's still tripped. Turn down that vibration switch first. Light touch: hold ${key('wrench')}.`);
        break;
      default:
        scene.radio('Everything\'s running fine on my end. Carry on with your rounds.');
    }
  },
};

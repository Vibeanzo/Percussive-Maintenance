# Percussive Maintenance: design doc

Dec 18, 2026 · Brady. Decisions updated Dec 19, 2026.

## Overview

Percussive Maintenance (working title) is a 2D puzzle platformer where every level is a work order, and the puzzle is finding the real fault behind the operator's complaint.

- **Genre:** side-scrolling puzzle platformer with light troubleshooting.
- **Platform:** browser first, playable on phone and desktop.
- **Session:** each work order takes 3 to 6 minutes.
- **Hook:** the reported problem is a clue, not the answer. Sometimes the instrument is fine, sometimes it's a setting, and sometimes the instrument is telling the truth.
- **Tone:** warm and funny, grounded in real plant work. Players in the trade should nod along, and everyone else should learn a little.

The five levels below are examples for a proof of concept, not the full set of missions.

## The instrument tech

The player is an instrument tech who carries a crescent wrench and can smack things with it.

- **Look (decided, from Brady's concept sheet):** an 8-bit sprite with a brown beard, dark safety glasses and a blue hard hat. He wears blue coveralls with hi-vis yellow shoulder, chest, sleeve and shin stripes and silver reflective bands, plus grey gloves and brown boots. He has a radio on his chest, a hammer in his tool pouch, a yellow X on the back of his coveralls (seen when climbing), and the crescent wrench in hand. The sprite (32x45 frames, about 23x45 pixels of character) is traced from Brady's single-pose reference image and animated by a part rig in `src/art/tech.js`: drawn legs for walk/run/jump, a back-arm swing, raised and forward wrench-arm poses, and a back view for ladders. Open `tools/sprite-preview.html` to see every frame.
- **Personality:** calm, a little dry. Short thought bubbles when inspecting things ("Door's wide open...").

| Action | Phone | Keyboard |
|---|---|---|
| Move | Virtual joystick, left side | A/D or arrow keys |
| Jump | Jump button | Space |
| Climb ladders | Joystick up/down | W/S |
| Smack with wrench | Wrench button (tap) | J |
| Gentle tap | Wrench button (hold briefly) | Hold J |
| Inspect or interact | Hand button, shows when near something | E |
| Use selected tool | Tool button | K |
| Switch tool | Tap the tool icon | Q |
| Call it in (added) | Radio button | R |

Movement should feel weighty but forgiving: short coyote time, a little slip on icy surfaces, and wind gusts that push the tech outdoors.

## Tools

The tech starts with the wrench and unlocks one diagnostic tool per early level, so each new tool gets its own teaching level.

| Tool | Unlocks | What it does | Misuse |
|---|---|---|---|
| Crescent wrench | Level 1 | Smack frees stuck latches, valves and frozen parts. Gentle tap checks for a sticky gauge needle. | Smacking delicate gear breaks it and costs a star; breaking a key instrument fails the work order. |
| Temperature gun | Level 3 | Point at pipes, equipment or air to read a temperature. Used to trace hot and cold along a line. | None, but readings taken in the wrong spot can mislead. |
| Pressure calibrator | Level 4 | Hooks to a transmitter or switch to apply a known pressure and compare readings. | Testing a good device wastes time on the clock. |
| Truck spares | Level 4 | A short walk back to the truck for a replacement gauge or part. | Replacing a part that wasn't broken costs points. |

Later tools could include a multimeter, a loop calibrator, a heat gun for thawing, and a flashlight for dark buildings.

## Core loop and scoring

Every level follows the same five-step work order, so players learn to troubleshoot instead of guessing.

1. **Call-in:** the operator radios a complaint in a speech bubble, and it appears as a work order card.
2. **Travel:** platform across the site to the equipment, dealing with ladders, catwalks, snow, ice and wind.
3. **Investigate:** inspect things, read gauges, and use tools. Clues show as short thought bubbles and are logged as findings on the work order card.
4. **Fix:** act on the real cause, which might be a smack, a switch, a valve, a reset or a part swap.
5. **Confirm:** the player radios the operator ("Call it in"), who tests the equipment. If the real cause is fixed, the job is done and the clock stops; if not, the fault comes back.
6. **Head out:** the tech walks back to the truck and drives off. The result card shows once the truck pulls away.

Each cleared work order gets a stamp with up to three stars:

- **Root cause found:** fixed the real problem, not just the symptom. Calling it in before the cause is fixed counts as guessing.
- **No collateral damage:** no broken gear and no needless part swaps.
- **On time:** finished under the par time.

A closing stamp names the fault category, such as "Not an instrument problem" or "Instrument was right".

## Tutorial: Work Order #1000, Calibration Rounds (built)

There's no breakdown. Gord sends the tech on calibration rounds through three buildings. Finishing each building unlocks the door to the next, and the truck (driven by "the summer student") follows the tech so spares are always close. A TO DO line on screen always says what to do next. The tutorial has no stars or failure; it ends with a TRAINING COMPLETE stamp and leads into #1001.

1. **Pump building: exhaust-fan temp switch.** The fans are running, so the switch has tripped. The temp gun reads the room at 27°C against a 30°C setpoint, so the switch trips early. The tech tries to adjust it, and a quick tap of the wrench is a smack, so it breaks. Gord: "a quick tap is a smack, HOLD for a light touch." The tech grabs a spare from the truck, installs it, and calibrates it with a light touch (hold the wrench). The door to the next building opens.
2. **Treater building: PT and PSH.** The tech tests the PT with the calibrator (accurate), then the PSH up on the catwalk (accurate, but testing it trips the treater). An amber beacon flashes while the equipment is down. The tech calls it in so ops can restart, which teaches the radio. The restart fails because the inlet shutdown valve stuck closed on the trip. The tech follows the line to the valve, which shows a CLOSED indicator while the drawing says normally OPEN, smacks it open, and calls it in again. The treater restarts and the next door opens.
3. **Aerial coolers: vibration switch.** The tech climbs to the deck and bump-tests the switch with a smack. The cooler trips, and the tech comments that it's way too sensitive. A light touch turns down the sensitivity and resets it, and the fans spin back up.

More tutorial content is planned.

## Levels 1 to 5

| Level | Complaint | Real cause | Fix | Lesson |
|---|---|---|---|---|
| 1. Cold snap | Pump won't start; "the temp switch is broken" | Building door open, snow blowing in; the low-temp switch is working | Smack the stuck latch, close the door, let the building warm | Look around before blaming the instrument |
| 2. Hands off | Compressor runs until the high pressure switch trips; "the on/off switch is dead" | Hand-off-auto switch left in Hand | Set it to Auto | Check settings; the switch beside it tests fine |
| 3. Cold spot | Flow meter reads zero; "the meter's dead" | Heat trace breaker tripped, line froze | Trace with the temp gun, reset the breaker, thaw the line | Trace a problem along a line |
| 4. Who do you trust? | Control room 80 psi, local gauge 120; "the transmitter's off" | Local gauge needle sticking | Verify with the calibrator, swap the gauge | Check against a reference; tap, don't smack |
| 5. It's actually hot | Glycol heater trips on high temp; "that switch is junk" | Closed hand valve on the glycol return, no circulation | Open the valve, then reset the switch | Sometimes the instrument is right |

### Level 1: Cold snap (built in v0.1)

- **Site:** a pump house across a snowy yard, with wind gusts, a pipe crossover ladder, a ditch and icy steps. The door is on the far (east) side, so the tech climbs onto the roof and drops down to reach it.
- **Clues:** the door bangs in the wind, snow drifts inside, the switch's display reads cold, the panel shows LOW TEMP, and the heater is running flat out.
- **Wrong moves:** smacking the low-temp switch breaks a working key instrument and fails the work order. Smacking the pump, panel or heater costs the collateral damage star. Calling it in with the door still open costs the root cause star.
- **Teaches:** movement, jumping, climbing, the wrench and inspecting.

### Level 2: Hands off

- **Site:** a compressor shed with a starter panel and pressure switches on the wall.
- **Clues:** the compressor starts without waiting for the on/off switch; the panel's selector points at Hand.
- **Red herring:** testing the on/off switch shows it works.
- **Wrong moves:** swapping the good switch costs time and a star.

### Level 3: Cold spot

- **Site:** a long outdoor pipe run on a pipe rack, reached by ladders and catwalks.
- **Clues:** temp gun reads warm, warm, then ice-cold at one section; the heat trace panel shows a tripped breaker.
- **Wrong moves:** pulling the flow meter or recalibrating it wastes time.
- **Unlocks:** temperature gun.

### Level 4: Who do you trust?

- **Site:** a process building with a transmitter and a local gauge on the same line.
- **Clues:** the calibrator shows the transmitter is accurate; a gentle tap makes the gauge needle jump.
- **Wrong moves:** smacking the transmitter breaks it and fails the work order.
- **Unlocks:** pressure calibrator and truck spares.

### Level 5: It's actually hot

- **Site:** a heater building with supply and return glycol lines running through several rooms.
- **Clues:** temp gun shows the heater is really hot, the supply line is hot and the return is cold, leading to a closed hand valve.
- **Two-step fix:** open the valve, then manually reset the high-temp switch.
- **Wrong moves:** resetting the switch without fixing flow trips it again within seconds.

## Art and audio direction

The look is chunky 8-bit pixel art with bold outlines, set in a cold prairie industrial site where safety colours pop against snow and steel.

- **Palette:** snow whites and pale blues for the ground and sky, steel greys and dark blue-greys for buildings, and safety yellow, orange and red for anything interactive.
- **Readability:** interactive objects get a thin highlight outline when the tech is near. Faulty things have one visible tell, like a swinging door, a stuck needle or frost on a pipe.
- **Character:** about 2.5 heads tall so the hard hat and wrench read clearly at phone size. He is about 2.8 tiles (45px) tall on 16px tiles.
- **Scale:** the game renders at 480x270 so the larger tech has room. Doorways are 3 tiles tall, doors are 16x48, the service truck is 168x72, and movement was scaled up to match (`MOVE` in `src/config.js`).
- **Weather:** blowing snow particles, wind streaks, and breath puffs in the cold.
- **UI:** work order cards styled like real paper work orders; operator speech bubbles over a radio icon.
- **Audio:** wind howl outside that muffles indoors, a satisfying clank for smacks, and radio chatter blips for the operator. These are synthesized in v0.1; recorded sound comes in the art and sound pass.

## v1 scope and build plan

Version 1 is the five levels above, playable in a browser, built in Claude Code in a git repo so each change is a small edit.

**In v1:** movement and jumping, the wrench (smack and tap), inspect, temp gun, pressure calibrator, truck spares, the five work orders, star scoring, and phone and keyboard controls.

**Not in v1:** level select beyond the five, saving between sessions, more tools, sound beyond a few effects, and a story wrapper.

**Build order:**

1. ~~Movement sandbox: the tech running, jumping and climbing on a test level, tuned on a phone.~~ Done (Test Yard). Still needs tuning on a real phone.
2. ~~Interaction system: inspect, smack, tap and tool use on placeholder objects.~~ Done.
3. ~~Level 1 complete, end to end, including the work order card and stamp.~~ Done.
4. ~~Tutorial (Work Order #1000) before Level 1.~~ Done, with more to come.
5. Levels 2 to 5, one at a time.
6. Art pass, then sound.

## Decisions

- [x] **Engine:** Phaser 3 (arcade physics build, vendored in `lib/`, no build step).
- [x] **Art style:** 8-bit pixel art, generated from text pixel maps in `src/art/sprites.js`.
- [x] **Character:** traced from Brady's reference image and animated in code (`src/art/tech.js`): idle, walk, run, jump, fall, wrench windup and hit, ladder climb. The world was rescaled around him (480x270 view, taller doorways, bigger truck). A push animation isn't in yet; there's nothing to push.
- [x] **Breaking a key instrument:** fails the work order with an Incident Report. Breaking non-key gear costs the No Collateral Damage star.
- [x] **Truck:** a white PM Instrumentation crew-cab pickup from Brady's truck sheet: amber light bar, yellow stripe and blue swoosh, PM logo on the rear door, bed rack with a diamond-plate box, red toolbox, hose reel and an orange whip flag. Drawn in code (`drawTruck` in `src/art/sprites.js`) with parked, door-open and driving versions.
- [x] **Ending a level:** confirming the fix stops the clock and locks in the stars; the tech then returns to the truck and drives off (`complete()` / `driveOff()` in `LevelScene`). The truck is whichever interactable uses the `truck` texture.
- [x] **Tutorial first:** Work Order #1000 "Calibration Rounds" comes before #1001. The truck follows the tech between buildings.
- [x] **Operator:** one recurring named character. The placeholder name is **Gord** in the Control Room (`OPERATOR` in `src/config.js`).

## Open questions

- [ ] Final name and personality for the operator.
- [ ] Real call-outs to replace or add to levels 3 to 5.
- [ ] Hosting: GitHub Pages so the game can be played on a phone without running a server.

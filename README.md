# Percussive Maintenance

A 2D puzzle platformer where every level is a work order, and the puzzle is finding the real fault behind the operator's complaint. You play an instrument tech in a blue hard hat, armed with a crescent wrench.

Design doc: [docs/design-doc.md](docs/design-doc.md)

## Play it

There's no build step. The page loads ES modules, so serve the folder with any static server instead of opening `index.html` directly:

```sh
python3 -m http.server 8000
# or: npx http-server -p 8000
```

Then open http://localhost:8000. To play on your phone, open the same address using your computer's LAN IP while both devices are on the same Wi-Fi. You can also host it free on GitHub Pages.

Handy URL options:
- `?level=tutorial`, `?level=level1` or `?level=sandbox` skips the title screen.
- `?debug` shows physics bodies.
- `tools/sprite-preview.html` shows every frame of the tech, large and animated.

## Controls

| Action | Phone | Keyboard |
|---|---|---|
| Move | Joystick (touch anywhere on the left side) | A/D or ←/→ |
| Jump | Yellow button | Space |
| Climb ladders | Joystick up/down | W/S |
| Smack with wrench | Wrench button (tap) | J |
| Gentle tap | Wrench button (hold briefly) | Hold J |
| Inspect / interact | Hand button (shows when near something) | E |
| Use selected tool | Tool button | K |
| Switch tool | Tap the tool icon (top left) | Q |
| Call it in (confirm the fix) | 📻 button | R |
| Work order card | 📋 button | Tab |
| Pause | ❚❚ button | Esc |

Hold down + jump to drop through a catwalk.

## What's in v0.1

- **Work Order #1000, "Calibration Rounds" (tutorial):** three buildings. In the pump building you verify, accidentally break, replace and calibrate a temp switch. In the treater building you test the PT and PSH, trip the treater, call it in, and smack open a stuck shutdown valve. At the aerial coolers you bump-test a vibration switch and turn down its sensitivity. Doors unlock as you go, and the truck follows you.
- **Test Yard:** a movement and interaction sandbox with jump steps, a gap, two-stage ladders, catwalks, an ice rink, gusting wind, and a wind-free shed. It also has a frozen valve to smack, a sticky gauge to tap, a delicate transmitter to leave alone, and the temp gun and calibrator.
- **Work Order #1001, "Cold Snap":** playable end to end. The operator radios in, then the work order card appears. You travel and investigate (findings get logged to the card), fix the fault, and call it in. You get stars and a stamp at the end, or an Incident Report if you smack the instrument that was telling the truth.

## Project layout

```
index.html, styles.css      page shell and DOM HUD styling
lib/                        vendored Phaser 3 (arcade physics build)
src/main.js                 game config
src/config.js               tuning knobs: movement feel, wrench timing, operator name
src/art/sprites.js          all pixel art, generated from text pixel maps at boot
src/art/tech.js             the tech: traced upper body plus a rig that builds every animation frame
src/entities/Player.js      the tech: movement, ladders, ice, wind, wrench
src/entities/Interactable.js inspect / smack / tap / tool handlers for objects
src/scenes/LevelScene.js    runs any level: tilemap, weather, actions, scoring
src/levels/                 one file per work order + registry (index.js)
src/systems/                controls (keyboard+touch), wind, synthesized audio
src/ui/                     HUD (cards, radio, bubbles, stamps) and touch controls
```

## Adding a work order

Copy `src/levels/level1.js` and register it in `src/levels/index.js`. A level has:
- `map`: ASCII rows. `#` ground, `I` ice, `C` concrete, `W` wall, `R` roof, `-` catwalk, `H` ladder, `T` ladder top, `P` pipes. Snow caps are added automatically.
- `interiors`: indoor rectangles in tiles. Indoors there's no wind, sound is muffled, and the back wall is drawn.
- `workOrder`: the card text and par time.
- `create(scene)`: places props and interactables with `scene.addInteractable(x, y, texture, {inspect, smack, tap, useTool, fragile})`.
- `update(scene, dt)` for live logic, and `callIn(scene)` for the Confirm step. Call `scene.complete()` when the fix is confirmed; the player then drives off in the level's truck (an interactable with the `truck` texture) to see the result.

Inside handlers, use `scene.think()`, `scene.radio()`, `scene.addFinding()`, `scene.penalize('damage'|'guess'|'time')`, `scene.fail()` and `scene.complete()`.

## Tuning

Movement feel lives in `src/config.js` (`MOVE`, `WRENCH`). The operator's name is `OPERATOR.name` in the same file.

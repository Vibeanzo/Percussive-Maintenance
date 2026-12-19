# Notes for Claude

- Game design and decisions: `docs/design-doc.md`. Keep its "Decisions" and build-order sections current.
- Phaser 3 is loaded as a global from `lib/` (no bundler, no npm). Source is plain ES modules under `src/`.
- All art is generated in code (`src/art/sprites.js`; the tech's frames come from the rig in `src/art/tech.js`); don't add image files unless asked.
- Levels are data plus hooks in `src/levels/`; register new ones in `src/levels/index.js`.
- Text UI (cards, radio, bubbles, menus) is DOM in `src/ui/`; game rendering stays at 480x270 pixel art on 16px tiles (the tech is ~45px tall, so openings need 3 tiles).
- To test: `python3 -m http.server 8123` and drive it with Playwright. `window.__game` exposes the game, and `?level=<id>` skips the title.

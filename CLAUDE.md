# Notes for Claude

- Game design and decisions: `docs/design-doc.md`. Keep its "Decisions" and build-order sections current.
- Phaser 3 is loaded as a global from `lib/` (no bundler, no npm). Source is plain ES modules under `src/`.
- All art is generated in code (`src/art/sprites.js`); don't add image files unless asked.
- Levels are data plus hooks in `src/levels/`; register new ones in `src/levels/index.js`.
- Text UI (cards, radio, bubbles, menus) is DOM in `src/ui/`; game rendering stays at 320x180 pixel art.
- To test: `python3 -m http.server 8123` and drive it with Playwright. `window.__game` exposes the game, and `?level=<id>` skips the title.

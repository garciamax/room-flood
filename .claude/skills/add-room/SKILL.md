---
name: add-room
description: Add a new room to room-flood, or rework an existing one. Covers the scaffold, the order of work, the checks and what to show the user.
---
1. `git status` must be clean and `npm run check` must pass before you start.
2. Decide what makes the water in this room special, and what the engine lacks for it. If it lacks something, build that first: engine only, `npm run check` with every older room unchanged, its own commit if the user wants commits.
3. `npm run new-room <id> "<Name>"`. The result passes the check, so any later failure comes from your change.
4. Shape the data in `src/rooms/<id>/layout.js`: walls, door, solids, water levels, start. Run `npm run check <id> -- --no-browser` after each step.
5. Furnish it in `src/rooms/<id>/build.js`; parts only this room uses go in files beside it. Models and textures are CC0 from Poly Haven, as WebP with a `.s.webp` twin. Look in `src/props.js` for things that already exist before making new ones. A new one is a file in `src/props` (see `duck.js` for a model, `soap.js` for one built in code, `cup.js` for a piece of a set), listed in `src/props.js`, then `npm run prop-sizes` and `npm run asset <id>`. Get each prop to pass there, and look at `.check/assets.png`, before the room uses it.
6. Look at it: `npm run shots -- <id> <x,y,z,yaw,pitch> ... --door 6`. Check scale, gaps, floating or sunken furniture, light, and water against every kind of wall.
7. `npm run play <id> 1-20`, then `npm run menu-picture -- <id> <view>`, and a line in README.md that describes the room.
8. `npm run check` in full. Older rooms must be unchanged.
9. Show the user `.check/sheet.png` and the last line of the check. When they are happy: `npm run approve <id>`, and commit `tools/approved` with the room.

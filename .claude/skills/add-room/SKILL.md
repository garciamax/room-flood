---
name: add-room
description: Add a new room to room-flood, or rework an existing one. Covers the scaffold, the order of work, the checks and what to show the user.
---
1. `git status` must be clean before you start. Skip a baseline `npm run check` when `HEAD` already matches `origin/main`; run it only if local commits are ahead of `origin/main`.
2. Decide what makes the water in this room special, and what the engine lacks for it. If it lacks something, build that first: engine only, `npm run check -- --all` with every older room unchanged, its own commit if the user wants commits.
3. `npm run new-room <id> "<Name>"`. The result passes the check, so any later failure comes from your change.
4. Shape the data in `src/rooms/<id>/layout.js`: walls, door, solids, water levels, start. Run `npm run check <id> -- --no-browser` after each step; only what the step changed is simulated again.
5. Furnish it in `src/rooms/<id>/build.js`; parts only this room uses go in files beside it. Models and textures are CC0 from Poly Haven (`npm run get search <model|texture> <query>`, then `npm run get`), as WebP with a `.s.webp` twin. Look in `src/props.js` and `tools/prop-costs.json` for things that already exist (and their triangle/mesh budgets) before making new ones. A new one is a file in `src/props` (see `duck.js` for a model, `soap.js` for one built in code, `cup.js` for a piece of a set), listed in `src/props.js`, then `npm run prop-sizes` and `npm run asset <id>`. Get each prop to pass there, and look at `.check/assets.png`, before the room uses it.
6. Look at it: `npm run shots -- <id> --plan 2.4` for proportions from above, and `npm run shots -- <id> <x,y,z,yaw,pitch> ... --door 6`. Check scale, gaps, floating or sunken furniture, light, and water against every kind of wall.
7. `npm run play <id> 1-20`, then `npm run menu-picture -- <id> <view>`, and a line in README.md that describes the room.
8. Before the full check, everything smaller has to pass: `npm run check -- --quick`, `npm run asset <id>` for every new prop, and the random play of step 7. A full check that fails costs minutes, see "Saving time" in CLAUDE.md. Then `npm run check` (automatically checks only changed rooms when no shared code changed; pass `-- --all` if shared code changed). Older rooms must be unchanged.
9. Show the user `.check/sheet.png` and the last line of the check. When they are happy: `npm run approve <id>` (or `npm run approve -- --allow <rooms>` if older rooms had approved visual diffs), commit `tools/approved` with the room, and `npm run ship` when asked to publish.

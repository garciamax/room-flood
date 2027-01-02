# Room flood

A browser water sandbox: realistic water first, no goals. README.md lists what each file does.

## Checking work
- `npm run check` skips untouched rooms automatically when no shared engine/tool files changed (~30 s for one room), and checks all rooms when shared code changed or with `npm run check -- --all` (~2.5 min when most results can be reused, 4 to 5 min otherwise). Or name rooms: `npm run check mine sewer`. Read its output, not the code, to know whether something works.
- While working, use `npm run check -- --quick` (5 s to 2 min) after each change. DIFF lines say what is drawn differently: every one should be something you meant to change. It compares no pictures, so run the full check before saying a task is done and before publishing.
- Skip a baseline check when `git status` is clean and `HEAD` matches `origin/main` (already verified). A passing full check already covers `--no-browser`; no need to rerun `--no-browser` right before pushing.
- FAIL says what is wrong and which command helps. Fix the cause; do not loosen a check or a limit to get past it. If the check itself is wrong, say so to the user.
- LOOK means a person decides: open the picture it names, then show it to the user.
- Before saying a task is done, run `npm run check` (with `--all` if shared code changed) and give the user its last line and `.check/sheet.png`.
- A harmless edit in a room's own file does not excuse it: the check tries the shared changes alone. Do not look for a way round.
- `npm run approve` only after the user has agreed to the new look. If the last check failed *only* on visual/drift diffs for those rooms, `npm run approve -- --allow <rooms>` approves immediately without rerunning the check. Never use `--allow` to make an unapproved failure go away.
- Do not run two checks in the same checkout at once (`.check/.lock` guards against it); use a separate git worktree for parallel threads, or `--out <dir>` for isolated experiments.
- A bug the check missed: first make a check that fails, then fix it.
- `npm run asset <id>` (about 15 seconds) tries a prop on its own. Open `.check/assets.png`: does the green shape fit, is the size right against the 10 cm squares? Check `tools/prop-costs.json` before placing many props in one room.
- `npm run liquids [id ...]` (about a minute for all) tries every liquid the room can be filled with. Change numbers in `src/liquids.js`, run it, open `.check/liquids.png`.
- `npm run try <liquid> <setting>=<value> ...` (about 40 s, `--no-browser` for the numbers only) compares other settings with those in `src/liquids.js` without changing a file: how it spreads, foams, carries a thing, and what a step costs. CHANGED marks what chance does not explain. Open `.check/try.png`. A preset the user copied from the lab panel goes in with `--preset '<text>'`. Look for good numbers this way first, then write them into `src/liquids.js` and run `npm run liquids`.
- `npm run try-tap <setting>=<value>` (about 30 s with `-- --no-browser`) does the same for the tap a player places, against `src/spigot-params.js`; `?room=lab&tap` is its sandbox.
- `npm run shots -- <room> <x,y,z,yaw,pitch> ... --door 5` gives pictures from anywhere; `--plan <height>` renders a top-down diagram with axes and sizes. Do not write new browser scripts; extend `tools/`.
- Every run is timed into `.metrics` (README, Measurements). A new tool in `package.json` is recorded by itself; wrap its slow parts in `step(name, fn, of)` from `tools/lib/metrics.mjs`.

## Saving time
A full check takes 2.5 to 5 minutes, and most of the wait for a feature is full checks that fail. So:
- Find mistakes with the smallest test that can show them, and run the full check once, at the end, when everything smaller passes. What to run while working:
  - how a room looks: `npm run check -- --quick`, `npm run shots`
  - what moves in one room: `npm run check <room> -- --no-browser` (its results count for the full check), then `npm run play <room> 1-20`
  - a prop: `npm run prop-sizes`, `npm run asset <id>`. A liquid: `npm run liquids <id>`
- When a full check fails, let it end, repair everything it lists, and repeat only the parts that failed with those commands. Then run the full check again.
- A repeated check is shorter: simulations, random floods and liquid pictures whose files are the same are taken from the last time they passed, also from `--quick`, from another worktree and after a commit. The `reuse` line says how many. Nothing has to be done for it.
- So do not touch what everything depends on without need, not even a comment: `src/water-sim.js`, `src/physics.js`, `src/game.js`, `src/config.js`, `tools/limits.json`, `tools/lib/util.mjs`. Every room is then simulated again. Finish such changes before starting on the room.
- `npm run check -- --all --fresh` runs everything again. Use it only when a kept result is in doubt; it fails if one was wrong.
- If the `reuse` line fails, a simulation reads a file that `needs()` in `tools/lib/reuse.mjs` does not find. Teach it that file; never add it to the exceptions only to get past this.
- While a full check runs, leave the files of the project alone (texts, `*.md`, are fine) and start nothing else that is heavy: no browser, no build, no second check. Otherwise the pass does not count, or a step gives up for lack of time.
- Write logs to the scratchpad or to a `*.log`, never into `.check`, which is emptied at the start.
- Do not repeat a check that passed. A commit, `npm run approve` and changed texts do not need a new one.
- "the browser or its tab crashed" in several jobs at once is Chrome itself. Run the check again; what passed is not repeated in the simulations.

## Changing things
- Engine changes (anything not owned by one room) come first, in their own commit, with all older rooms unchanged in the check.
- Adding a room: use the `add-room` skill. Use `npm run get search <model|texture> <query>` to find Poly Haven assets instead of ad-hoc API scripts.
- Pushing to `main` publishes the site, and nothing on GitHub checks it first. Push only when the user asks, with `npm run ship` once commits are ready on `main`: it refuses files that have not passed `npm run check -- --all` (do not push by hand to get past that) and waits for the deploy. Run `npm run live`, which opens every room on the site, only when the user asks for it. When the user says "commit and push" for approved or tool-only work, commit and push straight to `main` rather than a side branch.
- A text that begins with `room-flood layout edit` comes from the editor (`?room=<id>&edit`): put those changes into the room's files as README says under "To move things in a room".
- What only one room uses lives in its folder, `src/rooms/<id>`. Rooms do not import from each other; what two of them need moves to `src`.
- Everything that floats or can be thrown is a prop: one file in `src/props`, listed in `src/props.js`. After adding one or changing its shape: `npm run prop-sizes`, then `npm run asset <id>` until it passes, and only then use it in a room.
- `src/game.js` stays free of the page and the graphics card, so the check can run it without a browser.

## Easy to get wrong
- There is one liquid in a room at a time; `src/filling.js` says which. With the room's own nothing in it may run, so that old rooms stay exactly as they were.
- In shaders, call `medium` before `waterT` or `murk`.
- The solver, the collisions and the visible room each build the floor on their own from the room's `layout.js`. New kinds of shape need all three.
- Every `.webp` in models and textures needs a half-size `.s.webp` twin.
- Props load by themselves when LAYOUT or TOSS names them. `K.load([...])` is only for furniture that stays put.
- Prop files are read without a browser: they get everything from the page through `K` and must not import `config.js`, `device.js` or `kit.js`.
- A new number in `src/liquids.js` also goes into `src/lab/params.js`. If something is worked out from it once at the start, `refresh` in `filling.js` has to do that again.
- Speed of a thing: use where it went, not Rapier's `linvel()`, which says 0.06 m/s for one that floats dead still.
- Keep lines short in new code; a comment at the end of a long line has swallowed code before.

# Room flood

A browser water sandbox: realistic water first, no goals. README.md lists what each file does.

## Checking work
- `npm run check` skips untouched rooms automatically when no shared engine/tool files changed (~30 s for one room), and checks all rooms when shared code changed or with `npm run check -- --all` (~2.5 min). Or name rooms: `npm run check mine sewer`. Read its output, not the code, to know whether something works.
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
- `npm run shots -- <room> <x,y,z,yaw,pitch> ... --door 5` gives pictures from anywhere; `--plan <height>` renders a top-down diagram with axes and sizes. Do not write new browser scripts; extend `tools/`.
- Every run is timed into `.metrics` (README, Measurements). A new tool in `package.json` is recorded by itself; wrap its slow parts in `step(name, fn, of)` from `tools/lib/metrics.mjs`.

## Changing things
- Engine changes (anything not owned by one room) come first, in their own commit, with all older rooms unchanged in the check.
- Adding a room: use the `add-room` skill. Use `npm run get search <model|texture> <query>` to find Poly Haven assets instead of ad-hoc API scripts.
- Pushing to `main` publishes the site, and nothing on GitHub checks it first. Push only when the user asks, then run `npm run live` (or, better, `npm run ship` once commits are ready on `main`: it refuses files that have not passed `npm run check -- --all`; do not push by hand to get past that). When the user says "commit and push" for approved or tool-only work, commit and push straight to `main` rather than a side branch.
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

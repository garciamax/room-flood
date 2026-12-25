# Room flood

A browser water sandbox: realistic water first, no goals. README.md lists what each file does.

## Checking work
- `npm run check` (about a minute), or `npm run check mine sewer` while working. Read its output, not the code, to know whether something works.
- FAIL says what is wrong and which command helps. Fix the cause; do not loosen a check or a limit to get past it. If the check itself is wrong, say so to the user.
- LOOK means a person decides: open the picture it names, then show it to the user.
- Before saying a task is done, run the full check and give the user its last line and `.check/sheet.png`.
- A harmless edit in a room's own file does not excuse it: the check tries the shared changes alone. Do not look for a way round.
- `npm run approve` and `--allow` only after the user has agreed to the new look. Never to make a failure go away.
- A bug the check missed: first make a check that fails, then fix it.
- `npm run asset <id>` (about 15 seconds) tries a prop on its own. Open `.check/assets.png`: does the green shape fit, is the size right against the 10 cm squares?
- `npm run shots -- <room> <x,y,z,yaw,pitch> ... --door 5` gives pictures from anywhere. Do not write new browser scripts; extend `tools/`.

## Changing things
- Engine changes (anything not owned by one room) come first, in their own commit, with all older rooms unchanged in the check.
- Adding a room: use the `add-room` skill.
- Pushing to `main` publishes the site. Push only when the user asks, then run `npm run live`.
- What only one room uses lives in its folder, `src/rooms/<id>`. Rooms do not import from each other; what two of them need moves to `src`.
- Everything that floats or can be thrown is a prop: one file in `src/props`, listed in `src/props.js`. After adding one or changing its shape: `npm run prop-sizes`, then `npm run asset <id>` until it passes, and only then use it in a room.
- `src/game.js` stays free of the page and the graphics card, so the check can run it without a browser.

## Easy to get wrong
- The solver, the collisions and the visible room each build the floor on their own from the room's `layout.js`. New kinds of shape need all three.
- Every `.webp` in models and textures needs a half-size `.s.webp` twin.
- Props load by themselves when LAYOUT or TOSS names them. `K.load([...])` is only for furniture that stays put.
- Prop files are read without a browser: they get everything from the page through `K` and must not import `config.js`, `device.js` or `kit.js`.
- Keep lines short in new code; a comment at the end of a long line has swallowed code before.

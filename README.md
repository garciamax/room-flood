# Room flood

A water sandbox in the browser, for desktop and phones. Pick a room, flood it, drain it, swim in it, throw things in it.

There are six rooms: a sunny living room, a kitchen where the tap has blown off, the sink overflows down the cupboards and the fridge floats away, a bathroom where the bath, the sink and the toilet all run over, a basement where the water comes down a full flight of stairs, a brick sewer with a sluice gate, a storm pipe and daylight falling through a street grate, and a coal mine where a timber dam holds back the flooded old workings and the wave sends a loaded tub rolling down the track. Add `?room=living`, `?room=kitchen`, `?room=bathroom`, `?room=basement`, `?room=sewer` or `?room=mine` to the address to go straight to one.

**Play: https://garciamax.github.io/room-flood/**

## Controls

| | Desktop | Phone |
|---|---|---|
| Walk or swim | WASD, Shift for faster | left thumb, push further to run |
| Look | mouse | right thumb |
| Use the tool | click | round button (slide to aim), or tap a spot |
| Jump, swim up / dive | Space / C | Jump, Up / Dive |
| Tools: hands, hose, splash, toss | 1–4 | top bar |
| Flood door (or sluice gate), burst pipe, floor drain on or off | F, P, G, or E while looking at one | top bar, or tap it |
| Slow motion, reset | T, R | top bar |
| In the bathroom: bath, sink or toilet on or off | E while looking at one, or P for all | tap it |
| Back to the rooms | M | top bar |

Phones get half-size textures and lighter effects, and so do computers with slow graphics. Add `?lite=1` or `?lite=0` to the address to force either version.

### Slow on a fast Windows laptop?

Chrome and Edge often use the small graphics chip built into the processor instead of the graphics card, and a web page cannot change that. Open `chrome://flags/#force-high-performance-gpu` (or `edge://flags/#force-high-performance-gpu`), choose Enabled and restart the browser. The game shows this tip when it spots such a chip.

## Development

`npm install`, then `npm run dev`. Every push to `main` is built and published by GitHub Actions.

- `src/water-sim.js`: shallow-water solver (CPU, 5 cm grid), the source of truth for depth and flow
- `src/water-gpu.js`: fine ripples, surface normals and caustics
- `src/pipeline.js`: rendering (reflection, refraction, underwater, droplets, bloom)
- `src/shared.js`: wetness and caustics added to every material
- `src/physics.js`, `src/props.js`: buoyancy, and the floating objects with their densities
- `src/touch.js`, `src/device.js`: thumb controls, and who gets the lighter picture
- `src/gpu.js`, `src/pace.js`: recognising slow graphics chips, and lowering the resolution when frames take too long
- `src/start.js`: the room menu
- `src/layouts.js`: every room as data (walls, door, window, stairs, furniture, floating objects, water levels); `src/config.js` unpacks the chosen one
- `src/basins.js`: baths, sinks and toilets: water inside them at its own height, and the sheet that falls when they run over
- `src/fixtures.js`: taps, shower and flush, each on its own switch
- `src/liner.js`, `src/yacht.js`: the toy ocean liner and the sailing yacht in the bath
- `src/glass.js`: the mirror on the wall
- `src/opening.js`: where the sun comes in, a window or a street grate
- `src/living.js`, `src/kitchen.js`, `src/bathroom.js`, `src/basement.js`, `src/sewer.js`, `src/mine.js`: how each room looks, built from the shared parts in `src/kit.js`
- `src/rock.js`: hewn rock for the mine: walls grown around a distance function, loose lumps and the coal seam

To add a room, add an entry to `src/layouts.js`, a file that builds it (picked in `src/main.js`) and a 640x400 picture in `public/assets/rooms`.

Models, textures and the garden panorama are CC0 from [Poly Haven](https://polyhaven.com), recompressed to WebP. Each texture has a half-size `.s.webp` twin for phones.

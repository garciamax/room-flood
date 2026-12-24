# Room flood

A water sandbox in the browser, for desktop and phones. Flood the room, drain it, swim in it, throw things in it.

**Play: https://garciamax.github.io/room-flood/**

## Controls

| | Desktop | Phone |
|---|---|---|
| Walk or swim | WASD, Shift for faster | left thumb, push further to run |
| Look | mouse | right thumb |
| Use the tool | click | round button (slide to aim), or tap a spot |
| Jump, swim up / dive | Space / C | Jump, Up / Dive |
| Tools: hands, hose, splash, toss | 1–4 | top bar |
| Flood door, burst pipe, floor drain on or off | F, P, G, or E while looking at one | top bar, or tap it |
| Slow motion, reset | T, R | top bar |

Phones get half-size textures and lighter effects. Add `?lite=1` or `?lite=0` to the address to force either version.

## Development

`npm install`, then `npm run dev`. Every push to `main` is built and published by GitHub Actions.

- `src/water-sim.js`: shallow-water solver (CPU, 5 cm grid), the source of truth for depth and flow
- `src/water-gpu.js`: fine ripples, surface normals and caustics
- `src/pipeline.js`: rendering (reflection, refraction, underwater, droplets, bloom)
- `src/shared.js`: wetness and caustics added to every material
- `src/physics.js`, `src/props.js`: buoyancy, and the floating objects with their densities
- `src/touch.js`, `src/device.js`: thumb controls and the lighter picture for phones
- `src/config.js`: room layout

Models, textures and the garden panorama are CC0 from [Poly Haven](https://polyhaven.com), recompressed to WebP. Each texture has a half-size `.s.webp` twin for phones.

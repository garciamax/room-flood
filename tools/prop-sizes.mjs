// Measures every prop in the running game and writes tools/prop-sizes.json, which the browser-free check reads.
import { build, measure } from './lib/build.mjs';

const dist = await build(); if (!dist) process.exit(1);
const said = await measure(dist); console.log(said); process.exit(said.startsWith('FAIL') ? 1 : 0);   // a killed browser can leave its socket open

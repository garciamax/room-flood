// Measures every prop in the running game and writes tools/prop-sizes.json, which the browser-free check reads.
import { build, measure } from './lib/build.mjs';
import { ROOMS } from './lib/util.mjs';

const dist = await build(); if (!dist) process.exit(1);
console.log(await measure(dist, ROOMS)); process.exit(0);   // a killed browser can leave its socket open

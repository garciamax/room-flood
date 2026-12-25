// A toy Pizza Planet truck, 34 cm long: a yellow pickup with a white box body and a rocket over the cab.
// The model is "Pizza Planet Car" by cedricvdk on Sketchfab, CC BY 4.0 (public/assets/models/pizza_planet_car/LICENSE.txt).
import { parts } from '../toys.js';

const S = 18, MID = [0.0165, 1.2695, 0];   // one eighteenth of the real one; the middle of its bounds once stood up
export default {
  model: 'pizza_planet_car', mass: 0.8, rel: 0.34, low: 0.6, finish,
  // what it collides as, in its metres stood up with the nose along +x: the box, the cab, the bonnet, the rocket
  parts: parts(MID,
    [-3.04, -0.03, -0.07, 2.2, -1.18, 1.18], [-0.03, 2.38, -0.07, 1.97, -1.15, 1.15],
    [2.38, 3.04, -0.07, 1.2, -1.15, 1.15], [-0.39, 0.86, 2.2, 2.61, -0.28, 0.28],
  ).map((r) => r.map((v) => v / S)),
};

// Loaded, the truck stands on y with its nose along -z, in metres: turn it a quarter to face +x, and make it a toy.
// The author gave the paint no gloss at all: satin like the other toys, the driver a little more matte.
function finish(m) {
  m.rotation.set(0, -Math.PI / 2, 0); m.scale.setScalar(1 / S);
  m.traverse((o) => { if (o.isMesh) o.material.roughness = /^SM_/.test(o.material.name) ? 0.6 : 0.4; });
}

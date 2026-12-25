// The giant bear from the shop window: the teddy, more than a metre tall and the colour of cream.
import teddy from './teddy.js';

const S = 2.9;
export default { mass: 7, rel: 0.137, low: 0.6, make, parts: teddy.parts.map((r) => r.map((v) => v * S)) };

async function make(K) {
  const g = await teddy.make(K), [coat, pale] = g.children;
  coat.material.color.set(0xf2e2c4); pale.material.color.set(0xd9a877);
  g.scale.setScalar(S); return g;
}

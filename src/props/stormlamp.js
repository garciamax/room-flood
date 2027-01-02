// A storm lantern that hangs by its handle and swings with the ship. It lights a whole hold, wherever it drifts.
import * as THREE from 'three';

export default { model: 'Lantern_01', mass: 1.2, rel: 0.62, low: 0.6, loop: [0, 0.142, 0], finish };

function finish(m) {
  const glow = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff9a3c, emissiveIntensity: 34 });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), glow);
  flame.scale.y = 1.8; flame.position.y = 0.097;
  const light = new THREE.PointLight(0xffa04a, 9, 0, 2); light.position.y = 0.1;
  m.add(flame, light);
}

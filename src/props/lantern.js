import * as THREE from 'three';

export default { model: 'Lantern_01', mass: 1.2, rel: 0.62, low: 0.6, finish };

// It carries its own light wherever it drifts.
function finish(m) {
  const glow = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff9a3c, emissiveIntensity: 30 });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), glow);
  flame.scale.y = 1.7; flame.position.y = 0.095;
  const light = new THREE.PointLight(0xffa552, 2.2, 6, 2); light.position.y = 0.12;
  m.add(flame, light);
}

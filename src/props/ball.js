export default {
  model: 'football', mass: 0.45, rel: 0.08, shape: 'ball',
  finish: (m) => m.getObjectByName('football_deflated')?.removeFromParent(),
};

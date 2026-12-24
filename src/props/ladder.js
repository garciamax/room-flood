export default {
  model: 'wooden_ladder', mass: 8, rel: 0.5,
  parts: [
    [0, 0.6, 0, 0.1, 0.03, 0.17],
    ...[0, 1, 2, 3].flatMap((i) => [1, -1].map((s) => [s * (0.12 + i * 0.1), 0.45 - i * 0.33, 0, 0.05, 0.17, 0.2 + i * 0.012])),
  ],
};

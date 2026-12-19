export function particleRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function spiralPoint(index: number, random: () => number, spread: number, arms: number) {
  const radius = Math.pow(random(), 0.82) * spread;
  const angle = (index % arms) * 2 * Math.PI / arms
    + radius * 5.2 / spread
    + (random() - 0.5) * (index % 8 === 0 ? 5.4 : 0.85);
  const scatter = (0.19 + radius * 0.13) * (random() - 0.5);

  return {
    radius,
    x: Math.cos(angle) * (radius + scatter),
    y: (random() - 0.5) * (0.46 - 0.26 * radius / spread),
    z: Math.sin(angle) * (radius + scatter),
  };
}

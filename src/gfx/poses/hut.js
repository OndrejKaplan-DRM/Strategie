// Pohyb strojů Hutě. Kosti a jejich klidové polohy určuje model z Blenderu, tady je jen pohyb.
const { sin, cos, abs, max, min, exp, PI } = Math;
const lerp = (a, b, k) => a + (b - a) * k, sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Zákluz: rychle dozadu, pomalu zpět. */
const zakluz = (k) => (k < 0 ? 0 : k < 0.06 ? k / 0.06 : exp(-(k - 0.06) * 6));

export const HUT_P = {
  houfnice: {
    baked: true, muzzle: [15, 0, 0, 1.2],
    pose(P, a) {
      const r = zakluz(a.k), t = a.T, v = a.v, s = a.set; P.j(0, sin(a.w * 0.9) * 0.012 * v - r * 0.045 * s - r * 0.09 * (1 - s), 0, sin(a.w * 0.63) * 0.016 * v, 1, 0, (1 - v) * sin(t * 38) * 0.0022 + sin(a.w * 1.7) * 0.006 * v, 0);
      for (let i = 1; i <= 5; i++) { const y = sin(a.w * 1.3 + i * 1.7) * 0.012 * v; P.j(i, a.w * 1.8, 0, 0, 1, 0, y, 0); P.j(i + 5, a.w * 1.8, 0, 0, 1, 0, y, 0); }
      const d = lerp(1.2, -0.42, smooth(0.05, 0.9, s)); P.j(11, d, -0.16 * s, 0); P.j(12, d, 0.16 * s, 0);
      P.j(13, 0, (1 - s) * sin(t * 0.21) * 0.1, 0); P.j(14, lerp(-0.07, -0.66, smooth(0.35, 1, s)) - r * 0.03, 0, 0); P.j(15, 0, 0, 0, 1, 0, 0, -0.27 * r);
    },
  },
};

// Krajina: jantarovník, pramen, skály, kosti, fulgurity, kameny útesů.
import { Builder } from '../dsl.js';
import { hash2 } from '../../core/math.js';

const S = Math.sin, C = Math.cos, PI = Math.PI, H = (a, b = 0) => hash2(a * 31 + 7, b * 11 + 2, 77);
const rockM = (m, h = '#8d8078') => m.col(h, 0.05).mat({ e: 0, g: 0.2, t: 0, d: 2 });
/** Hranatý balvan. */
export const boulder = (m, r, h, seed, n = 7) => { const p = []; for (let i = 0; i <= 4; i++) { const t = i / 4; p.push([r * [1, 1.08, 0.92, 0.6, 0][i], h * [-0.15, 0.2, 0.58, 0.9, 1][i]]); } m.lathe(p, n, { fn: (a, t, q, y) => { const k = 0.76 + 0.44 * H(Math.round(a * 5) + seed * 7, Math.round(t * 4)); return [q * k, y * (0.82 + 0.36 * H(Math.round(a * 5) + 3, seed)) ]; }, tint: (t, u) => 0.72 + 0.32 * t + 0.22 * H(Math.floor(u * n), seed + Math.floor(t * 4)) }); };
const amber = (m, e = 0.72) => m.col('#ff9a1e', 0.08).mat({ e, g: 1, t: 0, d: 3 });

export const PROPS = {
  jantar: {
    build() {
      const m = new Builder(121); m.joint(0, -1); m.col('#4a3226', 0.08).mat({ e: 0, g: 0.25, t: 0, d: 2 }); for (let i = 0; i < 5; i++) { const a = i * 1.26, b = a + 0.9; m.tube([[S(a) * 0.62, -0.05, C(a) * 0.62], [S(a) * 0.4, 0.18, C(a) * 0.4], [S(b) * 0.16, 0.5, C(b) * 0.16], [S(b + 0.8) * 0.2, 0.92, C(b + 0.8) * 0.2], [S(b + 1.3) * 0.4, 1.2 + H(i) * 0.3, C(b + 1.3) * 0.4]], (t) => 0.105 * (1 - t * 0.62), 6, { tint: (t) => 0.7 + 0.5 * t }); }
      m.joint(1, 0); amber(m, 0.55).at([0, 0.42, 0], () => m.lathe([[0, -0.42], [0.3, -0.36], [0.27, -0.05], [0.2, 0.25], [0.1, 0.42], [0, 0.46]], 8, { fn: (a, t, r, y) => [r * (0.85 + 0.35 * S(a * 3 + t * 4)), y] })); m.joint(2, 0); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.2 + 0.3 * H(i, 4), y = 0.55 + 0.75 * H(i, 6); amber(m, 0.85).at([S(a) * r, y, C(a) * r], [H(i) - 0.5, a, H(i, 2) - 0.5], () => m.gem(5, 0.075 + 0.06 * H(i, 1), 0.09, 0.13 + 0.1 * H(i, 3))); } return m;
    },
    pose(P, a) { const k = a.hp; P.j(0, 0, 0, 0, 0.72 + 0.28 * k); P.j(1, 0, 0, 0, 0.35 + 0.65 * Math.sqrt(k)); P.j(2, 0, 0, 0, k < 0.04 ? 0.001 : 0.45 + 0.55 * k); },
  },
  pramen: {
    build() { const m = new Builder(122); m.joint(0, -1); for (let i = 0; i < 10; i++) { const a = (i * PI) / 5 + H(i) * 0.3; m.at([S(a) * 1.08, 0, C(a) * 1.08], [0, a, 0], () => { rockM(m, '#6f7a80'); boulder(m, 0.27 + H(i, 1) * 0.12, 0.34 + H(i, 2) * 0.4, i, 6); }); } m.col('#123c48').mat({ e: 0.12, g: 1, t: 0, d: 0 }).at([0, 0.02, 0], () => m.cyl(1.02, 1.02, 0.08, 14, 0)); m.joint(1, 0, [0, 0.12, 0]); m.col('#8ff0ff').mat({ e: 0.75, g: 1, t: 0, d: 0 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.15 + 0.68 * Math.sqrt(H(i, 9)); m.at([S(a) * r, 0, C(a) * r], () => m.ball(0.04 + 0.05 * H(i, 3), 5, { y0: 0 })); } return m; },
    pose(P, a) { P.j(0); P.j(1, 0, 0, 0, 1, 0, 0, 0, 0.5 + a.hp * 1.6); },
  },
  skala: { build() { const m = new Builder(123); rockM(m); boulder(m, 0.95, 1.7, 1, 9); m.at([0.75, 0, 0.35], () => boulder(m, 0.5, 0.8, 2, 7)); m.at([-0.7, 0, 0.5], () => boulder(m, 0.42, 0.55, 3, 7)); m.at([-0.35, 0, -0.75], () => boulder(m, 0.55, 1.05, 4, 7)); return m; } },
  fulgurit: { build() { const m = new Builder(124); const f = (h, r, sd, x, z) => m.at([x, -0.1, z], () => { const p = []; let a = 0, b = 0; for (let i = 0; i <= 8; i++) { const t = i / 8; a += (H(i, sd) - 0.5) * 0.34 * h * 0.3; b += (H(i, sd + 9) - 0.5) * 0.34 * h * 0.3; p.push([a, h * t, b]); } m.col('#4e4a66', 0.06).mat({ e: 0.08, g: 0.9, t: 0, d: 3 }).tube(p, (t) => r * (1 - t * 0.72) * (0.8 + 0.4 * H(Math.round(t * 8), sd)), 6, { smooth: false, capGlow: 0.8, glow: (t) => (t > 0.75 ? 0.35 : 0) }); for (let q = 3; q < 7; q += 2) m.at(p[q], [0.6 + H(q, sd) * 0.5, H(q, sd + 2) * 6, 0], () => m.tube([[0, 0, 0], [0.05, h * 0.12, 0.04], [0, h * 0.24, 0.1]], (t) => r * 0.42 * (1 - t * 0.8), 5, { smooth: false, glow: (t) => (t > 0.6 ? 0.5 : 0) })); }); f(4.1, 0.34, 1, 0, 0); f(2.6, 0.24, 5, 0.6, 0.3); f(1.8, 0.2, 8, -0.5, 0.42); f(1.3, 0.17, 11, 0.12, -0.6); rockM(m, '#6a6478'); m.at([0.3, 0, 0.75], () => boulder(m, 0.35, 0.4, 5, 6)); m.at([-0.62, 0, -0.25], () => boulder(m, 0.4, 0.5, 6, 6)); return m; } },
  kost: { build() { const m = new Builder(125); const bone = () => m.col('#d8c9b2', 0.05).mat({ e: 0, g: 0.35, t: 0, d: 2 }); bone(); m.at([0, 0.35, 0], () => m.lathe([[0, -0.55], [0.42, -0.4], [0.62, 0], [0.55, 0.35], [0.3, 0.6], [0, 0.66]], 11, { smooth: true, fn: (a, t, r, y) => [r * (1 + 0.5 * Math.max(0, C(a))), y] })); m.col('#1d1518').mat({ e: 0, g: 0.1, t: 0, d: 0 }).mir(() => m.at([0.36, 0.5, 0.62], () => m.ball(0.2, 8))); bone(); m.mir(() => { m.tube([[0.4, 0.8, -0.1], [0.85, 1.35, -0.3], [0.95, 1.75, -0.05], [0.8, 1.95, 0.25]], (t) => 0.13 * (1 - t * 0.85), 6); m.at([0.18, 0.02, 1.05], [0.5, 0, 0], () => m.gem(5, 0.07, 0.08, 0.22)); }); for (let i = 0; i < 4; i++) m.at([0.1 * i, 0.12, -0.75 - i * 0.34], [0, 0.2 * i, 0.2], () => m.box(0.34 - i * 0.04, 0.24, 0.2, 0.06)); return m; } },
  zebro: { build() { const m = new Builder(126); m.col('#d3c3aa', 0.04).mat({ e: 0, g: 0.3, t: 0, d: 2 }); const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = t * 2.1; p.push([S(a) * 2.6 - 0.2, -0.3 + 5.2 * S(t * PI * 0.62), 0.3 * S(t * 2)]); } m.tube(p, (t) => 0.42 * (1 - t * 0.76), 8, { flat: 0.7, tint: (t) => 0.78 + 0.3 * t }); rockM(m); for (let i = 0; i < 4; i++) m.at([S(i * 1.7) * 0.55, 0, C(i * 1.7) * 0.55], () => boulder(m, 0.32, 0.4, i + 20, 6)); return m; } },
  kamen1: { build() { const m = new Builder(127); rockM(m); boulder(m, 0.62, 1.0, 11, 7); return m; } },
  kamen2: { build() { const m = new Builder(128); rockM(m); boulder(m, 0.5, 0.55, 14, 6); m.at([0.45, 0, 0.2], () => boulder(m, 0.28, 0.3, 15, 6)); return m; } },
  kamen3: { build() { const m = new Builder(129); rockM(m); boulder(m, 0.45, 1.45, 17, 6); m.at([-0.3, 0, 0.25], () => boulder(m, 0.3, 0.75, 18, 6)); return m; } },
};

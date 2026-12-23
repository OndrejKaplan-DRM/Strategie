// Pohyb strojů Hutě. Kosti a jejich klidové polohy určuje model z Blenderu, tady je jen pohyb.
import { sin, cos, abs, max, exp, PI, lerp, sat, smooth, zakluz, uder, chuze2, draha, nohaB, svetla } from './kroky.js';

const kola = (P, B, a, n, k, ot, y = 0.012) => {
  for (let i = 0; i < n; i++) {
    const d = sin(a.w * 1.3 + i * 1.7) * y * a.v;
    P.j(B['k' + i], a.w * k * ot, 0, 0, 1, 0, d, 0);
    P.j(B['l' + i], a.w * k * ot, 0, 0, 1, 0, d, 0);
  }
};
const motor = (a) => sin(a.T * 41 + a.s * 9) * 0.0022; // chvění běžícího motoru
const NY = { p: ['stehP', 'holP'], l: ['stehL', 'holL'] },
  nohy = (B) => ({ p: NY.p.map((k) => B[k]), l: NY.l.map((k) => B[k]) });

export const HUT_P = {
  nytar: {
    baked: true,
    muzzle: ['ruce', -0.03, -0.11, 0.7],
    pose(P, a, v_, B) {
      const v = a.v,
        w = a.w,
        r = zakluz(a.k, 9),
        t = a.T,
        dy = sin(t * 1.7 + a.s * 9) * 0.006 * (1 - v);
      P.j(B.panev, 0.06 * v, sin(w) * 0.1 * v, 0, 1, sin(w) * 0.012 * v, -0.055 * v + abs(cos(w)) * 0.03 * v + dy, 0);
      const N = nohy(B);
      chuze2(P, a, { ...N, L1: 0.235, L2: 0.245, H: 0.478, S: 0.27, lift: 0.13, drop: 0.05, out: 0.06 });
      P.j(B.trup, 0.1 * v - r * 0.05, -sin(w) * 0.16 * v + sin(t * 0.5 + a.s * 7) * 0.05 * (1 - v), sin(w) * 0.03 * v);
      P.j(B.hlava, -0.08 * v, sin(t * 0.7 + a.s * 11) * 0.3 * (1 - v), 0);
      const c = a.k < 0 ? v : 0;
      P.j(B.ruce, c * 0.42 + sin(w * 2) * 0.05 * v - r * 0.07 - 0.03, -0.1 * c, 0, 1, 0, 0, -0.085 * r);
    },
  },
  topic: {
    baked: true,
    muzzle: ['ruce', -0.1, -0.2, 0.86],
    pose(P, a, v_, B) {
      const v = a.v,
        w = a.w,
        t = a.T,
        f = a.k >= 0 && a.k < 0.75 ? 1 : 0,
        q = f * sin(t * 53) * 0.012;
      P.j(
        B.panev,
        0.05 * v,
        sin(w) * 0.08 * v,
        sin(w) * 0.035 * v,
        1,
        sin(w) * 0.02 * v,
        -0.05 * v + abs(cos(w)) * 0.03 * v,
        0
      );
      chuze2(P, a, { ...nohy(B), L1: 0.23, L2: 0.245, H: 0.472, S: 0.25, lift: 0.11, drop: 0.045, out: 0.12 });
      P.j(B.trup, 0.07 * v + f * 0.1, -sin(w) * 0.12 * v + f * sin(a.k * 9) * 0.16, 0);
      P.j(B.hlava, f * 0.06, sin(t * 0.6 + a.s * 8) * 0.25 * (1 - v) * (1 - f), 0);
      P.j(B.ruce, (1 - f) * 0.24 * v - f * 0.12 + q, f * sin(a.k * 9 + 1) * 0.1, 0, 1, 0, 0, -f * 0.03 + q);
    },
  },
  kovar: {
    baked: true,
    pose(P, a, v_, B) {
      const v = a.v,
        w = a.w,
        t = a.T,
        k = a.work,
        h = k ? (t * 7.4) % 1 : 0,
        r = k ? exp(-h * 7) : 0,
        u = uder(a.k);
      P.j(
        B.panev,
        0,
        sin(w) * 0.07 * v,
        sin(w) * 0.045 * v,
        1,
        sin(w) * 0.025 * v,
        -0.04 * v - k * 0.03 + motor(a) + abs(cos(w)) * 0.025 * v,
        0
      );
      chuze2(P, a, { ...nohy(B), L1: 0.19, L2: 0.205, H: 0.392 - k * 0.03, S: 0.22, lift: 0.1, drop: 0.04, out: 0.1 });
      P.j(
        B.trup,
        0.04 * v + k * 0.12 - r * 0.02,
        -sin(w) * 0.07 * v + (k ? sin(t * 0.8) * 0.1 : sin(t * 0.35 + a.s * 9) * 0.12 * (1 - v)),
        0
      );
      const c = a.carry ? 1 : 0;
      P.j(B.naklad, 0, 0, 0, c || 0.001, 0, (1 - c) * -0.1, 0);
      P.j(B.ramP, lerp(-0.12 + sin(w) * 0.12 * v, 0.1, k) - u * 0.5, 0, 0);
      P.j(B.predP, lerp(0.35, 0.5, k) + u * 0.3, 0.1 * k, 0);
      P.j(B.buchar, 0, 0, 0, 1, 0, 0, k ? -0.05 + 0.1 * (h < 0.12 ? h / 0.12 : 1 - h) : 0);
      P.j(B.ramL, -0.1 - sin(w) * 0.12 * v - k * 0.25 + k * sin(t * 1.9) * 0.12, 0, 0);
      P.j(B.predL, 0.3 + k * (0.3 + sin(t * 1.9 + 1) * 0.2), k * 0.2, 0);
    },
  },
  beran: {
    baked: true,
    pose(P, a, v_, B) {
      const v = a.v,
        u = uder(a.k, 0.26, 0.36),
        g = a.chg,
        r = u > 0 ? u : 0;
      P.j(
        B.telo,
        sin(a.w * 1.1) * 0.012 * v + (g ? -0.035 : 0) + r * 0.05,
        0,
        sin(a.w * 0.7) * 0.018 * v,
        1,
        0,
        motor(a) * 1.4 + sin(a.w * 2.1) * 0.008 * v,
        g ? sin(a.T * 60) * 0.004 : 0
      );
      P.j(
        B.beran,
        g ? 0.1 : -0.03 * v,
        0,
        0,
        1,
        0,
        g ? -0.04 : sin(a.w * 1.1) * 0.006 * v,
        u < 0 ? u * 0.22 : u * 0.34
      );
      kola(P, B, a, 3, 1, 1.05, 0.02);
    },
  },
  houfnice: {
    baked: true,
    muzzle: ['hlaven', 0, 0, 1.2],
    pose(P, a, v_, B) {
      const r = zakluz(a.k),
        t = a.T,
        v = a.v,
        s = a.set;
      P.j(
        B.telo,
        sin(a.w * 0.9) * 0.012 * v - r * 0.045 * s - r * 0.09 * (1 - s),
        0,
        sin(a.w * 0.63) * 0.016 * v,
        1,
        0,
        (1 - v) * motor(a) + sin(a.w * 1.7) * 0.006 * v,
        0
      );
      kola(P, B, a, 5, 1.8, 1);
      const d = lerp(1.2, -0.42, smooth(0.05, 0.9, s));
      P.j(B.rP, d, -0.16 * s, 0);
      P.j(B.rL, d, 0.16 * s, 0);
      P.j(B.vez, 0, (1 - s) * sin(t * 0.21) * 0.1, 0);
      P.j(B.kanon, lerp(-0.07, -0.66, smooth(0.35, 1, s)) - r * 0.03, 0, 0);
      P.j(B.hlaven, 0, 0, 0, 1, 0, 0, -0.27 * r);
    },
  },
  magnet: {
    baked: true,
    muzzle: ['disk', 0, -0.32, 0],
    pose(P, a, v_, B) {
      const g = a.cast,
        v = a.v,
        t = a.T;
      P.j(B.telo, sin(a.w) * 0.01 * v, 0, sin(a.w * 0.7) * 0.014 * v, 1, 0, motor(a) + g * sin(t * 90) * 0.003, 0);
      P.j(B.vez, 0, (1 - g) * sin(t * 0.3 + a.s * 6) * 0.5 * (1 - v * 0.8), 0);
      const e = -0.16 - g * 0.34 + sin(t * 0.45 + a.s * 3) * 0.05;
      P.j(B.ramen, e, 0, 0);
      P.j(B.disk, -e + sin(t * 1.9 + a.s) * 0.07 * (1 + v) - g * 0.5, 0, sin(t * 1.5) * 0.06 * (1 + v));
      kola(P, B, a, 3, 1, 1.5, 0.018);
    },
  },
  vzducholod: {
    baked: true,
    muzzle: ['telo', 0, -0.62, 0],
    pose(P, a, v_, B) {
      const t = a.T,
        r = zakluz(a.k, 4);
      P.j(
        B.telo,
        sin(t * 0.55 + a.s * 5) * 0.02 + a.v * 0.035 - r * 0.02,
        0,
        sin(t * 0.42 + a.s * 8) * 0.03,
        1,
        0,
        sin(t * 0.8 + a.s * 6) * 0.05 + r * 0.05,
        0
      );
      for (const n of ['0L', '0P', '1L', '1P']) {
        const k = n[1] === 'L' ? 1 : -1;
        P.j(B['mot' + n], 0, 0, sin(t * 0.5) * 0.02 * k);
        P.j(B['vrt' + n], 0, 0, t * 23 * k);
      }
    },
  },
  dural: {
    baked: true,
    mer: 1.12, // osm míst uvnitř musí být vidět i na velikosti
    pose(P, a, v_, B) {
      const t = a.T,
        o = a.otev || 0;
      P.j(
        B.telo,
        sin(t * 0.6 + a.s * 5) * 0.018 + a.v * 0.1 * (1 - o),
        0,
        sin(t * 0.47 + a.s * 8) * 0.025,
        1,
        0,
        sin(t * 0.9 + a.s * 6) * 0.04 * (1 - o),
        0
      );
      P.j(B.rampa, -1.35 * o, 0, 0);
      for (let i = 0; i < 4; i++) {
        const k = i % 2 ? -1 : 1;
        // motory se za letu skloní dopředu, při dosedání mírně dozadu; velké listy se točí pomalu, aby bylo vidět, jak jsou mohutné
        P.j(B['mot' + i], a.v * 0.2 - o * 0.06 + sin(t * 0.8 + i) * 0.015, 0, sin(t * 0.5 + i * 2) * 0.015 * k);
        P.j(B['vrt' + i], 0, t * 15 * (i === 0 || i === 3 ? 1 : -1) + i * 0.4, 0);
      }
      svetla(P, B, a);
    },
  },
  vyhen: {
    baked: true,
    muzzle: ['panev', 0, 0.1, 0.3],
    pose(P, a, v_, B) {
      const v = a.v,
        w = a.w,
        t = a.T,
        k = a.k,
        h =
          k < 0
            ? 0
            : k < 0.24
              ? -smooth(0, 0.24, k)
              : k < 0.36
                ? -1 + 2.3 * smooth(0.24, 0.36, k)
                : 1.3 * (1 - smooth(0.36, 1, k)),
        c = a.cast,
        by = sin(w * 2) * 0.03 * v + sin(t * 1.1 + a.s * 4) * 0.012;
      P.j(B.telo, sin(w * 2 + 0.6) * 0.012 * v - h * 0.03, 0, sin(w) * 0.03 * v, 1, 0, by, 0);
      for (let i = 0; i < 4; i++) {
        const x = i < 2 ? 1 : -1,
          z = i % 2 ? -1 : 1,
          ps = atan(x * 0.56, z * 0.5),
          d = draha(w + (i === 0 || i === 3 ? 0 : PI), 0.36 * v, 0.34 * v, 0.62);
        nohaB(P, [B['st' + i], B['ho' + i], B['ch' + i]], ps, 0.68, 0.2, 0.68, -0.86, d.z, d.y, by);
      }
      P.j(B.ramP, -0.15 - h * 0.75 - c * 0.5 + sin(t * 0.9) * 0.02, 0, 0);
      P.j(B.panev, 0.15 + h * 0.75 + c * 0.5 + (h > 0 ? h * 1.5 : 0) + c * 1.7, 0, 0);
      P.j(B.ramL, -0.1 + sin(t * 0.7 + 1) * 0.05 + sin(w) * 0.05 * v, 0, 0);
      P.j(B.klest, 0.1, 0, sin(t * 0.8) * 0.1);
    },
  },
  pec: {
    baked: true,
    smoke: [
      [-0.55, 4.8, -0.23, 0.7],
      [0.15, 4.8, -0.23, 0.7],
      [-1.35, 1.6, 1.55, 0.4],
    ],
    lamp: [0.3, 1.6, 4.6],
    emi: 6,
  },
  kotelna: { baked: true, smoke: [[-0.95, 2.6, -0.95, 1]], lamp: [0, 1.0, 2.8] },
  jimka: { baked: true, smoke: [[-0.35, 2.4, -0.2, 0.5]], para: [-0.35, 2.35, -0.2], lamp: [0.9, 0.8, 2] },
  kovarna: {
    baked: true,
    smoke: [
      [1.27, 2.7, -1.35, 0.9],
      [1.27, 2.3, -0.75, 0.7],
    ],
    lamp: [-0.5, 1.4, 3.6],
  },
  valcovna: {
    baked: true,
    smoke: [
      [0.78, 3.0, -1.45, 0.9],
      [0.78, 2.6, -0.95, 0.7],
    ],
    lamp: [0.6, 1.4, 3.8],
  },
  dok: { baked: true, lamp: [0, 1.5, 3] },
  rysovna: {
    baked: true,
    smoke: [[-1.12, 2.0, -1.0, 0.4]],
    lamp: [-0.3, 1.4, 2.8],
    pose(P, a, v_, B) {
      P.j(B.telo);
      P.j(B.parab, 0, a.T * 0.35 * (a.prod ? 1.6 : 1), 0);
    },
  },
  brzda: {
    baked: true,
    smoke: [
      [1.35, 5.2, -0.4, 1.2],
      [-1.35, 5.2, 0.4, 1.2],
    ],
    lamp: [0, 3.4, 9, 1.4, 0.7, 0.3],
    pose(P, a, v_, B) {
      P.j(B.telo, 0, 0, 0, 1, 0, sin(a.T * 31) * 0.004, 0);
      P.j(B.kolo, (a.lock ? 0 : a.T * 0.5) + sin(a.T * 23) * 0.006, 0, 0);
    },
  },
  baterie: {
    baked: true,
    muzzle: ['hlL', 0.03, 0.03, 0.9],
    muzzle2: 'hlP',
    lamp: [0, 0.8, 2],
    pose(P, a, v_, B) {
      const r = zakluz(a.k, 9),
        t = a.T;
      P.j(B.telo);
      P.j(B.vez, 0, a.lock ? a.aim : a.aim + sin(t * 0.4) * 0.5, 0);
      P.j(B.hlL, -0.04 + sin(t * 0.6) * 0.03, 0, 0, 1, 0, 0, a.alt ? 0 : -0.12 * r);
      P.j(B.hlP, -0.04 + sin(t * 0.6) * 0.03, 0, 0, 1, 0, 0, a.alt ? -0.12 * r : 0);
    },
  },
  kasemata: {
    baked: true,
    lamp: [0, 0.9, 3.2],
    emi: 6,
    emiDen: 1,
    pose(P, a, v_, B) {
      P.j(B.telo);
      svetla(P, B, a, 4);
    },
  },
};
function atan(x, z) {
  return Math.atan2(x, z);
}
void max;
void cos;
void sat;

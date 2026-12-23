// Pohyb Chóru: vznášení, prstence, čepele. Pohyby jsou přesné a znějí spolu.
import { sin, cos, abs, max, PI, lerp, sat, smooth, zakluz, uder, draha, nohaB, svetla } from './kroky.js';

const plast = (P, B, a, n, m = 0.1) => {
  for (let i = 0; i < n; i++) {
    const q = (i / n) * 2 * PI + PI / n,
      f = a.T * 1.3 + i * 1.1;
    P.j(
      B['s' + i],
      a.v * 0.34 + sin(f) * m * 0.5 - cos(q) * (0.06 + a.cast * 0.16),
      0,
      sin(q) * (0.06 + a.cast * 0.16) + cos(f) * m * 0.3
    );
  }
};

export const CHOR_P = {
  stripek: {
    baked: true,
    muzzle: ['telo', 0, -0.1, 0.4],
    pose(P, a, v_, B) {
      const t = a.T,
        k = a.work,
        c = a.carry ? 1 : 0;
      P.j(B.telo, 0.16 * a.v + k * 0.14, 0, sin(t * 1.1 + a.s * 5) * 0.05, 1, 0, sin(t * 1.7 + a.s * 6) * 0.04, 0);
      P.j(B.prst, sin(t * 0.9) * 0.12, t * (1.1 + k * 3), 0);
      for (const [n, s] of [
        ['ramL', 1],
        ['ramP', -1],
      ])
        P.j(B[n], k * sin(t * 6 + s) * 0.12 - c * 0.15, s * (-0.12 * k), s * (0.1 - k * 0.12));
      P.j(B.naklad, 0, t * 0.7, 0, c || 0.001);
    },
  },
  tenor: {
    baked: true,
    pose(P, a, v_, B) {
      const v = a.v,
        w = a.w,
        t = a.T,
        k = a.k,
        by = -0.05 * v + abs(cos(w)) * 0.045 * v + sin(t * 1.4 + a.s * 7) * 0.008 * (1 - v),
        u = uder(k, 0.22, 0.38),
        al = a.alt ? 1 : -1;
      P.j(B.panev, 0.08 * v, sin(w) * 0.1 * v, 0, 1, 0, by, 0);
      for (const [q, f] of [
        ['P', 0],
        ['L', PI],
      ]) {
        const d = draha(w + f, 0.3 * v, 0.2 * v, 0.52);
        nohaB(P, [B['steh' + q], B['hol' + q], B['nart' + q]], 0, 0.13, -0.3, 0.0001, -0.57, d.z, d.y, by);
      }
      P.j(B.trup, 0.14 * v + max(0, u) * 0.16, -sin(w) * 0.14 * v + al * u * 0.55, 0);
      P.j(B.hlava, -0.1 * v, sin(t * 0.6 + a.s * 9) * 0.25 * (1 - v) - al * u * 0.3, 0);
      for (const [q, s] of [
        ['P', -1],
        ['L', 1],
      ]) {
        const m = k >= 0 ? (al === s ? u : u * 0.35) : 0;
        P.j(
          B['ram' + q],
          0.5 * v + sin(w + (s > 0 ? 0 : PI)) * 0.2 * v - m * 0.9,
          s * (0.08 - m * 0.5),
          s * (0.16 + sat(-m) * 0.4)
        );
        P.j(B['cep' + q], lerp(0.12, 0.35, v) - m * 0.7, s * -m * 0.35, 0);
      }
    },
  },
  sopran: {
    baked: true,
    muzzle: ['zbran', 0, 0, 0.78],
    pose(P, a, v_, B) {
      const t = a.T,
        v = a.v,
        r = zakluz(a.k, 5);
      P.j(
        B.telo,
        0.13 * v - r * 0.06,
        0,
        sin(t * 0.9 + a.s * 6) * 0.03,
        1,
        0,
        sin(t * 1.4 + a.s * 7) * 0.045,
        -r * 0.04
      );
      plast(P, B, a, 6);
      P.j(B.hlava, -0.08 * v, sin(t * 0.55 + a.s * 8) * 0.22 * (1 - v), 0);
      P.j(B.zbran, 0.1 * v - 0.04 - r * 0.05, 0, 0, 1, 0, 0, -0.09 * r);
    },
  },
  fuga: {
    baked: true,
    pose(P, a, v_, B) {
      const t = a.T,
        v = a.v,
        u = uder(a.k, 0.16, 0.36),
        g = a.k >= 0 ? max(0, u) : 0;
      P.j(B.telo, 0.05 * v - g * 0.05, 0, sin(t * 1.3 + a.s * 6) * 0.05, 1, 0, sin(t * 2 + a.s * 7) * 0.03, g * 0.24);
      for (const [n, s] of [
        ['cepL', 1],
        ['cepP', -1],
      ])
        P.j(B[n], 0, s * (0.1 - u * 0.75 + sin(t * 1.2 + s) * 0.05), s * sin(t * 1.6) * 0.05);
      const X = [0.2, -0.2, 0];
      for (let i = 0; i < 3; i++) {
        const l = 0.35 * (i + 1),
          k2 = a.k < 0 ? 0 : max(0, uder(a.k - 0.1 * (i + 1), 0.16, 0.36));
        P.j(
          B['h' + i],
          0,
          sin(t * 1.3 - l) * 0.12 * (i === 1 ? -1 : 1),
          sin(t * 1.7 - l) * 0.14,
          1,
          sin(t * 1.1 - l * 2) * 0.03 - X[i] * k2 * 0.7,
          sin(t * 2 - l * 2) * 0.035,
          k2 * 0.42 - v * 0.05 * (i + 1)
        );
      }
    },
  },
  kanon: {
    baked: true,
    muzzle: ['hlaven', 0, 0, 1.0],
    pose(P, a, v_, B) {
      const t = a.T,
        v = a.v,
        w = a.w,
        k = a.k,
        by = abs(sin(w)) * 0.02 * v + sin(t * 1.1 + a.s * 4) * 0.012,
        r = zakluz(k, 3);
      P.j(B.telo, 0, 0, sin(w) * 0.02 * v, 1, 0, by, -0.03 * r);
      const A = [0.75, 2.4, -0.75, -2.4];
      for (let i = 0; i < 4; i++) {
        const d = draha(w * 1.1 + (i === 0 || i === 3 ? 0 : PI), 0.2 * v, 0.16 * v, 0.6);
        nohaB(P, [B[`n${i}a`], B[`n${i}b`]], A[i], 0.3, 0.17, 0.46, -0.38, d.z, d.y, by);
      }
      P.j(B.vez, 0, sin(t * 0.4 + a.s * 5) * 0.12 * (1 - v) * (k < 0 ? 1 : 0), 0);
      P.j(B.hlaven, -0.04 - r * 0.05, 0, 0, 1, 0, 0, -0.12 * r);
      for (let i = 0; i < 3; i++) {
        const q = k < 0 ? 0 : max(0, 1 - abs(k - 0.12 - i * 0.2) / 0.12);
        P.j(B['r' + i], 0, 0, t * (0.5 + 0.25 * i) * (i % 2 ? -1 : 1) + q * 0.6, 1 + q * 0.12, 0, 0, -q * 0.05);
      }
    },
  },
  flazolet: {
    baked: true,
    muzzle: ['telo', 0, 0, 0.82],
    pose(P, a, v_, B) {
      const t = a.T,
        q = sin(t * 1.7 + a.s * 6);
      P.j(B.telo, 0.02 * q - zakluz(a.k) * 0.04, 0, 0);
      P.j(B.krL, 0, 0, 0.05 + q * 0.04 + a.v * 0.05);
      P.j(B.krP, 0, 0, -0.05 - q * 0.04 - a.v * 0.05);
    },
  },
  tesseract: {
    baked: true,
    pose(P, a, v_, B) {
      const t = a.T,
        o = a.otev || 0;
      P.j(
        B.telo,
        a.v * 0.12 * (1 - o),
        sin(t * 0.3 + a.s * 6) * 0.09,
        sin(t * 0.41 + a.s) * 0.035,
        1,
        0,
        sin(t * 0.9 + a.s * 7) * 0.045,
        0
      );
      P.j(B.jadro, t * 0.5, t * 0.8, t * 0.31, 1 + 0.03 * sin(t * 3) - o * 0.3);
      svetla(P, B, a);
    },
  },
  kantor: {
    baked: true,
    muzzle: ['ruka', -0.02, 0.52, 0.32],
    pose(P, a, v_, B) {
      const t = a.T,
        v = a.v,
        c = a.cast;
      P.j(
        B.telo,
        0.1 * v - c * 0.06,
        0,
        sin(t * 0.8 + a.s * 6) * 0.025,
        1,
        0,
        sin(t * 1.2 + a.s * 7) * 0.045 + c * 0.1,
        0
      );
      plast(P, B, a, 8, 0.12);
      P.j(B.hlava, -0.06 * v - c * 0.14, sin(t * 0.5 + a.s * 8) * 0.2 * (1 - v), 0);
      P.j(B.kruh, sin(t * 0.6) * 0.05, 0, t * (0.25 + c * 2.4), 1 + c * 0.14);
      P.j(B.ruka, -c * 1.0 + sin(t * 1.1) * 0.05, 0.1 * c, -c * 0.2, 1, 0, c * 0.05, 0);
      P.j(B.rukaL, -c * 1.1 + sin(t * 1.3 + 1) * 0.09, 0, c * 0.4);
    },
  },
  requiem: {
    baked: true,
    muzzle: ['v0', 0, 0.24, 0],
    pose(P, a, v_, B) {
      const t = a.T,
        c = a.cast,
        r = zakluz(a.k, 5);
      P.j(
        B.telo,
        sin(t * 0.5 + a.s * 5) * 0.02 + a.v * 0.03 - c * 0.05,
        0,
        sin(t * 0.4 + a.s * 6) * 0.025,
        1,
        0,
        sin(t * 0.7 + a.s * 7) * 0.06,
        0
      );
      for (let i = 0; i < 4; i++) P.j(B['v' + i], 0, t * (0.8 + i * 0.1) * (i % 2 ? -1 : 1), 0, 1 + 0.1 * r);
      P.j(B.prst, sin(t * 0.45) * 0.05, t * 0.12 + c * t * 0.8, sin(t * 0.37) * 0.05);
    },
  },
  klenba: {
    baked: true,
    lamp: [0, 1.7, 5, 0.42, 0.6, 0.72],
    pose(P, a, v_, B) {
      P.j(B.telo);
      P.j(B.srdce, 0, a.T * (0.5 + a.prod * 0.9), 0, 1, 0, sin(a.T * 0.9) * 0.08, 0);
    },
  },
  majak: {
    baked: true,
    lamp: [0, 3.1, 7.5, 0.95, 1.0, 0.95],
    pose(P, a, v_, B) {
      P.j(B.telo);
      P.j(B.korun, 0, a.T * 1.1, 0);
    },
  },
  kalich: {
    baked: true,
    para: [0, 1.0, 0],
    lamp: [0, 1.5, 2.4, 0.25, 0.5, 0.6],
    pose(P, a, v_, B) {
      P.j(B.telo);
      P.j(B.jadro, 0, a.T * 0.7, 0, 1, 0, sin(a.T * 1.1) * 0.06, 0);
    },
  },
  zkusebna: { baked: true, lamp: [0, 1.2, 3.8, 0.45, 0.6, 0.7] },
  kur: {
    baked: true,
    lamp: [0, 1.2, 3.8, 0.45, 0.58, 0.7],
    pose(P, a, v_, B) {
      P.j(B.telo);
      P.j(B.prst, sin(a.T * 0.6) * 0.1, a.T * (0.6 + a.prod), 0, 1, 0, sin(a.T * 0.8) * 0.07, 0);
    },
  },
  rozeta: {
    baked: true,
    lamp: [0, 2.4, 4.6, 0.5, 0.5, 0.75],
    pose(P, a, v_, B) {
      P.j(B.telo);
      P.j(B.okno, 0, 0, a.T * (0.12 + a.prod * 0.5));
    },
  },
  ladirna: {
    baked: true,
    lamp: [0, 1.6, 2.8, 0.42, 0.55, 0.65],
    pose(P, a, v_, B) {
      P.j(B.telo);
      P.j(B.kotouc, 0, a.T * (0.8 + a.prod * 6), 0);
      P.j(B.jadro, 0, -a.T * 0.9, 0, 1, 0, sin(a.T) * 0.06, 0);
    },
  },
  ladicka: {
    baked: true,
    lamp: [0, 1.4, 4.5, 0.5, 0.62, 0.7],
    pose(P, a, v_, B) {
      const c = a.cast || 0;
      P.j(B.telo, 0, 0, c * sin(a.T * 60) * 0.006);
    },
  },
  cocka: {
    baked: true,
    muzzle: ['cocka', 0, 0, 0.2],
    lamp: [0, 1.8, 2.4, 0.42, 0.55, 0.65],
    pose(P, a, v_, B) {
      const t = a.T;
      P.j(B.telo);
      P.j(B.vidlice, 0, a.lock ? a.aim : a.aim + sin(t * 0.4) * 0.6, 0);
      P.j(B.cocka, 0.12 + sin(t * 0.7) * 0.04, 0, 0, 1 + zakluz(a.k, 4) * 0.05);
    },
  },
};
void smooth;

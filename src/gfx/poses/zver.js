// Zvěř: chůze po mnoha nohách, skoky, výpad štíra a kraba, číhání v noře.
import { sin, cos, abs, max, min, PI, sat, uder, draha, nohaB } from './kroky.js';

/** Plazivý stejnonožec: dvě skupiny noh se střídají, tykadla ohmatávají zem, na místě ohryzává. */
const stinka = (o) => ({
  baked: true,
  obrys: 0.5,
  mer: o.mer,
  pose(P, a, v_, B) {
    const v = a.v,
      t = a.T,
      s = a.s * 9,
      w = a.w * o.k,
      pase = (1 - v) * sat(sin(t * 0.45 + s) * 3);
    P.j(
      B.telo,
      pase * (0.05 + sin(t * 6.5) * 0.02),
      sin(w * 0.5) * 0.05 * v + sin(t * 0.4 + s) * 0.06 * (1 - v),
      0,
      1,
      0,
      abs(sin(w)) * 0.008 * v - pase * 0.012
    );
    for (const [n, k] of [
      ['nA', 1],
      ['nB', -1],
    ])
      P.j(B[n], 0, k * sin(w) * 0.17 * v, 0, 1, 0, max(0, k * cos(w)) * 0.02 * v);
    for (const [n, k] of [
      ['tyL', 1],
      ['tyP', -1],
    ])
      P.j(B[n], 0.06 + sin(t * 1.9 + s + k) * 0.13, k * sin(t * 1.3 + s * 2 + k) * 0.2 - k * 0.25 * v, 0);
    P.j(B.zad, 0.03 + sin(t * 0.8 + s) * 0.025, -sin(w * 0.5) * 0.09 * v, 0);
  },
});
/** Kráčivé nohy do boku, L = [[z, směr]…], g = klidové koleno a chodidlo. */
function nohy(P, B, a, L, g, k, S, zdvih, by) {
  for (let i = 0; i < L.length; i++)
    for (const s of [1, -1]) {
      const d = draha(a.w * k + (i % 2 ? PI : 0) + (s < 0 ? PI : 0) + i * 0.4, S * a.v, zdvih * a.v, 0.62),
        j = s > 0 ? 'n' : 'm';
      nohaB(P, [B[j + i + 'a'], B[j + i + 'b']], s * L[i][1], g[0], g[1], g[2], g[3], d.z, d.y, by);
    }
}
const N3 = [
    [0.42, 0.95],
    [0.3, 1.45],
    [0.18, 1.95],
  ],
  N4 = [
    [0.12, 0.82],
    [0.03, 1.3],
    [-0.09, 1.78],
    [-0.2, 2.3],
  ];

export const ZVER_P = {
  ligia: stinka({ k: 2, mer: 0.92 }),
  bathynomus: stinka({ k: 1.7, mer: 0.86 }),
  talitrus: {
    baked: true,
    obrys: 0.5,
    mer: 1.02,
    pose(P, a, v_, B) {
      const v = a.v,
        t = a.T,
        s = a.s * 9,
        w = a.w,
        q = w * 0.55,
        let_ = v * abs(sin(q)), // ve skoku natáhne zadek a složí nohy
        smer = cos(q) * (sin(q) < 0 ? -1 : 1) * v;
      P.j(B.telo, -smer * 0.5, sin(t * 0.5 + s) * 0.1 * (1 - v), 0, 1, 0, sin(t * 2.1 + s) * 0.004);
      P.j(B.zad, 0.28 - let_ * 0.7 + sin(t * 1.1 + s) * 0.05, 0, 0);
      P.j(B.nA, let_ * 0.5, sin(w * 1.6) * 0.14 * v, 0, 1, 0, let_ * 0.03);
      P.j(B.nB, let_ * 0.7, -sin(w * 1.6) * 0.14 * v, 0, 1, 0, let_ * 0.03);
      for (const [n, k] of [
        ['tyL', 1],
        ['tyP', -1],
      ])
        P.j(B[n], sin(t * 2.3 + s + k) * 0.14 - let_ * 0.4, k * sin(t * 1.5 + s) * 0.2, 0);
    },
  },
  limulus: {
    baked: true,
    obrys: 0.5,
    mer: 0.8,
    pose(P, a, v_, B) {
      const v = a.v,
        t = a.T,
        s = a.s * 9,
        w = a.w * 1.1,
        pase = (1 - v) * sat(sin(t * 0.4 + s) * 3);
      P.j(
        B.telo,
        pase * (0.06 + sin(t * 4.2) * 0.02) + sin(w) * 0.02 * v,
        sin(w * 0.5) * 0.05 * v + sin(t * 0.3 + s) * 0.08 * (1 - v),
        sin(w) * 0.025 * v,
        1,
        0,
        abs(sin(w)) * 0.012 * v
      );
      P.j(B.nA, 0, sin(w) * 0.2 * v, 0, 1, 0, max(0, cos(w)) * 0.025 * v);
      P.j(B.nB, 0, -sin(w) * 0.2 * v, 0, 1, 0, max(0, -cos(w)) * 0.025 * v);
      P.j(B.zad, 0.02 + sin(t * 0.9 + s) * 0.05, sin(w * 0.5 + 1) * 0.1 * v, 0);
      P.j(B.trn, 0.05 + sin(t * 0.7 + s) * 0.09, sin(t * 0.55 + s) * 0.3 * (1 - v * 0.6) - sin(w * 0.5) * 0.12 * v, 0);
    },
  },
  mixopterus: {
    baked: true,
    obrys: 0.6,
    mer: 0.9,
    pose(P, a, v_, B) {
      const v = a.v,
        t = a.T,
        s = a.s * 7,
        w = a.w,
        u = uder(a.k, 0.36, 0.5),
        na = max(0, -u), // napřažení, pak úder
        by = abs(sin(w)) * 0.02 * v + sin(t * 1.2 + s) * 0.01 + na * 0.08;
      P.j(B.telo, -na * 0.24 + max(0, u) * 0.12, sin(w * 0.5) * 0.06 * v, 0, 1, 0, by, max(0, u) * 0.16);
      nohy(P, B, a, N3, [0.3, 0.15, 0.56, -0.28], 1.05, 0.16, 0.1, by);
      P.j(B.t1, 0.02 + na * 0.12, sin(w * 0.5 - 0.6) * 0.07 * v, 0);
      P.j(B.t2, 0.03 + na * 0.14, sin(w * 0.5 - 1.1) * 0.08 * v, 0);
      for (let i = 0; i < 5; i++)
        P.j(
          B['o' + i],
          0.05 + i * 0.015 + na * 0.26 + sin(t * 0.8 + s - i * 0.5) * 0.025,
          sin(t * 0.6 + s - i * 0.45) * 0.07 * (1 - v) + sin(w * 0.5 - 1.6 - i * 0.4) * 0.08 * v,
          0
        );
      P.j(B.trn, 0.12 + na * 0.35 + sin(t * 0.8 + s) * 0.05, 0, 0);
      for (const [n, k] of [
        ['ruL', 1],
        ['ruP', -1],
      ]) {
        const h = sin(t * 1.1 + s + k) * 0.06 + sin(w + k) * 0.06 * v;
        P.j(B[n], -na * 0.85 + max(0, u) * 0.35 + h, k * (na * 0.35 - max(0, u) * 0.4), 0);
        P.j(B[n + 'b'], -na * 0.5 + max(0, u) * 0.4 + h * 0.6, -k * max(0, u) * 0.35, 0);
      }
      for (const [n, k] of [
        ['veL', 1],
        ['veP', -1],
      ])
        P.j(B[n], 0, k * (0.1 + sin(w + k) * 0.16 * v + sin(t * 0.7 + s) * 0.05), k * sin(t * 0.9 + s) * 0.06);
    },
  },
  macrocheira: {
    baked: true,
    obrys: 0.55,
    mer: 0.9,
    pose(P, a, v_, B) {
      const v = a.v,
        t = a.T,
        s = a.s * 7,
        w = a.w,
        u = uder(a.k, 0.34, 0.48),
        na = max(0, -u),
        d = max(0, u),
        by = sin(w * 2) * 0.025 * v + sin(t * 0.8 + s) * 0.03 + na * 0.1 - d * 0.12;
      P.j(
        B.telo,
        0.04 + d * 0.16 - na * 0.12,
        sin(t * 0.35 + s) * 0.1 * (1 - v),
        sin(w) * 0.03 * v,
        1,
        0,
        by,
        d * 0.18
      );
      nohy(P, B, a, N4, [0.72, 0.4, 1.22, -0.84], 0.95, 0.24, 0.2, by);
      for (const [n, k] of [
        ['klL', 1],
        ['klP', -1],
      ]) {
        const ja = (a.alt ? 1 : -1) === k ? 1 : 0.45, // klepeta se v úderu střídají
          h = sin(t * 0.9 + s + k * 1.4) * 0.07;
        P.j(B[n], -na * 0.5 * ja + h, k * (na * 0.35 - d * 0.55 * ja), 0);
        P.j(B[n + 'b'], -na * 0.7 * ja - d * 0.75 * ja + h, -k * d * 0.25, 0);
        P.j(B[n + 'c'], -0.5 * na - 0.12 * sat(sin(t * 0.7 + s + k) * 4 - 3) * 3 + d * 0.08, 0, 0);
      }
    },
  },
  eunice: {
    baked: true,
    obrys: 0.55,
    mer: 0.9,
    pose(P, a, v_, B) {
      const t = a.T,
        s = a.s * 7,
        e = a.set, // jak moc je venku z nory
        u = uder(a.k, 0.3, 0.42),
        na = max(0, -u),
        d = max(0, u),
        ohyb = e * (0.16 - na * 0.22 + d * 0.34);
      P.j(B.zem);
      P.j(B.c0, ohyb * 0.4, 0, sin(t * 0.7 + s) * 0.05, 1, 0, -1.06 * (1 - e) + sin(t * 0.9 + s) * 0.03);
      for (let i = 1; i < 6; i++)
        P.j(
          B['c' + i],
          ohyb * (0.5 + i * 0.16),
          sin(t * 0.8 + s - i * 0.5) * 0.05,
          sin(t * 0.9 + s - i * 0.6) * 0.07 * (0.4 + e)
        );
      P.j(B.hlava, ohyb * 0.9 + d * 0.2, sin(t * 0.5 + s) * 0.25 * (1 - e), 0);
      const c = 0.12 + 0.1 * sin(t * 1.1 + s) * (1 - e) + na * 0.75 + e * 0.35 * (1 - d) - d * 0.12;
      P.j(B.ceL, 0, 0, -c);
      P.j(B.ceP, 0, 0, c);
      for (let i = 0; i < 5; i++)
        P.j(
          B['t' + i],
          sin(t * 1.3 + i * 1.7 + s) * 0.16 - e * 0.35,
          0,
          (2 - i) * (0.05 + e * 0.12) + sin(t * 1.1 + i * 2.1 + s) * 0.14
        );
      void min;
    },
  },
};

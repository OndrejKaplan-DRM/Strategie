// Pohyb tvorů Přílivu: kráčení po mnoha nohách, plavání vzduchem, dýchání staveb.
import { sin, cos, abs, max, min, PI, lerp, sat, smooth, zakluz, uder, draha, nohaB, svetla } from './kroky.js';

/** Střídavý krok krabích noh. L = [[z, směr]…], n = levé (x > 0), m = pravé. */
function krabi(P, B, a, L, g, k, S, lift, by) {
  for (let i = 0; i < L.length; i++)
    for (const s of [1, -1]) {
      const d = draha(a.w * k + (i % 2 ? PI : 0) + (s < 0 ? PI : 0) + i * 0.35, S * a.v, lift * a.v, 0.6),
        j = s > 0 ? 'n' : 'm';
      nohaB(P, [B[j + i + 'a'], B[j + i + 'b']], s * L[i][1], g[0], g[1], g[2], g[3], d.z, d.y, by);
    }
}
const K1 = [
    [0.12, 1.1],
    [0.02, 1.55],
    [-0.08, 2.0],
  ],
  K2 = [
    [0.2, 0.95],
    [0.08, 1.35],
    [-0.04, 1.8],
    [-0.14, 2.25],
  ];

export const PRILIV_P = {
  poustevnik: {
    baked: true,
    obrys: 0.6,
    pose(P, a, v_, B) {
      const v = a.v,
        w = a.w,
        t = a.T,
        k = a.work,
        by = abs(sin(w * 1.4)) * 0.02 * v + sin(t * 1.6 + a.s * 6) * 0.008;
      P.j(B.telo, 0.03 * v + k * 0.1, sin(w * 1.4) * 0.05 * v, sin(w * 0.7) * 0.04 * v, 1, 0, by, 0);
      krabi(P, B, a, K1, [0.22, 0.13, 0.4, -0.31], 1.4, 0.13, 0.1, by);
      const c = a.carry ? 1 : 0,
        u = uder(a.k),
        q = k ? sin(t * 7) : 0;
      P.j(B.naklad, 0, 0, 0, c || 0.001);
      for (const [n, s, f] of [
        ['klP', -1, 0],
        ['klL', 1, 1.7],
      ]) {
        const h = k ? sin(t * 5.2 + f) : 0;
        P.j(
          B[n],
          -0.18 * c - k * 0.1 - abs(h) * 0.25 * k - max(0, u) * 0.35 + sin(t * 1.1 + f) * 0.05,
          s * (-0.34 * c + sin(w * 1.4 + f) * 0.06 * v - max(0, u) * 0.3),
          0
        );
        P.j(B[n + 'b'], 0.12 * k + h * 0.2 * k, s * -0.3 * c, 0);
        P.j(
          B[n + 'c'],
          -0.22 - 0.4 * (k ? sat(sin(t * 9 + f)) : sat(-u) + 0.25 * sat(sin(t * 0.8 + f) * 3 - 2)) + c * 0.3,
          0,
          0
        );
      }
      void q;
    },
  },
  // dvanáct krabů: každý má své místo v houfu, nohy běhají ve dvou střídavých skupinách
  hejno: {
    baked: true,
    obrys: 0.6,
    ton: [0.14, 0.35],
    pose(P, a, v_, B) {
      const t = a.T,
        v = a.v,
        n = max(1, Math.ceil(a.hp * 12)),
        u = a.k < 0 ? 0 : sin(sat(a.k * 1.7) * PI);
      P.j(B.stred);
      for (let i = 0; i < 12; i++) {
        if (i >= n) {
          P.j(B['r' + i], 0, 0, 0, 0.001);
          P.j(B['a' + i]);
          P.j(B['b' + i]);
          continue;
        }
        const h = a.s * 9 + i * 2.399,
          rada = Math.floor(i / 4),
          // v klidu se houf přelévá a každý se dívá jinam, v pochodu drží řady
          x = ((i % 4) - 1.5) * 0.235 + (rada % 2) * 0.07 + sin(t * 0.7 + h * 3) * 0.05 * (1 - v * 0.6),
          z = (1 - rada) * 0.27 + (i % 2) * 0.08 + cos(t * 0.6 + h * 2) * 0.05 * (1 - v * 0.6),
          skok = u * (0.5 + 0.5 * sin(h * 5)),
          beh = t * (4 + v * 17) + h * 2,
          chod = max(v, 0.22 + 0.2 * sin(t * 0.9 + h), u * 0.8),
          sm = sin(h * 7) * 1.5 + sin(t * 0.33 + h) * 0.8;
        P.j(
          B['r' + i],
          -skok * 0.35 + sin(beh * 0.5) * 0.04,
          lerp(sm, sin(h * 4) * 0.35, max(v, u)) + sin(beh) * 0.05,
          sin(beh + 1) * 0.05 * chod,
          0.94 + (0.26 * ((i * 7) % 5)) / 5,
          x * (1 - u * 0.25),
          abs(sin(beh)) * 0.012 * chod + skok * 0.13,
          z + skok * 0.2 + u * 0.08
        );
        const k = sin(beh) * 0.34 * chod,
          y = cos(beh) * 0.022 * chod;
        P.j(B['a' + i], 0, k, 0, 1, 0, max(0, y), 0);
        P.j(B['b' + i], 0, -k, 0, 1, 0, max(0, -y), 0);
      }
    },
  },
  jezovka: {
    baked: true,
    obrys: 0.55,
    muzzle: ['telo', 0, 0.3, 0.45],
    pose(P, a, v_, B) {
      const t = a.T,
        v = a.v,
        r = zakluz(a.k, 5);
      P.j(
        B.telo,
        sin(a.w * 1.1) * 0.14 * v - r * 0.12,
        sin(t * 0.3 + a.s * 6) * 0.3 * (1 - v),
        cos(a.w * 1.1) * 0.12 * v,
        1 + r * 0.05 + sin(t * 1.4 + a.s) * 0.012,
        0,
        abs(sin(a.w * 1.1)) * 0.03 * v,
        0
      );
      for (let i = 0; i < 5; i++) {
        const q = t * (0.9 + 0.25 * i) + i * 2 + a.s * 7;
        P.j(
          B['g' + i],
          sin(q) * 0.07 + sin(a.w * 1.1 + i * 1.26) * 0.13 * v,
          sin(q * 0.6) * 0.08,
          cos(q * 0.8) * 0.07,
          1 + r * 0.14 * (i % 2 ? 1 : 0.5)
        );
      }
    },
  },
  zelva: {
    baked: true,
    pose(P, a, v_, B) {
      const v = a.v,
        w = a.w * 0.9,
        t = a.T,
        u = uder(a.k, 0.34, 0.46),
        by = abs(sin(w)) * 0.03 * v + sin(t * 0.9 + a.s * 5) * 0.012;
      P.j(
        B.telo,
        sin(w * 2) * 0.012 * v - max(0, u) * 0.06,
        sin(w) * 0.03 * v,
        sin(w) * 0.05 * v,
        1,
        0,
        by,
        max(0, u) * 0.08
      );
      const L = (n, f, k) => {
        const d = draha(w + f, 0.24 * v, 0.16 * v, 0.64);
        P.j(B[n], -d.z * 1.9, k * d.y * -0.6, k * (0.05 * v), 1, 0, d.y - by, d.z * 0.4);
      };
      L('nPL', 0, 1);
      L('nPP', PI, -1);
      L('nZP', 0, -1);
      L('nZL', PI, 1);
      P.j(
        B.hlava,
        sin(t * 0.7 + a.s * 8) * 0.06 + u * -0.12,
        sin(t * 0.45 + a.s * 9) * 0.25 * (1 - v),
        0,
        1,
        0,
        u * 0.03,
        u < 0 ? u * 0.16 : u * 0.34
      );
      P.j(B.celist, 0.06 + sat(-u) * 0.55 + 0.05 * sat(sin(t * 0.6 + a.s) * 4 - 3), 0, 0);
      P.j(B.ocas, 0, sin(w + 1) * 0.3 * v + sin(t * 0.8) * 0.15, 0);
    },
  },
  pistolnice: {
    baked: true,
    obrys: 0.55,
    muzzle: ['klPb', 0, 0.05, 0.72],
    pose(P, a, v_, B) {
      const v = a.v,
        w = a.w,
        t = a.T,
        k = a.k,
        na = k < 0 ? 0 : k < 0.1 ? 1 - k / 0.1 : 0,
        r = zakluz(k, 5),
        by = abs(sin(w * 1.3)) * 0.018 * v + sin(t * 1.3 + a.s * 6) * 0.01;
      P.j(B.telo, r * -0.14, sin(w * 1.3) * 0.04 * v, 0, 1, 0, by, -0.1 * r);
      krabi(P, B, a, K2, [0.22, 0.12, 0.42, -0.34], 1.3, 0.13, 0.1, by);
      for (let i = 0; i < 5; i++)
        P.j(
          B['z' + i],
          0.1 + i * 0.035 + sin(t * 1.2 + i * 0.6 + a.s * 5) * 0.03 + sin(w * 1.3 + i) * 0.03 * v + r * 0.1,
          sin(w * 1.3 - i * 0.5) * 0.04 * v,
          0
        );
      P.j(B.vejir, 0.25 + sin(t * 0.9) * 0.12 - r * 0.5, 0, 0);
      P.j(B.klP, -0.1 + sin(t * 0.9 + a.s) * 0.04 + r * -0.16, 0.12, 0);
      P.j(B.klPb, 0.02, -0.1, 0);
      P.j(B.klPc, k >= 0 ? -0.95 * na + 0.06 * r : -0.75 - sin(t * 1.4 + a.s * 3) * 0.12, 0, 0);
      P.j(B.klL, sin(t * 1.7 + a.s) * 0.12 + 0.05, -0.12, 0);
    },
  },
  sirena: {
    baked: true,
    muzzle: ['vab2', 0, -0.13, 0.17],
    pose(P, a, v_, B) {
      const t = a.T,
        v = a.v,
        c = a.cast;
      P.j(
        B.telo,
        0.16 * v - c * 0.12,
        0,
        sin(t * 0.8 + a.s * 7) * 0.04,
        1,
        0,
        sin(t * 1.3 + a.s * 6) * 0.05 + c * 0.12,
        0
      );
      P.j(
        B.hlava,
        -0.1 * v + c * -0.18 + sin(t * 0.9 + a.s) * 0.06,
        sin(t * 0.55 + a.s * 9) * 0.3 * (1 - v) * (1 - c),
        sin(t * 0.7) * 0.05
      );
      P.j(B.limec, 0.22 - c * 0.3 + sin(t * 1.6 + a.s * 3) * 0.05, 0, 0, 0.9 + c * 0.24 + sin(t * 1.1) * 0.02);
      P.j(B.vab, sin(t * 1.2) * 0.07 + c * 0.12, sin(t * 0.8 + a.s * 4) * 0.12, 0);
      P.j(B.vab2, sin(t * 1.9 + 1) * 0.18, sin(t * 1.4) * 0.14, 0);
      for (const [n, s] of [
        ['rP', -1],
        ['rL', 1],
      ]) {
        P.j(B[n], -c * 1.1 + sin(t * 1.1 + s) * 0.08 + 0.15 * v, s * (0.1 + c * 0.3), s * (c * 0.5 + 0.05));
        P.j(B[n + 'b'], -c * 0.5 + sin(t * 1.3 + s) * 0.12, 0, 0);
      }
      for (let i = 0; i < 7; i++) {
        const q = (i / 7) * 2 * PI;
        for (let j = 0; j < 3; j++) {
          const f = t * 1.8 - j * 0.9 + i * 1.3 + a.s * 5,
            m = 0.16 + j * 0.08;
          P.j(B['c' + i + j], sin(f) * m + 0.22 * v, 0, cos(f * 0.8 + q) * m * 0.8);
        }
      }
    },
  },
  manta: {
    baked: true,
    muzzle: ['telo', 0, 0.0, 0.7],
    pose(P, a, v_, B) {
      const t = a.T,
        f = t * (1.6 + a.v * 1.3) + a.s * 6,
        A = 0.2 + 0.16 * a.v;
      P.j(B.telo, sin(f - 0.6) * 0.05 + 0.03 * a.v, 0, 0, 1, 0, -sin(f) * 0.07, 0);
      P.j(B.kL1, 0, 0, sin(f) * A);
      P.j(B.kL2, 0, 0, sin(f - 0.9) * A * 1.35);
      P.j(B.kP1, 0, 0, -sin(f) * A);
      P.j(B.kP2, 0, 0, -sin(f - 0.9) * A * 1.35);
      for (let i = 0; i < 4; i++) P.j(B['o' + i], sin(f * 0.8 - i * 0.7) * 0.12, sin(t * 1.1 - i * 0.6) * 0.16, 0);
    },
  },
  nautilus: {
    baked: true,
    mer: 1.36, // schránka je shora úzká, proto se kreslí větší a naklání se spirálou ke kameře
    naklon: 0.92,
    pose(P, a, v_, B) {
      const t = a.T,
        o = a.otev || 0,
        f = t * (1.1 + a.v * 1.7) + a.s * 6,
        puls = max(0, sin(f)) ** 3; // nálevkou vytlačí vzduch a poskočí
      P.j(B.telo, sin(f * 0.5) * 0.05 - a.v * 0.07, 0, sin(t * 0.5 + a.s) * 0.05, 1, 0, -sin(f) * 0.05, puls * 0.03);
      P.j(B.hlava, sin(f * 0.5 + 1) * 0.04 + o * 0.1, 0, 0, 1 - puls * 0.03, 0, 0, o * 0.05 - puls * 0.03);
      P.j(B.kapa, -o * 0.55 + sin(t * 0.7) * 0.03 - puls * 0.05, 0, 0);
      for (let i = 0; i < 4; i++)
        P.j(
          B['ch' + i],
          sin(f * 0.6 + i * 1.3) * 0.15 - a.v * 0.16 + o * (i < 2 ? -0.3 : 0.4),
          sin(t * 0.9 + i * 2) * 0.14,
          0
        );
      svetla(P, B, a);
    },
  },
  leviatan: {
    baked: true,
    muzzle: ['hlava', 0, -0.2, 1.2],
    pose(P, a, v_, B) {
      const t = a.T,
        v = a.v,
        f = t * (0.8 + v * 0.7) + a.s * 6,
        u = uder(a.k, 0.2, 0.32),
        z = a.k >= 0 ? sat(1.15 - a.k * 1.3) : 0,
        A = 0.07 + 0.07 * v;
      P.j(B.telo, sin(f) * 0.035 - z * 0.05, 0, sin(t * 0.35 + a.s) * 0.03, 1, 0, sin(f + 0.8) * 0.09, 0);
      P.j(B.zad1, -sin(f - 0.7) * A, sin(t * 0.3) * 0.03, 0);
      P.j(B.zad2, -sin(f - 1.5) * A * 1.7, 0, 0);
      P.j(B.fluk, -sin(f - 2.3) * A * 2.6, 0, 0);
      P.j(B.hlava, -z * 0.16 + sin(f * 0.5) * 0.02, 0, 0);
      P.j(B.celist, 0.08 + z * 0.42 + sat(sin(t * 0.4) * 3 - 2) * 0.1, 0, 0);
      const q = sin(f * 0.9 + 1);
      P.j(B.plL, 0.1 * q, 0.1 * q, -0.2 + q * 0.24);
      P.j(B.plP, 0.1 * q, -0.1 * q, 0.2 - q * 0.24);
      void u;
    },
  },
  utes: {
    baked: true,
    smoke: [[0.1, 3.7, -0.4, 0.6]],
    lamp: [0, 1.4, 5, 0.12, 0.75, 0.6],
    pose(P, a, v_, B) {
      const q = sin(a.T * 0.7) * 0.006;
      P.j(B.telo, 0, 0, 0, 1 + q, 0, 0, 0, 1 - q);
    },
  },
  polyp: {
    baked: true,
    lamp: [0, 1.0, 2.6, 0.1, 0.55, 0.46],
    pose(P, a, v_, B) {
      P.j(B.telo);
      for (let i = 0; i < 6; i++) {
        const f = a.T * 0.8 + i * 1.7;
        P.j(B['p' + i], sin(f) * 0.06, sin(f * 0.5) * 0.1, cos(f * 0.8) * 0.06, 1, 0, 0, 0, 1 + sin(f * 1.4) * 0.03);
      }
    },
  },
  vak: {
    baked: true,
    para: [0, 2.0, 0],
    lamp: [0, 1.2, 2.4, 0.12, 0.45, 0.52],
    pose(P, a, v_, B) {
      const q = sin(a.T * 1.1),
        s = 1 + q * 0.03;
      P.j(B.telo);
      P.j(B.mech, 0, sin(a.T * 0.4) * 0.04, 0, s, 0, q * 0.02, 0, 1 - q * 0.025);
    },
  },
  lihen: {
    baked: true,
    lamp: [0, 0.9, 3.4, 0.4, 0.42, 0.14],
    pose(P, a, v_, B) {
      P.j(B.telo);
      for (let i = 0; i < 10; i++) {
        const f = a.T * (a.prod ? 2.4 : 1.1) + i * 1.9,
          s = 1 + sin(f) * (a.prod ? 0.055 : 0.025);
        P.j(B['v' + i], a.prod ? sin(f * 5) * 0.03 : 0, 0, 0, s, 0, 0, 0, 1 + cos(f) * 0.03);
      }
    },
  },
  hlubina: {
    baked: true,
    lamp: [0, 0.6, 3.6, 0.06, 0.42, 0.46],
    pose(P, a, v_, B) {
      P.j(B.telo);
      const k = a.prod ? 1.7 : 1;
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++) {
          const f = a.T * 0.75 * k + i * 1.4 - j * 0.8;
          P.j(B['c' + i + j], sin(f) * (0.05 + j * 0.05), sin(f * 0.6 + i) * 0.06, cos(f * 0.9) * (0.05 + j * 0.05));
        }
    },
  },
  vir: { baked: true, vir: [0.0, 3.9, 0.0], lamp: [0.4, 1.4, 4, 0.1, 0.6, 0.7] },
  perlorodka: {
    baked: true,
    lamp: [0, 0.9, 2.8, 0.42, 0.46, 0.5],
    pose(P, a, v_, B) {
      P.j(B.telo);
      P.j(B.viko, -0.3 - (a.prod ? 0.16 : 0) - sin(a.T * 0.6) * 0.05, 0, 0);
    },
  },
  sasanka: {
    baked: true,
    muzzle: ['hlava', 0, 0.9, 0.4],
    lamp: [0, 1.4, 2.2, 0.5, 0.24, 0.4],
    pose(P, a, v_, B) {
      const t = a.T,
        r = zakluz(a.k, 5);
      P.j(B.telo);
      P.j(B.hlava, 0, a.aim, 0);
      for (let i = 0; i < 12; i++) {
        const q = (i / 12) * 2 * PI,
          f = t * 1.2 + i * 1.7,
          m = a.lock ? 0.2 : 0.1,
          fw = cos(q) > 0.3 ? r : -r * 0.3;
        P.j(B['t' + i + 'a'], sin(f) * m + fw * 0.5, 0, cos(f * 0.8) * m);
        P.j(B['t' + i + 'b'], sin(f - 0.9) * m * 1.7 + fw * 0.7, 0, cos(f * 0.8 - 0.9) * m * 1.7);
      }
    },
  },
};
void min;
void smooth;

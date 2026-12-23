// Krajina: ložiska, průduchy, skály, vraky, obsah zahalených míst a Prastarý, který je hlídá.
import { sin, abs, max, PI, sat, uder, draha } from './kroky.js';
const { sqrt } = Math,
  jen = { baked: true },
  sk = { baked: true, skala: true };
export const SVET_P = {
  // trsy krystalů mizí jeden po druhém, jak se ložisko vytěžuje
  ruda: {
    baked: true,
    emi: 5,
    emiDen: 1.25,
    pose(P, a, v_, B) {
      P.j(B.telo);
      const h = a.hp * 7.2;
      for (let i = 0; i < 7; i++) {
        const k = Math.min(1, Math.max(0, h - i));
        P.j(B['g' + i], 0, 0, 0, k < 0.02 ? 0.001 : 0.35 + 0.65 * sqrt(k));
      }
    },
  },
  pramen: { baked: true, emi: 5.5, emiDen: 0.85 },
  skala: sk,
  skala2: sk,
  skala3: sk,
  kamen1: sk,
  kamen2: sk,
  kamen3: sk,
  kamen4: sk,
  utes1: sk,
  utes2: sk,
  utes3: sk,
  vrak: jen,
  kost: jen,
  zebro: sk,
  fulgurit: jen,
  sklad: { baked: true, emi: 1.6 },
  zrcadlo: jen,
  hnizdo: { baked: true, emi: 2.2 },
  strazce: {
    baked: true,
    emi: 2.4,
    emiDen: 0.7,
    pose(P, a, v_, B) {
      const v = a.v,
        w = a.w * 0.95,
        t = a.T,
        u = uder(a.k, 0.35, 0.44),
        by = abs(sin(w)) * 0.05 * v + sin(t * 1.1 + a.s * 5) * 0.016;
      // při úderu se zvedne na zadní a dopadne celou vahou
      P.j(
        B.telo,
        max(0, -u) * -0.24 + max(0, u) * 0.12,
        sin(w) * 0.05 * v,
        sin(w) * 0.06 * v,
        1,
        0,
        by + max(0, -u) * 0.16,
        u * 0.12
      );
      const L = (n, f, k, zv) => {
        const d = draha(w + f, 0.34 * v, 0.22 * v, 0.62);
        P.j(B[n], -d.z * 1.25 - zv, 0, k * 0.04 * v, 1, 0, d.y - by, d.z * 0.35);
      };
      L('nPL', 0, 1, max(0, -u) * 0.7);
      L('nPP', PI, -1, max(0, -u) * 0.5);
      L('nZP', 0.3, -1, max(0, -u) * -0.24);
      L('nZL', PI + 0.3, 1, max(0, -u) * -0.24);
      P.j(
        B.hlava,
        sin(t * 0.8 + a.s * 8) * 0.07 + max(0, -u) * -0.35 + max(0, u) * 0.3,
        sin(t * 0.5 + a.s * 9) * 0.35 * (1 - v),
        sin(t * 0.37) * 0.06,
        1,
        0,
        0,
        max(0, u) * 0.14
      );
      P.j(B.celist, 0.08 + sat(-u) * 0.6 + 0.3 * sat(sin(t * 0.7 + a.s * 3) * 5 - 4), 0, 0);
      P.j(B.ocas, sin(t * 0.9) * 0.05, sin(w + 1) * 0.35 * v + sin(t * 0.8) * 0.22, 0);
    },
  },
};

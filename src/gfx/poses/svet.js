// Krajina: ložiska, průduchy, skály, vraky.
const { sqrt } = Math,
  jen = { baked: true },
  sk = { baked: true, skala: true };
export const SVET_P = {
  // skupiny krystalů mizí jedna po druhé, jak se ložisko vytěžuje
  ruda: {
    baked: true,
    pose(P, a, v_, B) {
      P.j(B.telo);
      const h = a.hp * 7.2;
      for (let i = 0; i < 7; i++) {
        const k = Math.min(1, Math.max(0, h - i));
        P.j(B['g' + i], 0, 0, 0, k < 0.02 ? 0.001 : 0.35 + 0.65 * sqrt(k));
      }
    },
  },
  pramen: { baked: true, emi: 5 },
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
};

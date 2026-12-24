// Vyrobil tools/smesi.mjs z 27576 bitev náhodných směsí, ručně neupravovat. Podle těchhle tabulek soupeř nakupuje vojsko.
import { UNITS } from './units.js';
import { duel } from './vs.js';

const I = {
  hut: ['nytar', 'topic', 'beran', 'houfnice', 'magnet', 'vzducholod', 'vyhen'],
  priliv: ['hejno', 'jezovka', 'zelva', 'pistolnice', 'sirena', 'manta', 'leviatan'],
  chor: ['tenor', 'sopran', 'fuga', 'kanon', 'kantor', 'flazolet', 'requiem'],
};
// co druh v řádku přidá smíšenému vojsku proti druhu ve sloupci, v procentech
const M = {
  'hut-priliv': [
    [45, 53, 16, -74, 87, 158, 30],
    [105, -19, -27, -109, 77, -131, -131],
    [-77, -63, 113, 143, 93, -103, -55],
    [-21, -10, -57, 47, 25, -157, -138],
    [-69, -148, -138, -70, 10, 74, 305],
    [38, -124, 13, 30, -20, -119, -70],
    [100, 98, 75, 8, 14, -120, -82],
  ],
  'priliv-chor': [
    [-11, 43, -77, -160, 32, -54, -62],
    [-14, -52, 0, -2, 177, 133, 30],
    [-90, 40, -193, -91, -34, -144, -74],
    [116, -84, -14, -38, 15, -171, -188],
    [-50, -111, -19, -18, -31, -31, -38],
    [133, -124, 136, 143, 75, -36, 35],
    [164, -101, 159, 104, -9, -73, -8],
  ],
  'chor-hut': [
    [-47, -28, 73, -7, 85, -91, -134],
    [-51, 79, -7, 37, 121, 113, -74],
    [-41, 62, 37, 72, 109, -4, -86],
    [38, 78, 53, -12, 67, -63, -59],
    [-138, -74, -30, -6, 40, 27, 8],
    [-152, 83, 84, 134, -73, 127, 192],
    [-28, 97, 47, 125, -118, 54, 123],
  ],
};
// jak se doplňují dva druhy v jednom vojsku; druhý národ je ten, proti komu stojí
const Q = {
  'hut-priliv': [
    [0, -3, 92, -4, 5, 28, 13],
    [-3, 0, 16, 7, 16, -34, -5],
    [92, 16, 0, 9, -51, -48, -48],
    [-4, 7, 9, 0, 70, 19, 23],
    [5, 16, -51, 70, 0, 69, 70],
    [28, -34, -48, 19, 69, 0, -1],
    [13, -5, -48, 23, 70, -1, 0],
  ],
  'priliv-hut': [
    [0, 15, -9, 16, -95, 11, -10],
    [15, 0, 104, 27, -89, -3, -13],
    [-9, 104, 0, 102, -102, -19, -4],
    [16, 27, 102, 0, -10, 38, 3],
    [-95, -89, -102, -10, 0, -6, 12],
    [11, -3, -19, 38, -6, 0, -6],
    [-10, -13, -4, 3, 12, -6, 0],
  ],
  'priliv-chor': [
    [0, 7, -10, 7, -96, 31, -21],
    [7, 0, 81, 39, -109, 9, -39],
    [-10, 81, 0, 161, -92, -13, 1],
    [7, 39, 161, 0, -55, -9, -5],
    [-96, -109, -92, -55, 0, -42, -9],
    [31, 9, -13, -9, -42, 0, -32],
    [-21, -39, 1, -5, -9, -32, 0],
  ],
  'chor-priliv': [
    [0, 78, 6, -15, -84, -2, -23],
    [78, 0, 41, -8, -85, -27, 1],
    [6, 41, 0, -23, -120, 15, -53],
    [-15, -8, -23, 0, 71, 25, 7],
    [-84, -85, -120, 71, 0, -34, 14],
    [-2, -27, 15, 25, -34, 0, -18],
    [-23, 1, -53, 7, 14, -18, 0],
  ],
  'chor-hut': [
    [0, 109, -10, 35, -79, 3, 15],
    [109, 0, 13, 9, -25, 22, 2],
    [-10, 13, 0, 25, -71, 15, -43],
    [35, 9, 25, 0, 92, 27, 35],
    [-79, -25, -71, 92, 0, 3, 39],
    [3, 22, 15, 27, 3, 0, 3],
    [15, 2, -43, 35, 39, 3, 0],
  ],
  'hut-chor': [
    [0, -22, 54, 27, -27, -36, 14],
    [-22, 0, -6, -7, -12, -12, 15],
    [54, -6, 0, 34, -29, -13, 40],
    [27, -7, 34, 0, 0, -15, 19],
    [-27, -12, -29, 0, 0, 30, 95],
    [-36, -12, -13, -15, 30, 0, 1],
    [14, 15, 40, 19, 95, 1, 0],
  ],
};
// osvědčená vojska podle fáze (jen první výrobna, s technickou stavbou, s letectvem a kolosy): [jak často, podíly na ceně v procentech]
const Z = {
  'hut-priliv': [
    [
      [53, { nytar: 72, topic: 28 }],
      [47, { nytar: 78, topic: 22 }],
    ],
    [
      [53, { nytar: 31, topic: 6, beran: 62, houfnice: 1, magnet: 1 }],
      [47, { nytar: 73, topic: 1, beran: 24, houfnice: 1, magnet: 1 }],
    ],
    [
      [60, { nytar: 53, topic: 1, beran: 1, houfnice: 1, magnet: 1, vzducholod: 1, vyhen: 43 }],
      [40, { nytar: 40, topic: 1, beran: 29, houfnice: 1, magnet: 1, vzducholod: 1, vyhen: 29 }],
    ],
  ],
  'priliv-hut': [
    [
      [55, { hejno: 50, jezovka: 50 }],
      [45, { hejno: 61, jezovka: 39 }],
    ],
    [
      [55, { hejno: 2, jezovka: 58, zelva: 38, pistolnice: 1, sirena: 0 }],
      [45, { hejno: 12, jezovka: 30, zelva: 20, pistolnice: 38, sirena: 0 }],
    ],
    [
      [60, { hejno: 2, jezovka: 39, zelva: 29, pistolnice: 29, sirena: 0, manta: 1, leviatan: 1 }],
      [40, { hejno: 2, jezovka: 39, zelva: 24, pistolnice: 1, sirena: 0, manta: 1, leviatan: 33 }],
    ],
  ],
  'priliv-chor': [
    [
      [46, { hejno: 72, jezovka: 28 }],
      [37, { hejno: 68, jezovka: 32 }],
      [17, { hejno: 50, jezovka: 50 }],
    ],
    [
      [46, { hejno: 21, jezovka: 21, zelva: 38, pistolnice: 19, sirena: 0 }],
      [37, { hejno: 21, jezovka: 30, zelva: 20, pistolnice: 29, sirena: 0 }],
      [17, { hejno: 2, jezovka: 40, zelva: 20, pistolnice: 38, sirena: 0 }],
    ],
    [
      [60, { hejno: 2, jezovka: 39, zelva: 29, pistolnice: 29, sirena: 0, manta: 1, leviatan: 1 }],
      [40, { hejno: 2, jezovka: 39, zelva: 24, pistolnice: 1, sirena: 0, manta: 1, leviatan: 33 }],
    ],
  ],
  'chor-priliv': [
    [
      [60, { tenor: 60, sopran: 34, fuga: 6 }],
      [27, { tenor: 69, sopran: 12, fuga: 20 }],
      [13, { tenor: 69, sopran: 3, fuga: 29 }],
    ],
    [
      [60, { tenor: 22, sopran: 66, fuga: 10, kanon: 1, kantor: 1 }],
      [27, { tenor: 40, sopran: 20, fuga: 38, kanon: 1, kantor: 1 }],
      [13, { tenor: 40, sopran: 1, fuga: 57, kanon: 1, kantor: 1 }],
    ],
    [
      [60, { tenor: 58, sopran: 1, fuga: 1, kanon: 1, kantor: 0, flazolet: 1, requiem: 38 }],
      [40, { tenor: 49, sopran: 1, fuga: 1, kanon: 47, kantor: 0, flazolet: 1, requiem: 1 }],
    ],
  ],
  'chor-hut': [
    [
      [44, { tenor: 76, sopran: 22, fuga: 2 }],
      [42, { tenor: 51, sopran: 47, fuga: 2 }],
      [14, { tenor: 64, sopran: 34, fuga: 2 }],
    ],
    [
      [44, { tenor: 50, sopran: 1, fuga: 1, kanon: 47, kantor: 1 }],
      [42, { tenor: 45, sopran: 52, fuga: 1, kanon: 1, kantor: 1 }],
      [14, { tenor: 59, sopran: 20, fuga: 1, kanon: 19, kantor: 1 }],
    ],
    [
      [60, { tenor: 58, sopran: 1, fuga: 1, kanon: 1, kantor: 0, flazolet: 1, requiem: 38 }],
      [40, { tenor: 49, sopran: 1, fuga: 1, kanon: 47, kantor: 0, flazolet: 1, requiem: 1 }],
    ],
  ],
  'hut-chor': [
    [
      [60, { nytar: 97, topic: 3 }],
      [40, { nytar: 97, topic: 3 }],
    ],
    [
      [60, { nytar: 71, topic: 1, beran: 6, houfnice: 21, magnet: 1 }],
      [40, { nytar: 82, topic: 1, beran: 15, houfnice: 1, magnet: 1 }],
    ],
    [
      [60, { nytar: 53, topic: 1, beran: 1, houfnice: 1, magnet: 1, vzducholod: 1, vyhen: 43 }],
      [40, { nytar: 40, topic: 1, beran: 29, houfnice: 1, magnet: 1, vzducholod: 1, vyhen: 29 }],
    ],
  ],
};
/** Co přidá druh a proti druhu b. Uvnitř jednoho národa se bere poloviční výsledek jejich souboje. */
export function prinos(a, b) {
  const f = UNITS[a].f,
    g = UNITS[b].f;
  if (f === g) return duel(a, b) / 2;
  const m = M[f + '-' + g];
  return (m ? m[I[f].indexOf(a)]?.[I[g].indexOf(b)] : -M[g + '-' + f][I[g].indexOf(b)]?.[I[f].indexOf(a)]) / 100 || 0;
}
/** Jak se dva druhy téhož vojska doplňují proti národu g. */
export function spolu(a, b, g) {
  const f = UNITS[a].f;
  return (Q[f + '-' + g]?.[I[f].indexOf(a)]?.[I[f].indexOf(b)] || 0) / 100;
}
/** Osvědčená vojska národa f proti národu g ve fázi 0 až 2: [jak často, podíly]; proti vlastnímu národu ta, která platí na oba ostatní. */
export const osvedcena = (f, g, faze) =>
  Z[f + '-' + g]?.[faze] ||
  Object.keys(I)
    .filter((k) => k !== f)
    .flatMap((k) => Z[f + '-' + k][faze].map(([w, m]) => [w / 2, m]));
/** Jedno z nich; vkus 0 až 1 vybírá které, častější mají větší díl. */
export function vyber(l, vkus = 0) {
  let u = vkus * l.reduce((s, q) => s + q[0], 0);
  return (l.find((q) => (u -= q[0]) < 0) || l[0])[1];
}
/** Průměr přes ně: co se od národa čeká, dokud není vidět. */
export function obvykle(f, g, faze) {
  const l = osvedcena(f, g, faze),
    s = l.reduce((q, [w]) => q + w, 0),
    v = {};
  for (const [w, m] of l) for (const t in m) v[t] = (v[t] || 0) + (m[t] * w) / s;
  return v;
}

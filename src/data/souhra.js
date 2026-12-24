// Vyrobil tools/smesi.mjs z 36863 bitev náhodných směsí, ručně neupravovat. Podle těchhle tabulek soupeř nakupuje vojsko.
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
    [50, 62, 9, -95, 46, 91, -2],
    [192, -41, -70, -110, 27, -26, -28],
    [-99, -66, 137, 119, 97, -35, -71],
    [4, 9, 2, 105, -7, 25, -4],
    [26, -71, -66, 13, 11, 6, 91],
    [-57, -51, -47, -4, -4, -24, 36],
    [44, 117, 106, -60, 4, -108, 11],
  ],
  'priliv-chor': [
    [-48, 44, -96, -109, 32, -62, -11],
    [-19, -77, 47, -80, 122, 155, 295],
    [-31, 66, -390, -222, -13, -127, -322],
    [53, -202, -89, 22, -3, -112, -278],
    [-94, -59, -47, 14, -33, 6, 2],
    [146, -192, 171, -60, 5, -88, 32],
    [110, -48, 78, 1, 1, -21, 13],
  ],
  'chor-hut': [
    [-46, -34, 69, -73, 93, -113, -240],
    [-43, 64, 22, 20, 92, 160, 5],
    [-72, 11, 24, 228, 82, 5, -5],
    [9, -4, 89, -89, 107, -121, -116],
    [-66, -35, -28, -31, -4, 2, 13],
    [-100, 21, -7, 63, -54, 75, 74],
    [-71, 52, 28, 98, -266, 92, 180],
  ],
};
// jak se doplňují dva druhy v jednom vojsku; druhý národ je ten, proti komu stojí
const Q = {
  'hut-priliv': [
    [0, 6, 112, -26, -48, 7, 30],
    [6, 0, 43, 0, -13, -31, 28],
    [112, 43, 0, 27, -117, -130, -95],
    [-26, 0, 27, 0, 0, -48, 22],
    [-48, -13, -117, 0, 0, 20, 47],
    [7, -31, -130, -48, 20, 0, 34],
    [30, 28, -95, 22, 47, 34, 0],
  ],
  'priliv-hut': [
    [0, 28, 13, 33, -76, -18, -3],
    [28, 0, 136, 41, -100, -51, 4],
    [13, 136, 0, 120, -82, -30, -59],
    [33, 41, 120, 0, -93, -88, 56],
    [-76, -100, -82, -93, 0, 9, 4],
    [-18, -51, -30, -88, 9, 0, 33],
    [-3, 4, -59, 56, 4, 33, 0],
  ],
  'priliv-chor': [
    [0, 2, 29, 114, -110, -4, 17],
    [2, 0, 93, 103, -119, 41, -65],
    [29, 93, 0, 191, -91, -60, -78],
    [114, 103, 191, 0, -57, 58, 53],
    [-110, -119, -91, -57, 0, 11, -10],
    [-4, 41, -60, 58, 11, 0, 24],
    [17, -65, -78, 53, -10, 24, 0],
  ],
  'chor-priliv': [
    [0, 40, -18, 8, -56, -30, 59],
    [40, 0, 2, 22, -115, -4, 47],
    [-18, 2, 0, -91, -58, 17, -90],
    [8, 22, -91, 0, -35, 149, 371],
    [-56, -115, -58, -35, 0, 16, -7],
    [-30, -4, 17, 149, 16, 0, 165],
    [59, 47, -90, 371, -7, 165, 0],
  ],
  'chor-hut': [
    [0, 107, -23, 67, -75, -16, -2],
    [107, 0, -16, 19, -129, -16, -59],
    [-23, -16, 0, 80, -59, 19, 7],
    [67, 19, 80, 0, 15, 37, 97],
    [-75, -129, -59, 15, 0, 8, 18],
    [-16, -16, 19, 37, 8, 0, 22],
    [-2, -59, 7, 97, 18, 22, 0],
  ],
  'hut-chor': [
    [0, -62, 64, -2, -15, 6, -26],
    [-62, 0, -12, -42, -29, -21, 2],
    [64, -12, 0, 30, 57, 23, -77],
    [-2, -42, 30, 0, -55, -52, -61],
    [-15, -29, 57, -55, 0, -15, 103],
    [6, -21, 23, -52, -15, 0, -11],
    [-26, 2, -77, -61, 103, -11, 0],
  ],
};
// osvědčená vojska podle fáze (jen první výrobna, s technickou stavbou, s letectvem a kolosy): [jak často, podíly na ceně v procentech]
const Z = {
  'hut-priliv': [
    [
      [76, { nytar: 72, topic: 28 }],
      [16, { nytar: 78, topic: 22 }],
      [8, { nytar: 78, topic: 22 }],
    ],
    [
      [76, { nytar: 31, topic: 6, beran: 62, houfnice: 1, magnet: 1 }],
      [16, { nytar: 73, topic: 1, beran: 24, houfnice: 1, magnet: 1 }],
      [8, { nytar: 82, topic: 1, beran: 15, houfnice: 1, magnet: 1 }],
    ],
    [
      [51, { nytar: 56, topic: 1, beran: 11, houfnice: 1, magnet: 1, vzducholod: 1, vyhen: 30 }],
      [33, { nytar: 40, topic: 1, beran: 57, houfnice: 1, magnet: 1, vzducholod: 1, vyhen: 1 }],
      [16, { nytar: 40, topic: 1, beran: 29, houfnice: 29, magnet: 1, vzducholod: 1, vyhen: 1 }],
    ],
  ],
  'priliv-hut': [
    [
      [66, { hejno: 50, jezovka: 50 }],
      [34, { hejno: 60, jezovka: 40 }],
    ],
    [
      [66, { hejno: 2, jezovka: 58, zelva: 38, pistolnice: 1, sirena: 0 }],
      [34, { hejno: 12, jezovka: 35, zelva: 6, pistolnice: 47, sirena: 0 }],
    ],
    [
      [53, { hejno: 11, jezovka: 39, zelva: 29, pistolnice: 19, sirena: 0, manta: 1, leviatan: 1 }],
      [27, { hejno: 11, jezovka: 39, zelva: 19, pistolnice: 29, sirena: 0, manta: 1, leviatan: 1 }],
      [21, { hejno: 7, jezovka: 22, zelva: 40, pistolnice: 30, sirena: 0, manta: 1, leviatan: 1 }],
    ],
  ],
  'priliv-chor': [
    [
      [69, { hejno: 72, jezovka: 28 }],
      [18, { hejno: 68, jezovka: 32 }],
      [13, { hejno: 50, jezovka: 50 }],
    ],
    [
      [69, { hejno: 21, jezovka: 21, zelva: 29, pistolnice: 29, sirena: 0 }],
      [18, { hejno: 21, jezovka: 30, zelva: 20, pistolnice: 29, sirena: 0 }],
      [13, { hejno: 2, jezovka: 40, zelva: 20, pistolnice: 38, sirena: 0 }],
    ],
    [
      [85, { hejno: 7, jezovka: 35, zelva: 19, pistolnice: 38, sirena: 0, manta: 1, leviatan: 1 }],
      [15, { hejno: 7, jezovka: 48, zelva: 24, pistolnice: 19, sirena: 0, manta: 1, leviatan: 1 }],
    ],
  ],
  'chor-priliv': [
    [
      [42, { tenor: 60, sopran: 34, fuga: 6 }],
      [41, { tenor: 69, sopran: 3, fuga: 29 }],
      [17, { tenor: 73, sopran: 21, fuga: 6 }],
    ],
    [
      [42, { tenor: 22, sopran: 66, fuga: 10, kanon: 1, kantor: 1 }],
      [41, { tenor: 40, sopran: 1, fuga: 57, kanon: 1, kantor: 1 }],
      [17, { tenor: 50, sopran: 39, fuga: 10, kanon: 1, kantor: 1 }],
    ],
    [[100, { tenor: 26, sopran: 38, fuga: 1, kanon: 15, kantor: 0, flazolet: 10, requiem: 10 }]],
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
      [54, { tenor: 25, sopran: 45, fuga: 5, kanon: 14, kantor: 0, flazolet: 1, requiem: 10 }],
      [46, { tenor: 25, sopran: 45, fuga: 5, kanon: 23, kantor: 0, flazolet: 1, requiem: 1 }],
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
      [55, { nytar: 76, topic: 1, beran: 21, houfnice: 1, magnet: 1, vzducholod: 1, vyhen: 1 }],
      [29, { nytar: 44, topic: 1, beran: 1, houfnice: 1, magnet: 10, vzducholod: 1, vyhen: 43 }],
      [16, { nytar: 81, topic: 1, beran: 6, houfnice: 1, magnet: 1, vzducholod: 1, vyhen: 10 }],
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

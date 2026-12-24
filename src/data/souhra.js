// Vyrobil tools/smesi.mjs z 10200 bitev náhodných směsí, ručně neupravovat. Podle těchhle tabulek soupeř nakupuje vojsko.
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
    [58, 53, 5, -36, 84, 132, 18],
    [95, 8, -25, -97, 82, -130, -130],
    [-53, -75, 53, 94, 103, -113, -69],
    [-29, 6, -59, 51, 27, -156, -144],
    [-99, -143, -134, -77, -13, 71, 270],
    [39, -108, 5, 32, -16, -94, -79],
    [95, 78, 62, 51, 18, -128, -87],
  ],
  'priliv-chor': [
    [-20, 16, -79, -113, 50, -53, -51],
    [6, -13, -22, 10, 134, 124, 17],
    [-90, 0, -95, -42, 10, -134, -49],
    [88, 17, -42, -67, 14, -169, -183],
    [-55, -117, -59, -5, 2, -38, -37],
    [130, -115, 126, 171, 77, -29, 34],
    [155, -89, 142, 115, 1, -72, -4],
  ],
  'chor-hut': [
    [-48, -27, 72, -3, 90, -77, -114],
    [-54, 83, -2, 22, 121, 111, -63],
    [-17, 58, 30, 47, 78, -24, -104],
    [32, 66, 27, 38, 64, -45, -60],
    [-134, -67, -23, -4, 35, 22, -11],
    [-147, 90, 90, 131, -79, 125, 182],
    [-29, 94, 35, 118, -106, 54, 91],
  ],
};
// jak se doplňují dva druhy v jednom vojsku; druhý národ je ten, proti komu stojí
const Q = {
  'hut-priliv': [
    [0, 31, 78, 41, 38, 34, 46],
    [31, 0, 25, 13, 22, -26, -2],
    [78, 25, 0, 58, 12, -7, 11],
    [41, 13, 58, 0, 57, 7, 12],
    [38, 22, 12, 57, 0, 70, 70],
    [34, -26, -7, 7, 70, 0, -5],
    [46, -2, 11, 12, 70, -5, 0],
  ],
  'priliv-hut': [
    [0, 44, -14, 48, -76, 24, 9],
    [44, 0, 90, 86, -57, 23, -2],
    [-14, 90, 0, 102, -95, -1, -7],
    [48, 86, 102, 0, -30, 58, 3],
    [-76, -57, -95, -30, 0, -5, 19],
    [24, 23, -1, 58, -5, 0, -4],
    [9, -2, -7, 3, 19, -4, 0],
  ],
  'priliv-chor': [
    [0, 4, -34, 19, -71, 42, -15],
    [4, 0, 59, 53, -112, 7, -35],
    [-34, 59, 0, 114, -78, -11, -1],
    [19, 53, 114, 0, -59, -11, 2],
    [-71, -112, -78, -59, 0, -46, -4],
    [42, 7, -11, -11, -46, 0, -32],
    [-15, -35, -1, 2, -4, -32, 0],
  ],
  'chor-priliv': [
    [0, 77, -24, 19, -79, 6, -22],
    [77, 0, 55, 24, -55, -2, 11],
    [-24, 55, 0, -9, -70, 8, -37],
    [19, 24, -9, 0, 41, 28, 7],
    [-79, -55, -70, 41, 0, -56, 9],
    [6, -2, 8, 28, -56, 0, -23],
    [-22, 11, -37, 7, 9, -23, 0],
  ],
  'chor-hut': [
    [0, 83, 12, 44, -82, -3, 26],
    [83, 0, 36, 14, -5, 18, 6],
    [12, 36, 0, 18, -82, 18, -41],
    [44, 14, 18, 0, 59, 21, 28],
    [-82, -5, -82, 59, 0, 5, 28],
    [-3, 18, 18, 21, 5, 0, 7],
    [26, 6, -41, 28, 28, 7, 0],
  ],
  'hut-chor': [
    [0, 8, 66, 10, -28, -27, 5],
    [8, 0, -13, -5, -19, -14, 14],
    [66, -13, 0, 29, -38, -14, 35],
    [10, -5, 29, 0, 5, -12, 29],
    [-28, -19, -38, 5, 0, 24, 88],
    [-27, -14, -14, -12, 24, 0, 2],
    [5, 14, 35, 29, 88, 2, 0],
  ],
};
// základní vojsko podle fáze (jen první výrobna, s technickou stavbou, s letectvem a kolosy): podíly na ceně v procentech
const Z = {
  'hut-priliv': [
    { nytar: 78, topic: 22 },
    { nytar: 51, topic: 2, beran: 40, houfnice: 6, magnet: 2 },
    { nytar: 43, topic: 2, beran: 12, houfnice: 2, magnet: 1, vzducholod: 1, vyhen: 39 },
  ],
  'priliv-hut': [
    { hejno: 50, jezovka: 50 },
    { hejno: 5, jezovka: 44, zelva: 28, pistolnice: 22, sirena: 1 },
    { hejno: 4, jezovka: 32, zelva: 40, pistolnice: 21, sirena: 1, manta: 1, leviatan: 1 },
  ],
  'priliv-chor': [
    { hejno: 43, jezovka: 57 },
    { hejno: 5, jezovka: 45, zelva: 19, pistolnice: 30, sirena: 1 },
    { hejno: 4, jezovka: 38, zelva: 16, pistolnice: 39, sirena: 1, manta: 1, leviatan: 1 },
  ],
  'chor-priliv': [
    { tenor: 64, sopran: 25, fuga: 10 },
    { tenor: 35, sopran: 45, fuga: 18, kanon: 2, kantor: 1 },
    { tenor: 24, sopran: 46, fuga: 25, kanon: 1, kantor: 1, flazolet: 2, requiem: 1 },
  ],
  'chor-hut': [
    { tenor: 67, sopran: 31, fuga: 3 },
    { tenor: 52, sopran: 13, fuga: 2, kanon: 31, kantor: 1 },
    { tenor: 41, sopran: 18, fuga: 2, kanon: 12, kantor: 1, flazolet: 3, requiem: 24 },
  ],
  'hut-chor': [
    { nytar: 96, topic: 4 },
    { nytar: 71, topic: 2, beran: 23, houfnice: 2, magnet: 2 },
    { nytar: 51, topic: 2, beran: 11, houfnice: 2, magnet: 1, vzducholod: 1, vyhen: 32 },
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
/** Základní vojsko národa f proti národu g ve fázi 0 až 2; proti vlastnímu národu průměr obou ostatních. */
export function zaklad(f, g, faze) {
  if (Z[f + '-' + g]) return Z[f + '-' + g][faze];
  const [a, b] = Object.keys(I)
      .filter((k) => k !== f)
      .map((k) => Z[f + '-' + k][faze]),
    v = {};
  for (const t of I[f]) if (a[t] || b[t]) v[t] = ((a[t] || 0) + (b[t] || 0)) / 2;
  return v;
}

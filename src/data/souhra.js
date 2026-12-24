// Vyrobil tools/smesi.mjs z 7800 bitev náhodných směsí, ručně neupravovat. Podle těchhle tabulek soupeř nakupuje vojsko.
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
    [29, 64, 19, -46, 74, 132, 29],
    [80, -1, -13, -100, 63, -124, -119],
    [-38, -76, 53, 88, 77, -113, -66],
    [-46, 21, -54, 38, 33, -153, -142],
    [-130, -143, -123, -86, 32, 35, 231],
    [22, -138, 2, 48, -23, -122, -97],
    [96, 106, 74, 16, -7, -147, -88],
  ],
  'priliv-chor': [
    [32, 70, -72, -121, 76, -52, -101],
    [2, -34, -45, -2, 147, 112, 45],
    [-94, -5, -99, -31, 16, -107, -71],
    [88, 11, -9, -46, 20, -154, -173],
    [-87, -100, -36, -46, 23, -45, 17],
    [137, -108, 124, 136, 21, -30, 20],
    [164, -77, 148, 112, 18, -86, -18],
  ],
  'chor-hut': [
    [-50, -43, 69, -3, 93, -80, -126],
    [-53, 79, 3, 5, 109, 113, -77],
    [-10, 83, 42, 54, 100, -36, -109],
    [10, 83, 45, 43, 43, -31, -51],
    [-107, -67, -70, -24, 82, 13, -1],
    [-169, 88, 109, 120, -84, 138, 164],
    [-11, 103, 25, 117, -162, 69, 93],
  ],
};
// jak se doplňují dva druhy v jednom vojsku; druhý národ je ten, proti komu stojí
const Q = {
  'hut-priliv': [
    [0, 51, 87, 34, 27, 34, 36],
    [51, 0, 5, 5, 25, -13, -15],
    [87, 5, 0, 66, 16, 3, 5],
    [34, 5, 66, 0, 43, 26, 25],
    [27, 25, 16, 43, 0, 54, 111],
    [34, -13, 3, 26, 54, 0, -2],
    [36, -15, 5, 25, 111, -2, 0],
  ],
  'priliv-hut': [
    [0, 48, -3, 52, -90, 46, -5],
    [48, 0, 101, 69, -59, 3, 20],
    [-3, 101, 0, 85, -65, 6, -13],
    [52, 69, 85, 0, -39, 7, 3],
    [-90, -59, -65, -39, 0, -6, 7],
    [46, 3, 6, 7, -6, 0, -39],
    [-5, 20, -13, 3, 7, -39, 0],
  ],
  'priliv-chor': [
    [0, 32, -27, 3, -98, 16, -21],
    [32, 0, 44, 63, -96, 3, -16],
    [-27, 44, 0, 74, -73, -20, -4],
    [3, 63, 74, 0, -39, -7, -35],
    [-98, -96, -73, -39, 0, -23, 4],
    [16, 3, -20, -7, -23, 0, -41],
    [-21, -16, -4, -35, 4, -41, 0],
  ],
  'chor-priliv': [
    [0, 89, -23, 4, -87, 1, -29],
    [89, 0, 64, 9, -88, 15, 12],
    [-23, 64, 0, 5, -58, 0, -76],
    [4, 9, 5, 0, 4, 0, 32],
    [-87, -88, -58, 4, 0, -27, 29],
    [1, 15, 0, 0, -27, 0, -6],
    [-29, 12, -76, 32, 29, -6, 0],
  ],
  'chor-hut': [
    [0, 90, -2, 33, -65, 22, 23],
    [90, 0, 24, 5, -40, 24, 20],
    [-2, 24, 0, -20, -34, 13, -45],
    [33, 5, -20, 0, 37, 20, 20],
    [-65, -40, -34, 37, 0, -21, 28],
    [22, 24, 13, 20, -21, 0, 14],
    [23, 20, -45, 20, 28, 14, 0],
  ],
  'hut-chor': [
    [0, -13, 61, 6, -17, -6, 0],
    [-13, 0, 3, 9, -13, -15, 16],
    [61, 3, 0, 44, -21, -9, 22],
    [6, 9, 44, 0, -62, 7, 38],
    [-17, -13, -21, -62, 0, 11, 58],
    [-6, -15, -9, 7, 11, 0, 20],
    [0, 16, 22, 38, 58, 20, 0],
  ],
};
// základní vojsko podle fáze (jen první výrobna, s technickou stavbou, s letectvem a kolosy): podíly na ceně v procentech
const Z = {
  'hut-priliv': [
    { nytar: 60, topic: 40 },
    { nytar: 54, topic: 2, beran: 40, houfnice: 2, magnet: 2 },
    { nytar: 40, topic: 2, beran: 26, houfnice: 2, magnet: 1, vzducholod: 1, vyhen: 28 },
  ],
  'priliv-hut': [
    { hejno: 44, jezovka: 56 },
    { hejno: 5, jezovka: 44, zelva: 28, pistolnice: 22, sirena: 1 },
    { hejno: 9, jezovka: 29, zelva: 31, pistolnice: 25, sirena: 1, manta: 4, leviatan: 1 },
  ],
  'priliv-chor': [
    { hejno: 84, jezovka: 16 },
    { hejno: 27, jezovka: 28, zelva: 2, pistolnice: 43, sirena: 1 },
    { hejno: 8, jezovka: 36, zelva: 1, pistolnice: 52, sirena: 1, manta: 1, leviatan: 1 },
  ],
  'chor-priliv': [
    { tenor: 60, sopran: 32, fuga: 9 },
    { tenor: 33, sopran: 48, fuga: 16, kanon: 2, kantor: 1 },
    { tenor: 24, sopran: 46, fuga: 22, kanon: 1, kantor: 1, flazolet: 2, requiem: 3 },
  ],
  'chor-hut': [
    { tenor: 56, sopran: 42, fuga: 3 },
    { tenor: 47, sopran: 22, fuga: 2, kanon: 27, kantor: 1 },
    { tenor: 37, sopran: 25, fuga: 2, kanon: 7, kantor: 1, flazolet: 2, requiem: 26 },
  ],
  'hut-chor': [
    { nytar: 96, topic: 4 },
    { nytar: 77, topic: 2, beran: 17, houfnice: 2, magnet: 2 },
    { nytar: 65, topic: 2, beran: 14, houfnice: 2, magnet: 1, vzducholod: 1, vyhen: 15 },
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

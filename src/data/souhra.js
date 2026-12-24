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
    [37, 62, 9, -55, 88, 137, 33],
    [69, 1, -19, -102, 73, -142, -128],
    [-49, -80, 57, 92, 97, -125, -67],
    [-42, -6, -76, 53, 26, -139, -135],
    [-115, -143, -98, -45, -43, 96, 262],
    [42, -102, 11, 56, -4, -111, -102],
    [84, 61, 28, 34, 17, -138, -73],
  ],
  'priliv-chor': [
    [6, 51, -66, -91, 63, -61, -96],
    [7, -20, -46, -18, 112, 125, 12],
    [-82, -2, -76, -55, -18, -125, -84],
    [88, 20, 4, -53, 46, -166, -170],
    [-71, -101, -20, -6, -3, -84, -1],
    [153, -115, 113, 163, 18, -29, -8],
    [162, -59, 148, 88, 21, -63, -5],
  ],
  'chor-hut': [
    [-36, -44, 83, 0, 71, -94, -124],
    [-20, 72, 23, 23, 109, 98, -58],
    [-4, 58, 26, 60, 96, -4, -77],
    [23, 89, 54, 25, 81, -50, -3],
    [-135, -50, -38, -13, 66, 3, -12],
    [-161, 93, 89, 132, -69, 137, 171],
    [-21, 109, 57, 155, -124, 97, 135],
  ],
};
// jak se doplňují dva druhy v jednom vojsku; druhý národ je ten, proti komu stojí
const Q = {
  'hut-priliv': [
    [0, 23, 79, 56, 32, 38, 47],
    [23, 0, 35, 25, -1, 2, 7],
    [79, 35, 0, 62, -6, -16, 14],
    [56, 25, 62, 0, -6, 6, 16],
    [32, -1, -6, -6, 0, 26, 104],
    [38, 2, -16, 6, 26, 0, 5],
    [47, 7, 14, 16, 104, 5, 0],
  ],
  'priliv-hut': [
    [0, 20, -17, 52, -72, 36, -17],
    [20, 0, 100, 73, -80, -4, 25],
    [-17, 100, 0, 88, -64, -14, 0],
    [52, 73, 88, 0, -13, 24, 8],
    [-72, -80, -64, -13, 0, 19, 27],
    [36, -4, -14, 24, 19, 0, -4],
    [-17, 25, 0, 8, 27, -4, 0],
  ],
  'priliv-chor': [
    [0, 31, -26, 6, -89, 28, -13],
    [31, 0, 63, 56, -102, 17, -6],
    [-26, 63, 0, 93, -72, -14, 9],
    [6, 56, 93, 0, -69, -1, -37],
    [-89, -102, -72, -69, 0, -7, 15],
    [28, 17, -14, -1, -7, 0, -37],
    [-13, -6, 9, -37, 15, -37, 0],
  ],
  'chor-priliv': [
    [0, 100, 2, 19, -99, -1, -23],
    [100, 0, 63, 65, -37, -2, 7],
    [2, 63, 0, -26, -125, 21, -51],
    [19, 65, -26, 0, 22, 36, -3],
    [-99, -37, -125, 22, 0, -48, 38],
    [-1, -2, 21, 36, -48, 0, -30],
    [-23, 7, -51, -3, 38, -30, 0],
  ],
  'chor-hut': [
    [0, 81, -1, 38, -52, 29, 16],
    [81, 0, 24, -10, -38, 6, 8],
    [-1, 24, 0, 7, -54, 14, -50],
    [38, -10, 7, 0, 19, 43, 32],
    [-52, -38, -54, 19, 0, 11, 9],
    [29, 6, 14, 43, 11, 0, 0],
    [16, 8, -50, 32, 9, 0, 0],
  ],
  'hut-chor': [
    [0, -6, 86, 27, -25, -25, 11],
    [-6, 0, 2, -11, -28, -20, 24],
    [86, 2, 0, 42, -2, -17, 50],
    [27, -11, 42, 0, -17, 15, 51],
    [-25, -28, -2, -17, 0, 23, 75],
    [-25, -20, -17, 15, 23, 0, 1],
    [11, 24, 50, 51, 75, 1, 0],
  ],
};
// základní vojsko podle fáze (jen první výrobna, s technickou stavbou, s letectvem a kolosy): podíly na ceně v procentech
const Z = {
  'hut-priliv': [
    { nytar: 59, topic: 41 },
    { nytar: 51, topic: 2, beran: 38, houfnice: 8, magnet: 2 },
    { nytar: 40, topic: 2, beran: 28, houfnice: 2, magnet: 1, vzducholod: 1, vyhen: 25 },
  ],
  'priliv-hut': [
    { hejno: 93, jezovka: 7 },
    { hejno: 5, jezovka: 44, zelva: 28, pistolnice: 22, sirena: 1 },
    { hejno: 4, jezovka: 35, zelva: 37, pistolnice: 21, sirena: 1, manta: 1, leviatan: 1 },
  ],
  'priliv-chor': [
    { hejno: 93, jezovka: 7 },
    { hejno: 6, jezovka: 46, zelva: 8, pistolnice: 39, sirena: 1 },
    { hejno: 4, jezovka: 38, zelva: 16, pistolnice: 39, sirena: 1, manta: 1, leviatan: 1 },
  ],
  'chor-priliv': [
    { tenor: 64, sopran: 20, fuga: 16 },
    { tenor: 36, sopran: 47, fuga: 2, kanon: 14, kantor: 1 },
    { tenor: 30, sopran: 39, fuga: 2, kanon: 25, kantor: 1, flazolet: 2, requiem: 1 },
  ],
  'chor-hut': [
    { tenor: 56, sopran: 42, fuga: 3 },
    { tenor: 50, sopran: 45, fuga: 2, kanon: 2, kantor: 1 },
    { tenor: 35, sopran: 30, fuga: 2, kanon: 10, kantor: 1, flazolet: 2, requiem: 21 },
  ],
  'hut-chor': [
    { nytar: 96, topic: 4 },
    { nytar: 69, topic: 2, beran: 25, houfnice: 2, magnet: 2 },
    { nytar: 53, topic: 2, beran: 19, houfnice: 2, magnet: 1, vzducholod: 1, vyhen: 22 },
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

// Smíšená vojska: tisíce bitev náhodných směsí za stejné peníze. Souboj dvou druhů o samotě totiž neřekne, co jednotka přidá
// vojsku (letadlo porazí tank, ale v bitvě ho dřív sestřelí pěchota vedle něj).
//   node tools/smesi.mjs hut-priliv,priliv-chor,chor-hut 1500 1 >> out/smesi.jsonl    odehraje 1 500 bitev na dvojici od semínka 1
//   node tools/smesi.mjs --model out/smesi*.jsonl [--helium 0.2] [--json soubor] [--zapis]   spočítá model a nejlepší vojska
// Model: výsledek = Σ aᵢbⱼMᵢⱼ + vlastní souhra jednotek (Q). S --zapis se uloží do src/data/souhra.js, podle něj soupeř nakupuje.
import { readFileSync, writeFileSync } from 'node:fs';
import { UNITS } from '../src/data/units.js';
import { uprav } from './uprava.mjs';
import { bitva } from './vojska.mjs';

export const DRUHY = {
  hut: ['nytar', 'topic', 'beran', 'houfnice', 'magnet', 'vzducholod', 'vyhen'],
  priliv: ['hejno', 'jezovka', 'zelva', 'pistolnice', 'sirena', 'manta', 'leviatan'],
  chor: ['tenor', 'sopran', 'fuga', 'kanon', 'kantor', 'flazolet', 'requiem'],
};
const PRVNI = { hut: ['nytar', 'topic'], priliv: ['hejno', 'jezovka'], chor: ['tenor', 'sopran', 'fuga'] },
  POZDNI = new Set(['vzducholod', 'vyhen', 'manta', 'leviatan', 'flazolet', 'requiem']),
  helium = (t) => (UNITS[t].cost[1] * 1.15) / (UNITS[t].cost[0] + UNITS[t].cost[1] * 1.15);
function nahoda(sem) {
  let a = (sem * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Náhodná směs: podíly na ceně, několik druhů, helia nejvýš `strop`. */
function smes(f, R, pozdni, strop, jenPrvni = false) {
  for (;;) {
    const l = jenPrvni ? PRVNI[f] : DRUHY[f].filter((t) => pozdni || !POZDNI.has(t)),
      m = {};
    let s = 0;
    for (const t of l) if (R() < 0.62) s += m[t] = (-Math.log(R() + 1e-9)) ** 1.3;
    if (!(s > 0)) continue;
    let h = 0;
    for (const t in m) h += (m[t] /= s) * helium(t);
    if (h <= strop && Object.values(m).some((q) => q > 0.05)) return m;
  }
}
const podil = (k, l) => {
  const s = Object.values(k).reduce((a, b) => a + b, 0);
  return l.map((t) => (k[t] || 0) / s);
};
const arg = process.argv.slice(2);
/** Jedna bitva dvou náhodných směsí; vrátí záznam pro model. Každá čtvrtá je raná: jen první výrobna, malá vojska, bez výzkumu. */
export function nahodnaBitva(d, R, navic = {}) {
  const [f, g] = d.split('-'),
    rana = R() < 0.25,
    pozdni = !rana && R() < 0.6,
    tech = rana ? 0 : pozdni ? (R() < 0.5 ? 1 : 2) : R() < 0.5 ? 0 : 1,
    A = smes(f, R, pozdni, rana ? 0.2 : 0.36, rana),
    B = smes(g, R, pozdni, rana ? 0.2 : 0.36, rana),
    obr = R() < 0.5,
    zapis = [],
    volby = { tech, faze: R(), sem: 1 + Math.floor(R() * 1e6), zapis };
  if (rana) Object.assign(volby, { prvni: 700 + 900 * R(), vlna: 250, vln: 2 });
  const v = obr ? -bitva(g, B, f, A, volby) : bitva(f, A, g, B, volby);
  if (obr) zapis.reverse();
  return { d, tech, p: rana ? -1 : +pozdni, v: +v.toFixed(3), A: zapis[0], B: zapis[1], ...navic };
}
function hraj() {
  uprav();
  const [dv = 'hut-priliv', n = '1000', sem = '1'] = arg.filter((q) => !q.startsWith('--')),
    R = nahoda(+sem * 7919 + 13);
  for (let i = 0; i < +n; i++) for (const d of dv.split(',')) console.log(JSON.stringify(nahodnaBitva(d, R)));
}
/** Řešení soustavy metodou nejmenších čtverců s malou pokutou za velikost (hřeben). */
export function nejmensi(X, y, pokuta) {
  const n = X[0].length,
    A = Array.from({ length: n }, () => new Float64Array(n + 1));
  X.forEach((r, k) => {
    for (let i = 0; i < n; i++)
      if (r[i]) {
        for (let j = 0; j < n; j++) A[i][j] += r[i] * r[j];
        A[i][n] += r[i] * y[k];
      }
  });
  for (let i = 0; i < n; i++) A[i][i] += Array.isArray(pokuta) ? pokuta[i] : pokuta;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
    [A[i], A[p]] = [A[p], A[i]];
    for (let k = 0; k < n; k++) {
      if (k === i || !A[k][i]) continue;
      const q = A[k][i] / A[i][i];
      for (let j = i; j <= n; j++) A[k][j] -= q * A[i][j];
    }
  }
  return A.map((r, i) => r[n] / r[i]);
}
const pary = (n) => Array.from({ length: n }, (_, i) => i).flatMap((i, _, l) => l.slice(i + 1).map((k) => [i, k]));
/** Z čeho model skládá výsledek: druh proti druhu a dvojice druhů ve vlastním vojsku. */
export const rysy = (x, y) => [
  ...x.flatMap((u) => y.map((w) => u * w)),
  ...pary(x.length).map(([i, k]) => 2 * x[i] * x[k]),
  ...pary(y.length).map(([i, k]) => -2 * y[i] * y[k]),
];
/** Koeficienty zpátky na tabulky: M (druh proti druhu ve směsi), QA a QB (souhra ve vlastním vojsku). */
export function tabulky(w, n, m) {
  const ctverec = (n, o) => {
    const Q = Array.from({ length: n }, () => Array(n).fill(0));
    pary(n).forEach(([i, k], q) => (Q[i][k] = Q[k][i] = w[o + q]));
    return Q;
  };
  return {
    M: Array.from({ length: n }, (_, i) => w.slice(i * m, i * m + m)),
    QA: ctverec(n, n * m),
    QB: ctverec(m, n * m + pary(n).length),
  };
}
/** Kolik rozdílů model vysvětlí (0–1) a průměrný výsledek. */
export function presnost(X, y, w) {
  const pr = y.reduce((s, v) => s + v, 0) / y.length,
    zb = X.reduce((s, r, i) => s + (y[i] - r.reduce((q, v, k) => q + v * w[k], 0)) ** 2, 0);
  return { r2: 1 - zb / y.reduce((s, v) => s + (v - pr) ** 2, 0), pr };
}
export function nauc(P, f, g) {
  const X = P.map((q) => rysy(podil(q.A, DRUHY[f]), podil(q.B, DRUHY[g]))),
    y = P.map((q) => q.v),
    w = nejmensi(X, y, 0.8);
  return { ...tabulky(w, DRUHY[f].length, DRUHY[g].length), ...presnost(X, y, w) };
}
const kvad = (x, Q) => x.reduce((s, u, i) => s + u * Q[i].reduce((q, v, k) => q + v * x[k], 0), 0);
const zasoba = new Map();
/** Vojska, ze kterých se vybírá (pořád stejná, aby se daly porovnat dva modely). */
function kandidati(f, pozdni, strop, kolik, jenPrvni) {
  const k = [f, pozdni, strop, kolik, jenPrvni].join();
  if (!zasoba.has(k)) {
    const R = nahoda(11);
    zasoba.set(
      k,
      Array.from({ length: kolik }, () => podil(smes(f, R, pozdni, strop, jenPrvni), DRUHY[f]))
    );
  }
  return zasoba.get(k);
}
/** Rovnováha: obě strany si vybírají vojsko co nejlíp, helia smí být nejvýš `strop` ceny. */
export function rovnovaha(m, f, g, pozdni, strop, kol = 700, kolik = 5000, jenPrvni = false) {
  const a = DRUHY[f],
    b = DRUHY[g],
    KA = kandidati(f, pozdni, strop, kolik, jenPrvni),
    KB = kandidati(g, pozdni, strop, kolik, jenPrvni),
    qa = KA.map((x) => kvad(x, m.QA)),
    qb = KB.map((y) => kvad(y, m.QB)),
    sa = a.map(() => 0),
    sb = b.map(() => 0);
  let ix = 0,
    iy = 0,
    x = KA[0],
    y = KB[0],
    kx = 0,
    ky = 0,
    v = 0;
  for (let k = 1; k <= kol; k++) {
    for (let i = 0; i < a.length; i++) sa[i] += (x[i] - sa[i]) / k;
    for (let j = 0; j < b.length; j++) sb[j] += (y[j] - sb[j]) / k;
    kx += (qa[ix] - kx) / k;
    ky += (qb[iy] - ky) / k;
    const My = a.map((_, i) => m.M[i].reduce((s, q, j) => s + q * sb[j], 0)),
      xM = b.map((_, j) => m.M.reduce((s, r, i) => s + r[j] * sa[i], 0));
    let bi = 0,
      bj = 0,
      bv = -1e9,
      bw = 1e9;
    KA.forEach((c, i) => {
      const h = qa[i] + c.reduce((s, u, q) => s + u * My[q], 0) - ky;
      if (h > bv) [bv, bi] = [h, i];
    });
    KB.forEach((c, j) => {
      const h = -qb[j] + c.reduce((s, u, q) => s + u * xM[q], 0) + kx;
      if (h < bw) [bw, bj] = [h, j];
    });
    x = KA[(ix = bi)];
    y = KB[(iy = bj)];
    v = (bv + bw) / 2;
  }
  return { v, a: sa, b: sb };
}
function model() {
  const cis = (jm, jinak) => {
      const i = arg.indexOf(jm);
      return i < 0 ? jinak : +arg.splice(i, 2)[1];
    },
    strop = cis('--helium', 0.2),
    zapis = arg.includes('--zapis'),
    iJson = arg.indexOf('--json'),
    json = iJson < 0 ? null : arg.splice(iJson, 2)[1],
    P = arg
      .filter((q) => !q.startsWith('--'))
      .flatMap((q) => readFileSync(q, 'utf8').split('\n'))
      .filter(Boolean)
      .map((l) => JSON.parse(l)),
    jm = (t) => UNITS[t].name.slice(0, 9),
    pct = (l, x) =>
      l
        .map((t, i) => [t, x[i]])
        .filter((q) => q[1] > 0.02)
        .sort((p, q) => q[1] - p[1])
        .map(([t, q]) => `${UNITS[t].name} ${Math.round(q * 100)}`)
        .join(', '),
    out = {},
    zprava = { bitev: P.length, dvojice: {} };
  for (const d of ['hut-priliv', 'priliv-chor', 'chor-hut']) {
    const [f, g] = d.split('-'),
      Q = P.filter((q) => q.d === d);
    if (Q.length < 200) continue;
    const m = (out[d] = nauc(
        Q.filter((q) => q.p >= 0),
        f,
        g
      )),
      rane = Q.filter((q) => q.p < 0);
    m.rane = rane.length > 100 ? nauc(rane, f, g) : m;
    console.log(`\n${d}: ${Q.length} bitev, průměr ${m.pr.toFixed(3)}, model vysvětlí ${Math.round(m.r2 * 100)} %`);
    console.log(''.padEnd(11) + DRUHY[g].map((t) => jm(t).padStart(10)).join(''));
    DRUHY[f].forEach((t, i) => console.log(jm(t).padEnd(11) + m.M[i].map((v) => v.toFixed(2).padStart(10)).join('')));
    for (const [co, pozdni, h, jenPrvni] of [
      ['raná fáze', false, 0.1, true],
      ['střední fáze', false, strop],
      ['pozdní fáze', true, strop],
      ['pozdní, helia dost', true, 0.36],
    ]) {
      const r = rovnovaha(jenPrvni ? m.rane : m, f, g, pozdni, h, 700, 5000, jenPrvni);
      (zprava.dvojice[d] ||= { r2: m.r2, faze: [] }).faze.push({
        jm: co,
        helium: h,
        v: +r.v.toFixed(3),
        a: pct(DRUHY[f], r.a),
        b: pct(DRUHY[g], r.b),
      });
      console.log(
        `  ${co.padEnd(19)} rovnováha ${r.v >= 0 ? '+' : ''}${r.v.toFixed(2)} | ${pct(DRUHY[f], r.a)}  ×  ${pct(DRUHY[g], r.b)}`
      );
    }
  }
  if (json) writeFileSync(json, JSON.stringify(zprava, null, 1) + '\n');
  if (zapis) ulozModel(out, P.length);
}
/**
 * Základní vojsko národa proti národu v každé fázi: rovnováha a k ní osmina od všeho, aby soupeř nestavěl jen dva druhy.
 * Raná fáze je napůl to, co vyhraje první střety, a napůl to, co se z první výrobny hodí později: ty jednotky přece budou žít dál.
 */
function zakladni(out) {
  const Z = {},
    cast = (kdo, x, l) => {
      const v = l.map((t) => x[DRUHY[kdo].indexOf(t)]),
        s = v.reduce((p, q) => p + q, 0) || 1;
      return v.map((q) => q / s);
    };
  for (const [d, m] of Object.entries(out)) {
    const [f, g] = d.split('-'),
      rana = rovnovaha(m.rane, f, g, false, 0.1, 700, 5000, true),
      stredni = rovnovaha(m, f, g, false, 0.18),
      pozdni = rovnovaha(m, f, g, true, 0.22);
    for (const [kdo, koho, k] of [
      [f, g, 'a'],
      [g, f, 'b'],
    ]) {
      const brzy = DRUHY[kdo].filter((t) => !POZDNI.has(t));
      Z[kdo + '-' + koho] = [
        [PRVNI[kdo], cast(kdo, rana[k], PRVNI[kdo]).map((q, i) => (q + cast(kdo, stredni[k], PRVNI[kdo])[i]) / 2)],
        [brzy, cast(kdo, stredni[k], brzy)],
        [DRUHY[kdo], pozdni[k]],
      ].map(([l, x]) => {
        const v = l.map((t) => 1 / (1 + 6 * helium(t))),
          s = v.reduce((p, q) => p + q, 0);
        return Object.fromEntries(l.map((t, i) => [t, Math.round(100 * (0.86 * x[i] + (0.14 * v[i]) / s))]));
      });
    }
  }
  return Z;
}
export function ulozModel(out, bitev) {
  const c = (M) => JSON.stringify(M.map((r) => r.map((v) => Math.round(v * 100)))),
    radky = (o, jak) =>
      Object.entries(o)
        .map(([d, m]) => `  '${d}': ${jak(m)},`)
        .join('\n'),
    Q = {};
  for (const [d, m] of Object.entries(out)) {
    Q[d] = m.QA;
    Q[d.split('-').reverse().join('-')] = m.QB;
  }
  writeFileSync(
    'src/data/souhra.js',
    `// Vyrobil tools/smesi.mjs z ${bitev} bitev náhodných směsí, ručně neupravovat. Podle těchhle tabulek soupeř nakupuje vojsko.
import { UNITS } from './units.js';
import { duel } from './vs.js';

const I = ${JSON.stringify(DRUHY)};
// co druh v řádku přidá smíšenému vojsku proti druhu ve sloupci, v procentech
const M = {
${radky(out, (m) => c(m.M))}
};
// jak se doplňují dva druhy v jednom vojsku; druhý národ je ten, proti komu stojí
const Q = {
${radky(Q, c)}
};
// základní vojsko podle fáze (jen první výrobna, s technickou stavbou, s letectvem a kolosy): podíly na ceně v procentech
const Z = {
${radky(zakladni(out), (m) => JSON.stringify(m))}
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
`
  );
}
export { podil, nahoda };
if (process.argv[1]?.endsWith('smesi.mjs')) {
  if (arg[0] === '--model') model();
  else hraj();
}

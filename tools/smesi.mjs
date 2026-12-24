// Smíšená vojska: tisíce bitev náhodných směsí za stejné peníze. Souboj dvou druhů o samotě totiž neřekne, co jednotka přidá
// vojsku (letadlo porazí tank, ale v bitvě ho dřív sestřelí pěchota vedle něj).
//   node tools/smesi.mjs hut-priliv,priliv-chor,chor-hut 1500 1 >> out/smesi.jsonl    odehraje 1 500 bitev na dvojici od semínka 1
//   … --kolem   nebere úplně náhodná vojska, ale obměny těch, která soupeř doopravdy staví (podle dnešní souhra.js): tam musí být model
//               přesný, protože si z něj vybírá, a každý výběr maxima si najde místo, kde se model plete ve svůj prospěch
//   node tools/smesi.mjs --model out/orakulum.jsonl out/smesi*.jsonl [--helium 0.2] [--zapis]   spočítá model a nejlepší vojska
// Model: výsledek = Σ aᵢbⱼMᵢⱼ + vlastní souhra jednotek (Q). S --zapis se uloží do src/data/souhra.js, podle něj soupeř nakupuje.
// Základní vojska bere z docs/mereni/orakulum.json: našlo je hledání ve skutečných bitvách, model sám je odhaduje hůř.
import { readFileSync, writeFileSync } from 'node:fs';
import { UNITS } from '../src/data/units.js';
import { obvykle } from '../src/data/souhra.js';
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
export function nahoda(sem) {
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
/** Obměna vojska, které soupeř staví: cestou od základu minulé fáze k základu téhle, podíly zašuměné, občas druh chybí nebo přibude. */
export function obmena(f, g, faze, R, strop) {
  const D = faze ? DRUHY[f].filter((t) => faze > 1 || !POZDNI.has(t)) : PRVNI[f];
  for (;;) {
    const u = faze ? R() : 1,
      Z = [obvykle(f, g, Math.max(0, faze - 1)), obvykle(f, g, faze)],
      m = {};
    let s = 0;
    for (const t of D) {
      const zak = (1 - u) * (Z[0][t] || 0) + u * (Z[1][t] || 0),
        sum = Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
      let v = zak * Math.exp(0.8 * sum);
      if (R() < 0.12) v = 0;
      if (R() < 0.12) v += 60 * R();
      if (v > 0) s += m[t] = v;
    }
    if (!(s > 0)) continue;
    let h = 0;
    for (const t in m) h += (m[t] /= s) * helium(t);
    for (const t in m) if (m[t] < 0.02) delete m[t];
    if (h <= strop && Object.keys(m).length) return m;
  }
}
const podil = (k, l) => {
  const s = Object.values(k).reduce((a, b) => a + b, 0);
  return l.map((t) => (k[t] || 0) / s);
};
const arg = process.argv.slice(2),
  KOLEM = arg.includes('--kolem'),
  NALEZENA = 'docs/mereni/orakulum.json';
/** Jedna bitva dvou náhodných směsí; vrátí záznam pro model. Každá čtvrtá je raná: jen první výrobna, malá vojska, bez výzkumu. */
function nahodnaBitva(d, R) {
  const [f, g] = d.split('-'),
    rana = R() < 0.25,
    pozdni = !rana && R() < (KOLEM ? 0.45 : 0.6),
    tech = rana ? 0 : pozdni ? (R() < 0.5 ? 1 : 2) : R() < 0.5 ? 0 : 1,
    vojsko = (x, y) =>
      KOLEM && R() < 0.85 ? obmena(x, y, rana ? 0 : 1 + pozdni, R, 0.32) : smes(x, R, pozdni, rana ? 0.2 : 0.36, rana),
    A = vojsko(f, g),
    B = vojsko(g, f),
    obr = R() < 0.5,
    zapis = [],
    volby = { tech, faze: R(), sem: 1 + Math.floor(R() * 1e6), zapis };
  if (rana) Object.assign(volby, { prvni: 700 + 900 * R(), vlna: 250, vln: 2 });
  const v = obr ? -bitva(g, B, f, A, volby) : bitva(f, A, g, B, volby);
  if (obr) zapis.reverse();
  return { d, tech, p: rana ? -1 : +pozdni, v: +v.toFixed(3), A: zapis[0], B: zapis[1] };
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
const rysy = (x, y) => [
  ...x.flatMap((u) => y.map((w) => u * w)),
  ...pary(x.length).map(([i, k]) => 2 * x[i] * x[k]),
  ...pary(y.length).map(([i, k]) => -2 * y[i] * y[k]),
];
/** Koeficienty zpátky na tabulky: M (druh proti druhu ve směsi), QA a QB (souhra ve vlastním vojsku). */
function tabulky(w, n, m) {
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
function presnost(X, y, w) {
  const pr = y.reduce((s, v) => s + v, 0) / y.length,
    zb = X.reduce((s, r, i) => s + (y[i] - r.reduce((q, v, k) => q + v * w[k], 0)) ** 2, 0);
  return { r2: 1 - zb / y.reduce((s, v) => s + (v - pr) ** 2, 0), pr };
}
function nauc(P, f, g) {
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
function rovnovaha(m, f, g, pozdni, strop, kol = 700, kolik = 5000, jenPrvni = false) {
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
    nalezena = JSON.parse(readFileSync(NALEZENA, 'utf8')),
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
    out = {};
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
      console.log(
        `  ${co.padEnd(19)} rovnováha ${r.v >= 0 ? '+' : ''}${r.v.toFixed(2)} | ${pct(DRUHY[f], r.a)}  ×  ${pct(DRUHY[g], r.b)}`
      );
    }
    console.log('  ' + shoda(m, ['stredni', 'pozdni'].map((jm) => nalezena[`${d} ${jm}`]).filter(Boolean), f, g));
  }
  if (zapis) ulozModel(out, P.length);
}
/** Jak dobře tabulka předpoví bitvy vojsk, která našlo hledání: soupeř se podle ní rozhoduje právě tam. */
function shoda(m, hry, f, g) {
  const Z = hry.flatMap((h) =>
      h.A.flatMap((a, i) => {
        const x = podil(a, DRUHY[f]);
        return h.B.map((b, j) => {
          const y = podil(b, DRUHY[g]);
          return [
            m.M.reduce((s, r, k) => s + x[k] * r.reduce((q, v, l) => q + v * y[l], 0), 0) +
              kvad(x, m.QA) -
              kvad(y, m.QB),
            h.M[i][j],
          ];
        });
      })
    ),
    pr = (k) => Z.reduce((s, q) => s + q[k], 0) / Z.length,
    [a, b] = [pr(0), pr(1)],
    s2 = (k, p) => Math.sqrt(Z.reduce((s, q) => s + (q[k] - p) ** 2, 0)),
    kor = Z.reduce((s, q) => s + (q[0] - a) * (q[1] - b), 0) / (s2(0, a) * s2(1, b)),
    odch = Z.reduce((s, q) => s + Math.abs(q[0] - q[1]), 0) / Z.length;
  return `proti ${Z.length} dvojicím nalezených vojsk: korelace ${kor.toFixed(2)}, obvyklá chyba ${odch.toFixed(2)}`;
}
/**
 * Osvědčená vojska národa proti národu v každé fázi a jak často se která hrají. Raná fáze: napůl to, co vyhraje první střety, a napůl
 * to, co se z první výrobny hodí později (ty jednotky přece budou žít dál). Střední a pozdní vojska našlo tools/orakulum.mjs.
 * Každé dostane špetku od všeho, aby soupeř nestavěl jen dva druhy a uměl uhnout.
 */
function zakladni(out) {
  const Z = {},
    nalezena = JSON.parse(readFileSync(NALEZENA, 'utf8')),
    spetka = (l, m, kolik) => {
      const v = l.map((t) => 1 / (1 + 6 * helium(t))),
        s = v.reduce((p, q) => p + q, 0);
      return Object.fromEntries(
        l.map((t, i) => [t, Math.round(100 * ((1 - kolik) * (m[t] || 0) + (kolik * v[i]) / s))])
      );
    },
    zPrvni = (kdo, m) => {
      const s = PRVNI[kdo].reduce((q, t) => q + (m[t] || 0), 0) || 1;
      return Object.fromEntries(PRVNI[kdo].map((t) => [t, (m[t] || 0) / s]));
    };
  for (const [d, m] of Object.entries(out)) {
    const [f, g] = d.split('-'),
      rana = rovnovaha(m.rane, f, g, false, 0.1, 700, 5000, true);
    for (const [kdo, koho, k, vojska, vahy] of [
      [f, g, 'a', 'A', 'x'],
      [g, f, 'b', 'B', 'y'],
    ]) {
      const hraje = (jm) => {
          const o = nalezena[`${d} ${jm}`],
            l = o[vojska]
              .map((v, i) => [o[vahy][i], v])
              .sort((p, q) => q[0] - p[0])
              .slice(0, 3)
              .filter((q) => q[0] > 0.08),
            s = l.reduce((p, q) => p + q[0], 0);
          return l.map(([w, v]) => [Math.round((100 * w) / s), v]);
        },
        stredni = hraje('stredni'),
        brzy = zPrvni(kdo, Object.fromEntries(DRUHY[kdo].map((t, i) => [t, rana[k][i]])));
      Z[kdo + '-' + koho] = [
        stredni.map(([w, v]) => {
          const pak = zPrvni(kdo, v);
          return [w, spetka(PRVNI[kdo], Object.fromEntries(PRVNI[kdo].map((t) => [t, (brzy[t] + pak[t]) / 2])), 0.1)];
        }),
        stredni.map(([w, v]) => [
          w,
          spetka(
            DRUHY[kdo].filter((t) => !POZDNI.has(t)),
            v,
            0.07
          ),
        ]),
        hraje('pozdni').map(([w, v]) => [w, spetka(DRUHY[kdo], v, 0.07)]),
      ];
    }
  }
  return Z;
}
function ulozModel(out, bitev) {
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
// osvědčená vojska podle fáze (jen první výrobna, s technickou stavbou, s letectvem a kolosy): [jak často, podíly na ceně v procentech]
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
`
  );
}
if (process.argv[1]?.endsWith('smesi.mjs')) {
  if (arg[0] === '--model') model();
  else hraj();
}

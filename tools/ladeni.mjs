// Ladění čísel jednotek: bitvy náhodných směsí (tools/smesi.mjs), ve kterých se navíc náhodně mění zadaná čísla. Z jednoho měření
// je pak vidět, co udělá každá změna sama i všechny dohromady, a hledá se nejmenší sada, po které jsou národy vyrovnané.
//   node tools/ladeni.mjs hraj ladeni.json 1600 1 >> out/ladeni.jsonl      1 600 bitev na dvojici od semínka 1
//   node tools/ladeni.mjs hledej ladeni.json out/ladeni*.jsonl [--helium 0.2]
//   node tools/ladeni.mjs zkus ladeni.json '{"tenor.hp":95}' out/ladeni*.jsonl    co model čeká od téhle úpravy
// ladeni.json: {"nytar.strepiny": [0.1, 0.4], …} rozsah, ve kterém se číslo smí hýbat; výchozí je to, co je teď v datech.
import { readFileSync } from 'node:fs';
import { UNITS } from '../src/data/units.js';
import {
  DRUHY,
  ulozModel,
  nahodnaBitva,
  nahoda,
  nejmensi,
  podil,
  presnost,
  rovnovaha,
  rysy,
  tabulky,
} from './smesi.mjs';

const DVOJICE = ['hut-priliv', 'priliv-chor', 'chor-hut'],
  [co, soubor, ...arg] = process.argv.slice(2),
  ROZSAH = JSON.parse(readFileSync(soubor, 'utf8')),
  KLICE = Object.keys(ROZSAH),
  kam = (k) => {
    const c = k.split('.'),
      posl = c.pop();
    let o = UNITS[c.shift()];
    for (const q of c) o = o[q] ||= {};
    return [o, posl];
  },
  TED = Object.fromEntries(KLICE.map((k) => [k, kam(k)[0][kam(k)[1]] ?? 0])),
  sirka = (k) => ROZSAH[k][1] - ROZSAH[k][0],
  nastav = (k, v) => {
    const [o, p] = kam(k);
    o[p] = v;
  },
  narod = (k) => UNITS[k.split('.')[0]].f;

function hraj([n = '500', sem = '1']) {
  const R = nahoda(+sem * 104729 + 7);
  for (let i = 0; i < +n; i++)
    for (const d of DVOJICE) {
      const z = {};
      for (const k of KLICE)
        if (d.includes(narod(k)) && R() < 0.5) nastav(k, (z[k] = +(ROZSAH[k][0] + R() * sirka(k)).toPrecision(3)));
      console.log(JSON.stringify(nahodnaBitva(d, R, { z })));
      for (const k in z) nastav(k, TED[k]);
    }
}
/** Model dvojice: tabulky pro dnešní čísla a ke každému klíči, o kolik se s ním pohne řádek nebo sloupec jeho jednotky. */
function nauc(P, d) {
  const [f, g] = d.split('-'),
    a = DRUHY[f],
    b = DRUHY[g],
    K = KLICE.filter((k) => d.includes(narod(k))),
    X = P.map((q) => {
      const x = podil(q.A, a),
        y = podil(q.B, b),
        r = rysy(x, y);
      for (const k of K) {
        const t = k.split('.')[0],
          s = ((q.z[k] ?? TED[k]) - TED[k]) / sirka(k),
          [kdo, proti] = narod(k) === f ? [x[a.indexOf(t)], y] : [y[b.indexOf(t)], x];
        r.push(s * kdo, ...proti.map((u) => s * kdo * u));
      }
      return r;
    }),
    y = P.map((q) => q.v),
    zaklad = rysy(podil(P[0].A, a), podil(P[0].B, b)).length,
    // společný účinek čísla se učí volně, odchylky proti jednotlivým soupeřům jen když je data opravdu ukážou
    pokuta = X[0].map((_, i) => (i < zaklad ? 0.8 : (i - zaklad) % 8 ? 5 : 0.5)),
    w = nejmensi(X, y, pokuta),
    D = {};
  K.forEach((k, i) => (D[k] = w.slice(zaklad + i * 8, zaklad + i * 8 + 8)));
  return { ...tabulky(w, a.length, b.length), ...presnost(X, y, w), D, f, g };
}
/** Tabulky dvojice po úpravě (z = posun každého čísla v násobcích rozsahu). */
function uprava(m, z) {
  const M = m.M.map((r) => [...r]);
  for (const k in m.D) {
    if (!z[k]) continue;
    const t = k.split('.')[0],
      [c, ...od] = m.D[k];
    if (narod(k) === m.f) od.forEach((v, j) => (M[DRUHY[m.f].indexOf(t)][j] += z[k] * (c + v)));
    else od.forEach((v, i) => (M[i][DRUHY[m.g].indexOf(t)] += z[k] * (c + v)));
  }
  return { M, QA: m.QA, QB: m.QB };
}
const nacti = (l) =>
    l
      .flatMap((q) => readFileSync(q, 'utf8').split('\n'))
      .filter((q) => q.startsWith('{'))
      .map((q) => JSON.parse(q)),
  FAZE = [
    ['raná', false, 0.5, true],
    ['střední', false, 0.9],
    ['pozdní', true, 1.15],
  ],
  // kam má která dvojice mířit (raná, střední, pozdní). Není to všude nula: Molot musí mít na začátku za stejné peníze navrch, protože
  // jeho dělníci stavějí místo těžby a vojska má v partii míň.
  CIL = { 'hut-priliv': [0.25, 0, 0], 'priliv-chor': [0.05, 0, 0], 'chor-hut': [0.15, 0.03, 0.03] };
function vysledky(modely, z, strop, presne) {
  return modely.flatMap((m) =>
    FAZE.map(([jm, pozdni, s, jenPrvni], i) => ({
      d: m.f + '-' + m.g,
      jm,
      cil: CIL[m.f + '-' + m.g][i],
      ...rovnovaha(
        uprava(jenPrvni ? m.rane : m, z),
        m.f,
        m.g,
        pozdni,
        strop * s,
        presne ? 700 : 220,
        presne ? 5000 : 900,
        jenPrvni
      ),
    }))
  );
}
/** Čím menší, tím lepší: vyrovnané dvojice v obou fázích, pestrá vojska a málo zásahů. */
function cena(V, z) {
  let c = 0;
  for (const r of V) {
    c += 100 * (r.v - r.cil) ** 2;
    if (r.jm !== 'raná') for (const s of [r.a, r.b]) c += 14 * Math.max(0, Math.max(...s) - 0.6) ** 2;
  }
  for (const k in z) c += 0.12 * z[k] * z[k] + 0.03 * Math.abs(z[k]);
  return c;
}
const cislo = (k, z) => +(TED[k] + z * sirka(k)).toPrecision(3),
  sestava = (f, s) =>
    DRUHY[f]
      .map((t, i) => [t, s[i]])
      .filter((q) => q[1] > 0.03)
      .sort((p, q) => q[1] - p[1])
      .map(([t, q]) => `${UNITS[t].name} ${Math.round(q * 100)}`)
      .join(', '),
  vypis = (V) => {
    for (const r of V) {
      const [f, g] = r.d.split('-');
      console.log(
        `  ${r.d.padEnd(12)} ${r.jm.padEnd(8)} ${r.v >= 0 ? '+' : ''}${r.v.toFixed(2)} | ${sestava(f, r.a)}  ×  ${sestava(g, r.b)}`
      );
    }
  };
function modelyZ(l) {
  const P = nacti(l);
  return DVOJICE.map((d) => {
    const Q = P.filter((q) => q.d === d),
      m = nauc(
        Q.filter((q) => q.p >= 0),
        d
      );
    m.rane = nauc(
      Q.filter((q) => q.p < 0),
      d
    );
    console.log(
      `${d}: ${Q.length} bitev, model vysvětlí ${Math.round(m.r2 * 100)} %, u raných ${Math.round(m.rane.r2 * 100)} %`
    );
    return m;
  });
}
function hledej(l) {
  const i = l.indexOf('--helium'),
    strop = i < 0 ? 0.2 : +l.splice(i, 2)[1],
    modely = modelyZ(l),
    R = nahoda(5);
  console.log('\nCo udělá posun na druhý konec rozsahu (společný účinek na celé vojsko z té jednotky, / v rané fázi):');
  for (const k of KLICE)
    console.log(
      `  ${k.padEnd(24)} ${TED[k]} v [${ROZSAH[k]}]  ` +
        modely
          .filter((m) => k in m.D)
          .map((m) =>
            [m, m.rane]
              .map((q) => (q.D[k][0] * (narod(k) === m.f ? 1 : -1)).toFixed(2))
              .join(' / ')
              .replace(/^/, `${m.f}-${m.g} `)
          )
          .join('   ')
    );
  let z = Object.fromEntries(KLICE.map((k) => [k, 0]));
  console.log('\nDnes:');
  vypis(vysledky(modely, z, strop, true));
  let c = cena(vysledky(modely, z, strop), z);
  const meze = (k, v) => {
    const lo = (ROZSAH[k][0] - TED[k]) / sirka(k),
      hi = (ROZSAH[k][1] - TED[k]) / sirka(k);
    return Math.min(hi, Math.max(lo, v));
  };
  for (let krok = 0, sil = 0.5; krok < 420; krok++) {
    if (krok % 140 === 139) sil /= 2;
    const q = { ...z };
    for (const k of KLICE) if (R() < 0.3) q[k] = R() < 0.25 ? 0 : meze(k, q[k] + (R() + R() - 1) * sil);
    const nova = cena(vysledky(modely, q, strop), q);
    if (nova < c) [z, c] = [q, nova];
  }
  console.log('\nNávrh:');
  vypis(vysledky(modely, z, strop, true));
  console.log(
    JSON.stringify(Object.fromEntries(KLICE.filter((k) => Math.abs(z[k]) > 0.04).map((k) => [k, cislo(k, z[k])])))
  );
}
function zkus([json, ...l]) {
  const zapis = l.includes('--zapis');
  l = l.filter((q) => q !== '--zapis');
  const U = JSON.parse(json),
    modely = modelyZ(l),
    z = Object.fromEntries(Object.keys(U).map((k) => [k, (U[k] - TED[k]) / sirka(k)]));
  vypis(vysledky(modely, z, 0.2, true));
  // předběžné tabulky pro soupeře; konečné patří z čerstvých bitev (tools/smesi.mjs --zapis)
  if (zapis)
    ulozModel(
      Object.fromEntries(modely.map((m) => [m.f + '-' + m.g, { ...uprava(m, z), rane: uprava(m.rane, z) }])),
      nacti(l).length
    );
}
({ hraj, hledej, zkus })[co](arg);

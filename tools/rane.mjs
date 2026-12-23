// Rané střety: směsi prvních dvou jednotek každého národa bez výzkumů, stejná cena, světlo i tma, malá i větší skupina.
// Z tabulky směs × směs spočítá cenu hry (co získá strana, která si směs vybírá nejlíp, jak to jde; 0 = rovnováha).
// node tools/rane.mjs [--tab] [--json soubor]      ceny všech tří dvojic, s --tab i tabulky zvlášť ve světle a ve tmě
// node tools/rane.mjs --uprav '{"topic.hp":95}'    totéž s jinými čísly, bez zápisu do dat (stejně jako u vojska.mjs)
// node tools/rane.mjs --hledej 300 [semínko]       tolik vteřin hledá čísla, při kterých vyjdou všechny dvojice nastejno
import { writeFileSync } from 'node:fs';
import { UNITS } from '../src/data/units.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { command } from '../src/sim/commands.js';
import { cenaHry } from './vojska.mjs';
import { uprav } from './uprava.mjs';

const mapa = buildMap({
    id: 't',
    w: 60,
    h: 40,
    sym: 1,
    seed: 3,
    biome: 'plane',
    ground: 1,
    shapes: [],
    ramps: [],
    bases: [],
    flora: 0,
    light: {},
  }),
  cena = (u) => u.cost[0] + u.cost[1] * 1.15,
  PRVNI = { hut: ['nytar', 'topic'], priliv: ['hejno', 'jezovka'], chor: ['tenor', 'sopran'] },
  DVOJICE = [
    ['hut', 'priliv'],
    ['priliv', 'chor'],
    ['chor', 'hut'],
  ],
  smes = (f, s) =>
    [
      [PRVNI[f][0], s],
      [PRVNI[f][1], 1 - s],
    ].filter((q) => q[1] > 0);

/** Jeden střet: −1…1, o kolik větší díl své ceny zachránila strana A. */
function stret(fa, a, fb, b, svetlo, rozpocet, odstup) {
  const W = new World(
      mapa,
      [
        { faction: fa, team: 0 },
        { faction: fb, team: 1 },
      ],
      { seed: 5, light: { lock: svetlo }, empty: true, noEnd: true }
    ),
    postav = (l, o) => {
      const sez = l
          .flatMap(([t, dil]) => Array(Math.round((rozpocet * dil) / cena(UNITS[t]))).fill(t))
          .sort((x, y) => UNITS[x].w.range - UNITS[y].w.range),
        sl = Math.ceil(Math.sqrt(sez.length * 2)),
        ids = sez.map((t, i) => {
          const x = 30 + (o ? 1 : -1) * (odstup / 2 + Math.floor(i / sl) * 1.1),
            u = W.addUnit(t, o, x, 20 + ((i % sl) - (sl - 1) / 2) * UNITS[t].r * 2.2);
          u.lesk = u.leskMax;
          return u.id;
        });
      return [ids, sez.reduce((s, t) => s + cena(UNITS[t]), 0)];
    },
    [A, va] = postav(a, 0),
    [B, vb] = postav(b, 1),
    zivi = (o) => W.units.filter((u) => u.owner === o && !u.dead),
    zbylo = (o) =>
      zivi(o).reduce(
        (s, u) => s + (u.def.temp ? 0 : cena(u.def) * (0.35 + (0.65 * (u.hp + u.lesk)) / (u.hpMax + u.leskMax))),
        0
      );
  command(W, 0, A, { t: 'amove', x: 30, z: 20 });
  command(W, 1, B, { t: 'amove', x: 30, z: 20 });
  for (let i = 1; i < 1300; i++) {
    W.step();
    W.events.length = 0;
    if (i % 20) continue;
    const z = [zivi(0), zivi(1)];
    if (!z[0].length || !z[1].length) break;
    if (i % 60 === 0)
      for (const o of [0, 1]) {
        const l = z[o].filter((u) => !u.order.t || u.order.t === 'idle').map((u) => u.id),
          c = z[1 - o][0];
        if (l.length) command(W, o, l, { t: 'amove', x: c.x, z: c.z });
      }
  }
  return zbylo(0) / va - zbylo(1) / vb;
}
export function tabulka(
  a,
  b,
  { podily = [0, 0.25, 0.5, 0.75, 1], svetla = [0, 1], boje = [500, 1000, 1600], odstupy = [10, 15] } = {}
) {
  return podily.map((s) =>
    podily.map((q) => {
      let r = 0,
        n = 0;
      for (const l of svetla)
        for (const c of boje)
          for (const o of odstupy) {
            r += stret(a, smes(a, s), b, smes(b, q), l, c, o);
            n++;
          }
      return r / n;
    })
  );
}
const prumer = (M) => M.flat().reduce((s, v) => s + v, 0) / M.length / M[0].length,
  kam = (klic) => {
    const k = klic.split('.'),
      posl = k.pop();
    return [k.reduce((q, x) => q[x], UNITS), posl];
  },
  cti = (k) => {
    const [o, p] = kam(k);
    return o[p] ?? 0;
  },
  pis = (k, v) => {
    const [o, p] = kam(k);
    o[p] = v;
  };

/** Meze, ve kterých hledání smí čísla měnit: od, do, krok. */
const MEZE = {
  'nytar.hp': [54, 66, 1],
  'nytar.w.dmg': [8, 10, 0.5],
  'topic.hp': [80, 115, 5],
  'topic.w.dmg': [8, 10, 0.5],
  'topic.w.bonus.lehky': [1, 5, 1],
  'topic.w.bok': [0.3, 0.7, 0.05],
  'hejno.hp': [68, 90, 1],
  'hejno.w.dmg': [7, 9, 0.5],
  'jezovka.hp': [82, 110, 2],
  'jezovka.w.dmg': [10, 14, 0.5],
  'tenor.hp': [78, 98, 2],
  'tenor.lesk': [48, 62, 2],
  'tenor.w.dmg': [15, 19, 0.5],
  'sopran.hp': [46, 60, 1],
  'sopran.lesk': [40, 54, 2],
  'sopran.w.dmg': [14, 18, 0.5],
};
function hledej(vterin, seminko) {
  let n = seminko;
  const nahoda = () => (n = (n * 16807) % 2147483647) / 2147483647,
    klice = Object.keys(MEZE),
    puvodni = Object.fromEntries(klice.map((k) => [k, cti(k)])),
    hodnot = (x) => {
      for (const k in x) pis(k, x[k]);
      let J = 0;
      const v = [];
      for (const [a, b] of DVOJICE) {
        const M = tabulka(a, b, { podily: [0, 0.3, 0.65, 1], boje: [500, 1200], odstupy: [12] }),
          c = cenaHry(M).v,
          p = prumer(M);
        v.push(c);
        J += c * c + 0.3 * p * p;
      }
      // co nejmenší změna proti tomu, co je v datech
      for (const k of klice) J += 0.006 * ((x[k] - puvodni[k]) / (MEZE[k][1] - MEZE[k][0])) ** 2;
      return [J, v];
    },
    konec = Date.now() + vterin * 1000;
  let x = { ...puvodni },
    [J, v] = hodnot(x);
  const vypis = () =>
    console.log(
      J.toFixed(3),
      v.map((q) => q.toFixed(2)).join(' '),
      JSON.stringify(Object.fromEntries(klice.filter((k) => x[k] !== puvodni[k]).map((k) => [k, x[k]])))
    );
  vypis();
  while (Date.now() < konec) {
    const y = { ...x };
    for (let i = 1 + Math.floor(nahoda() * 3); i > 0; i--) {
      const k = klice[Math.floor(nahoda() * klice.length)],
        [od, do_, krok] = MEZE[k],
        o = (nahoda() < 0.5 ? -1 : 1) * (1 + Math.floor(nahoda() * 3)) * krok;
      y[k] = +Math.min(do_, Math.max(od, y[k] + o)).toFixed(2);
    }
    const [j, w] = hodnot(y);
    if (j < J) {
      [J, v, x] = [j, w, y];
      vypis();
    }
  }
}
if (process.argv[1]?.endsWith('rane.mjs')) {
  const zmeny = uprav(),
    arg = process.argv.slice(2),
    za = (k) => (arg.includes(k) ? arg[arg.indexOf(k) + 1] : null);
  if (zmeny) console.log('zkušebně:', zmeny);
  const ven = {};
  if (arg.includes('--hledej')) hledej(+za('--hledej') || 300, +arg[arg.indexOf('--hledej') + 2] || 11);
  else
    for (const [a, b] of DVOJICE)
      for (const [jm, svetla] of arg.includes('--tab')
        ? [
            ['tma', [0]],
            ['světlo', [1]],
            ['obojí', [0, 1]],
          ]
        : [['', [0, 1]]]) {
        const M = tabulka(a, b, { svetla });
        if (svetla.length > 1) ven[`${a}-${b}`] = { M, v: cenaHry(M).v, prumer: prumer(M) };
        console.log(
          `${`${a}-${b} ${jm}`.trim().padEnd(20)} cena hry ${cenaHry(M).v.toFixed(2).padStart(5)} (kladná = lepší ${a}), průměr ${prumer(M).toFixed(2)}`
        );
        if (arg.includes('--tab'))
          M.forEach((r, i) =>
            console.log(
              `   ${UNITS[PRVNI[a][0]].name} ${String(i * 25).padStart(3)} % |${r.map((q) => q.toFixed(2).padStart(6)).join('')}`
            )
          );
      }
  if (za('--json')) writeFileSync(za('--json'), JSON.stringify(ven));
}

// Co který výzkum opravdu přidá v bitvě: náhodné sady výzkumů obou stran, vojska podle toho, co soupeř staví.
//   node tools/vyzkum.mjs 900 1 [--faze 1] >> out/vyzkum.jsonl      odehraje 900 bitev na dvojici od semínka 1 (asi 9 minut na jádro)
//   node tools/vyzkum.mjs --vysledek [--json soubor] out/vyzkum*.jsonl   přínos každého výzkumu proti oběma nepřátelům a za cenu
// Podle téhle tabulky je seřazené LAB v src/sim/ai_plany.js: každý národ zkoumá nejdřív to, co mu dá nejvíc za cenu.
import { readFileSync, writeFileSync } from 'node:fs';
import { UPGRADES } from '../src/data/upgrades.js';
import { nejmensi, nahoda, obmena } from './smesi.mjs';
import { bitva } from './vojska.mjs';
import { uprav } from './uprava.mjs';

const BOJ = {
    hut: ['utok1', 'utok2', 'pancir1', 'pancir2', 'hlaven', 'trist', 'pist', 'dilna', 'dalkomer'],
    priliv: ['utok1', 'utok2', 'pancir1', 'pancir2', 'proud', 'solna', 'jed', 'enzym', 'anaer', 'cara'],
    chor: ['utok1', 'utok2', 'lesk1', 'lesk2', 'tah', 'kvinta', 'imploze'],
  },
  DVOJICE = ['hut-priliv', 'priliv-chor', 'chor-hut'],
  cena = (id) => UPGRADES[id].cost[0] + UPGRADES[id].cost[1];

/** Náhodná sada: každý výzkum s poloviční šancí, druhý stupeň jen po prvním. */
function sada(f, R) {
  const l = [];
  for (const id of BOJ[f]) if (R() < 0.5 && (!UPGRADES[id].prev || l.includes(UPGRADES[id].prev))) l.push(id);
  return l;
}
function hraj(faze, n, sem) {
  uprav();
  const R = nahoda(sem * 104729 + 7);
  for (let i = 0; i < n; i++)
    for (const d of DVOJICE) {
      const [f, g] = d.split('-'),
        a = sada(f, R),
        b = sada(g, R),
        A = obmena(f, g, faze, R, 0.32),
        B = obmena(g, f, faze, R, 0.32),
        o = { faze: R(), sem: 1 + Math.floor(R() * 1e6) },
        v = i % 2 ? -bitva(g, B, f, A, { ...o, vyzkum: [b, a] }) : bitva(f, A, g, B, { ...o, vyzkum: [a, b] });
      console.log(JSON.stringify({ d, a, b, v: +v.toFixed(3) }));
    }
}
function vysledek(soubory, json) {
  const P = soubory.flatMap((s) =>
      readFileSync(s, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
    ),
    zisk = {};
  for (const d of DVOJICE) {
    const [f, g] = d.split('-'),
      Q = P.filter((q) => q.d === d),
      X = Q.map((q) => [1, ...BOJ[f].map((t) => +q.a.includes(t)), ...BOJ[g].map((t) => -q.b.includes(t))]),
      w = nejmensi(
        X,
        Q.map((q) => q.v),
        0.5
      );
    BOJ[f].forEach((t, i) => (((zisk[f] ||= {})[t] ||= {})[g] = w[1 + i]));
    BOJ[g].forEach((t, i) => (((zisk[g] ||= {})[t] ||= {})[f] = w[1 + BOJ[f].length + i]));
    console.log(`${d}: bitev ${Q.length}, bez výzkumu ${w[0].toFixed(2)}`);
  }
  for (const f in zisk) {
    const proti = Object.keys(BOJ).filter((k) => k !== f),
      za100 = (t) => ((proti.reduce((s, g) => s + zisk[f][t][g], 0) / 2) * 100) / cena(t),
      poradi = BOJ[f].toSorted((x, y) => za100(y) - za100(x));
    zisk[f].poradi = poradi.map((t) => ({ jmeno: UPGRADES[t].name[f], cena: cena(t), ...zisk[f][t] }));
    console.log(`\n${f}: přínos proti ${proti.join(', proti ')}, průměr za 100 surovin`);
    for (const t of poradi)
      console.log(
        '  ' +
          UPGRADES[t].name[f].padEnd(24) +
          t.padEnd(9) +
          String(cena(t)).padStart(4) +
          proti.map((g) => zisk[f][t][g].toFixed(2).padStart(8)).join('') +
          za100(t).toFixed(3).padStart(9)
      );
  }
  if (json)
    writeFileSync(json, JSON.stringify(Object.fromEntries(Object.entries(zisk).map(([f, z]) => [f, z.poradi]))) + '\n');
}
const arg = process.argv.slice(2),
  iJ = arg.indexOf('--json'),
  json = iJ < 0 ? '' : arg.splice(iJ, 2)[1],
  iF = arg.indexOf('--faze'),
  faze = iF < 0 ? 1 : +arg.splice(iF, 2)[1],
  [n = '900', sem = '1'] = arg.filter((q) => !q.startsWith('--'));
if (arg[0] === '--vysledek') vysledek(arg.slice(1), json);
else hraj(faze, +n, +sem);

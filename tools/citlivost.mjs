// Citlivost: jak se tabulka dlouhých bitev pohne, když se změní jedno číslo. Z pohybů pak najde sadu malých změn, po které má každé
// vojsko jasnou odpověď a národy zůstanou vyrovnané. Vyzkouší se vždycky celá sada znovu, tohle je jen odhad směru.
// node tools/citlivost.mjs mer <základ.json> <ven.jsonl> [--vic 3] [--jader 2]   změří všechny páky (jde přerušit a pustit znovu)
// node tools/citlivost.mjs hledej <základ.json> <ven.jsonl> [--cil 0.2]           navrhne sadu změn
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { SLOZENI, cenaHry, porovnej } from './vojska.mjs';
import { UNITS } from '../src/data/units.js';
import { FACTIONS } from '../src/data/factions.js';

const PAKY = {
    'topic.w.dmg': 10,
    'nytar.hp': 60,
    'beran.w.bonus.tezky': 17,
    'beran.hp': 262,
    'houfnice.w.bonus.tezky': 23,
    'magnet.w.bonus.obr': 21,
    'magnet.w.bonus.vzduch': 8,
    'vzducholod.w.dmg': 48,
    'vyhen.w.dmg': 42,
    'vyhen.hp': 770,
    'hejno.hp': 83,
    'jezovka.w.bonus.tezky': 6,
    'zelva.w.bonus.tezky': 8,
    'pistolnice.w.bonus.obr': 30,
    'pistolnice.w.bonus.lehky': 7,
    'manta.w.bonus.tezky': 7,
    'leviatan.hp': 950,
    'tenor.w.bonus.tezky': 6,
    'sopran.w.bonus.lehky': 7,
    'kanon.w.bonus.tezky': 12,
    'flazolet.w.dmg': 13.5,
    'requiem.w.dmg': 13,
    'requiem.hp': 380,
    'chor.ohen': 1.5,
  },
  DV = ['hut-priliv', 'priliv-chor', 'chor-hut'],
  [, , co, zaklad, ven] = process.argv,
  volba = (jm, jinak) => {
    const i = process.argv.indexOf(jm);
    return i < 0 ? jinak : +process.argv[i + 1];
  },
  dnes = (k) => {
    let o = { ...UNITS, ...FACTIONS };
    for (const q of k.split('.')) o = o?.[q];
    return o ?? (k.endsWith('ohen') ? 1 : 0);
  },
  Z = JSON.parse(readFileSync(zaklad, 'utf8')),
  hotovo = existsSync(ven)
    ? readFileSync(ven, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
    : [];
if (co === 'mer') {
  for (const [k, v] of Object.entries(PAKY)) {
    if (hotovo.some((h) => h.k === k && h.v === v)) continue;
    const u = k.split('.')[0],
      t0 = performance.now(),
      ma = (f, a) => (FACTIONS[u] ? f === u || SLOZENI[f][a].topic : SLOZENI[f][a][u]),
      jen = (f, a, g, b) =>
        FACTIONS[u] ? [f, g].includes(u) && (SLOZENI[f][a].topic || SLOZENI[g][b].topic) : ma(f, a) || ma(g, b),
      R = await porovnej(DV, {
        vic: volba('--vic', 3),
        jader: volba('--jader', availableParallelism()),
        argv: ['--uprav', JSON.stringify({ [k]: v })],
        jen,
      }),
      d = {};
    for (const q of DV)
      d[q] = R[q].M.map((r, i) => r.map((x, j) => (Number.isFinite(x) ? +(x - Z[q].M[i][j]).toFixed(4) : 0)));
    appendFileSync(ven, JSON.stringify({ k, v, z: dnes(k), d }) + '\n');
    const pr = DV.map((q) => d[q].flat().reduce((a, b) => a + b, 0) / d[q].flat().length);
    console.log(
      `${k} ${dnes(k)} → ${v}: průměrný posun ${DV.map((q, i) => q + ' ' + pr[i].toFixed(3)).join(', ')} (${((performance.now() - t0) / 1000).toFixed(0)} s)`
    );
  }
} else {
  // malé změny se sčítají: tabulka = základ + součet posunů × krok; krok 1 = celá změna z PAKY
  const CIL = volba('--cil', 0.2),
    POK = volba('--pokuta', 0.03),
    tab = (x) =>
      Object.fromEntries(
        DV.map((q) => [
          q,
          Z[q].M.map((r, i) => r.map((v, j) => v + hotovo.reduce((s, h, n) => s + x[n] * h.d[q][i][j], 0))),
        ])
      ),
    cena = (x) => {
      const T = tab(x);
      let c = 0;
      for (const q of DV) {
        const M = T[q],
          v = cenaHry(M, 1500).v;
        c += 14 * v * v;
        for (const r of M) c += Math.max(0, CIL + Math.min(...r)) ** 2 * 4;
        for (let j = 0; j < M[0].length; j++) c += Math.max(0, CIL - Math.max(...M.map((r) => r[j]))) ** 2 * 4;
      }
      // pokuta za každou změnu: měření jednoho políčka má šum kolem 0,05 a bez pokuty by hledání šum poslušně přepočítalo na čísla
      return c + POK * x.reduce((s, v) => s + v * v + 0.35 * Math.abs(v), 0);
    },
    mez = (h, v) =>
      Math.max(h.v > 30 ? -0.6 : Math.max(-0.6, h.v > h.z ? -h.z / (h.v - h.z || 1) : -0.6), Math.min(1.3, v));
  let nej = hotovo.map(() => 0),
    c = cena(nej),
    s = 0.5;
  console.log('výchozí cena', c.toFixed(3));
  for (let k = 0; k < 6000; k++) {
    const x = nej
        .map((v) => (Math.random() < 0.25 ? (Math.random() < 0.15 ? 0 : v + (Math.random() - 0.5) * 2 * s) : v))
        .map((v, n) => mez(hotovo[n], v)),
      q = cena(x);
    if (q < c) [nej, c] = [x, q];
    if (k % 1500 === 1499) s *= 0.55;
  }
  const uprava = {};
  hotovo.forEach((h, n) => {
    const v = h.z + (h.v - h.z) * nej[n];
    if (Math.abs(nej[n]) > 0.08) uprava[h.k] = +(Math.abs(h.v) > 30 ? Math.round(v) : Math.round(v * 2) / 2).toFixed(2);
  });
  console.log('odhad ceny', c.toFixed(3), '\n' + JSON.stringify(uprava));
  const T = tab(nej);
  for (const q of DV) {
    const [f, g] = q.split('-');
    console.log(q, 'cena hry', cenaHry(T[q]).v.toFixed(3));
    Object.keys(SLOZENI[f]).forEach((a, i) =>
      console.log(`  ${f} ${a}`.padEnd(22), 'nejlepší odpověď', (-Math.min(...T[q][i])).toFixed(2))
    );
    Object.keys(SLOZENI[g]).forEach((b, j) =>
      console.log(`  ${g} ${b}`.padEnd(22), 'nejlepší odpověď', Math.max(...T[q].map((r) => r[j])).toFixed(2))
    );
  }
}

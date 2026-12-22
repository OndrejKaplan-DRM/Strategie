// Změří souboje stejně drahých skupin a vyrobí src/data/vs.js: node tools/duely.mjs [-v]
import { writeFileSync } from 'node:fs';
import { UNITS } from '../src/data/units.js';
import { World } from '../src/sim/world.js';
import { command } from '../src/sim/commands.js';
import { buildMap } from '../src/sim/mapgen.js';
const V = process.argv.includes('-v'),
  ids = Object.values(UNITS)
    .filter((u) => !u.neutral)
    .filter((u) => u.w && !u.worker)
    .map((u) => u.id),
  def = {
    id: 'd',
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
  },
  map = buildMap(def),
  cost = (u) => u.cost[0] + u.cost[1] * 1.15;
export function duel(a, b, lock, budget, far) {
  const A = UNITS[a],
    B = UNITS[b],
    na = Math.max(1, Math.round(budget / cost(A))),
    nb = Math.max(1, Math.round(budget / cost(B)));
  const W = new World(
    map,
    [
      { faction: A.f, team: 0 },
      { faction: B.f, team: 1 },
    ],
    { seed: 5, light: { lock }, empty: true, noEnd: true }
  );
  const put = (t, o, n, x) => {
    const r = UNITS[t].r * 2.15,
      col = Math.ceil(Math.sqrt(n * 2)),
      l = [];
    for (let i = 0; i < n; i++)
      l.push(W.addUnit(t, o, x + (o ? 1 : -1) * Math.floor(i / col) * r, 20 + ((i % col) - (col - 1) / 2) * r).id);
    for (const i of l) {
      const u = W.get(i);
      u.lesk = u.leskMax;
    }
    return l;
  };
  const la = put(a, 0, na, 30 - far / 2),
    lb = put(b, 1, nb, 30 + far / 2);
  command(W, 0, la, { t: 'amove', x: 30, z: 20 });
  command(W, 1, lb, { t: 'amove', x: 30, z: 20 });
  const val = (o) => {
      let v = 0;
      for (const u of W.units)
        if (!u.dead && u.owner === o) v += (cost(u.def) * (u.hp + u.lesk)) / (u.hpMax + u.leskMax);
      return v;
    },
    a0 = na * cost(A),
    b0 = nb * cost(B);
  let n = 0;
  while (n++ < 20 * 75) {
    W.step();
    W.events.length = 0;
    if (n % 20 === 0) {
      const l = W.units.filter((u) => !u.dead);
      if (!l.some((u) => u.owner === 0) || !l.some((u) => u.owner === 1)) break;
      for (const u of l) if (u.order.t === 'idle' && !u.tgt) command(W, u.owner, [u.id], { t: 'amove', x: 30, z: 20 });
    }
  }
  return val(0) / a0 - val(1) / b0;
}
if (process.argv[1]?.endsWith('duely.mjs')) mereni();
function mereni() {
  const M = {};
  const t0 = Date.now();
  for (const a of ids) {
    M[a] = {};
    for (const b of ids) {
      if (a === b) {
        M[a][b] = 0;
        continue;
      }
      if (M[b]?.[a] !== undefined) {
        M[a][b] = -M[b][a];
        continue;
      }
      let s = 0,
        k = 0;
      const L = UNITS[a].f === 'hut' && UNITS[b].f === 'hut' ? [0.5] : [0, 1];
      for (const l of L)
        for (const far of [9, 15]) {
          s += duel(a, b, l, 900, far);
          k++;
        }
      M[a][b] = s / k;
    }
  }
  const out = {};
  for (const a of ids) {
    const o = ids.filter((b) => UNITS[b].f !== UNITS[a].f),
      g = o
        .filter((b) => M[a][b] > 0.22)
        .sort((x, y) => M[a][y] - M[a][x])
        .slice(0, 4),
      b = o
        .filter((q) => M[a][q] < -0.22)
        .sort((x, y) => M[a][x] - M[a][y])
        .slice(0, 4);
    out[a] = { g, b };
  }
  writeFileSync(
    'src/data/vs.js',
    '// Vyrobil tools/duely.mjs: souboje stejně drahých skupin ve světle i ve tmě. g = silná proti, b = slabá proti.\nexport const VS = ' +
      JSON.stringify(out).replace(/\},/g, '},\n ') +
      ';\n// Celá tabulka pro soupeře: výsledek v procentech, řádek proti sloupci.\nconst I = ' +
      JSON.stringify(ids) +
      ', T = ' +
      JSON.stringify(ids.map((a) => ids.map((b) => Math.round(M[a][b] * 100)))) +
      ';\nexport const duel = (a, b) => (T[I.indexOf(a)]?.[I.indexOf(b)] ?? 0) / 100;\n'
  );
  if (V) {
    const S = (x) => (x * 100).toFixed(0).padStart(5);
    console.log(' '.repeat(11) + ids.map((i) => i.slice(0, 4).padStart(5)).join(''));
    for (const a of ids)
      console.log(
        a.padEnd(11) +
          ids.map((b) => S(M[a][b])).join('') +
          '  Ø vs cizí ' +
          S(ids.filter((b) => UNITS[b].f !== UNITS[a].f).reduce((s, b, _, l) => s + M[a][b] / l.length, 0))
      );
  }
  for (const f of ['hut', 'priliv', 'chor'])
    for (const g of ['hut', 'priliv', 'chor'])
      if (f !== g) {
        const A = ids.filter((i) => UNITS[i].f === f),
          B = ids.filter((i) => UNITS[i].f === g);
        console.log(
          f,
          '×',
          g,
          ((A.reduce((s, a) => s + B.reduce((q, b) => q + M[a][b], 0), 0) / A.length / B.length) * 100).toFixed(0)
        );
      }
  console.log(((Date.now() - t0) / 1000).toFixed(0), 's');
}

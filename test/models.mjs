// Kontrola modelů bez prohlížeče: NaN, trojúhelníky, půdorysy staveb, každá póza zapíše všechny kosti.
import { MODELS } from '../src/gfx/models/index.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { UNITS } from '../src/data/units.js';
import { Pose } from '../src/gfx/batch.js';
let bad = 0,
  tris = 0;
const t0 = performance.now();
const rep = [];
for (const k in MODELS) {
  const t1 = performance.now(),
    a = MODELS[k].build().bake(),
    ms = performance.now() - t1,
    nan = [...a.pos].some(Number.isNaN) || [...a.uv].some(Number.isNaN);
  tris += a.tris;
  const d = BUILDINGS[k] || UNITS[k];
  const e = [];
  if (nan) e.push('NaN v síti');
  if (BUILDINGS[k] && a.R > d.size * 0.74) e.push(`přesahuje půdorys: R ${a.R.toFixed(2)} při hraně ${d.size}`);
  const data = new Float32Array(4 * 200).fill(NaN),
    P = new Pose(data);
  P.root(0, 0, 0, 0);
  P.rest = a.rest;
  if (MODELS[k].pose)
    for (const A of [
      {
        w: 1,
        v: 1,
        k: 0.3,
        T: 2,
        s: 0.4,
        work: 1,
        carry: 1,
        aim: 0.5,
        set: 1,
        hp: 0.6,
        cast: 0.5,
        chg: 1,
        prod: 1,
        lock: 1,
        alt: 1,
      },
      { w: 0, v: 0, k: -1, T: 0, s: 0, work: 0, carry: 0, aim: 0, set: 0, hp: 0, cast: 0, chg: 0, prod: 0 },
    ]) {
      data.fill(NaN);
      MODELS[k].pose(P, A, {});
      for (let i = 0; i < a.rest.length * 12; i++)
        if (Number.isNaN(data[i])) {
          e.push('póza nezapsala kost ' + Math.floor(i / 12));
          break;
        }
    }
  if (e.length) {
    bad++;
    console.log('✗', k, e.join('; '));
  }
  rep.push([k, a.tris, ms]);
}
for (const k of [...Object.keys(UNITS), ...Object.keys(BUILDINGS)])
  if (!MODELS[k]) {
    bad++;
    console.log('✗ chybí model', k);
  }
rep.sort((a, b) => b[2] - a[2]);
console.log(
  `${rep.length} modelů, ${tris} trojúhelníků, ${(performance.now() - t0).toFixed(0)} ms; nejpomalejší: ${rep
    .slice(0, 4)
    .map((r) => r[0] + ' ' + r[2].toFixed(0) + ' ms')
    .join(', ')}`
);
console.log(bad ? `CHYB: ${bad}` : 'v pořádku');
process.exit(bad ? 1 : 0);

// Kontrola vypečených modelů bez prohlížeče: soubory, NaN, rozpočet trojúhelníků, překryv v textuře, půdorysy, hlavně, úplnost póz.
import { existsSync, statSync } from 'node:fs';
import { BUILDINGS } from '../src/data/buildings.js';
import { UNITS } from '../src/data/units.js';
import { MODELS } from '../src/gfx/models/index.js';
import { overlap, pose, read, rubem, vertices } from '../tools/model_soubor.mjs';

const BUDGET = { u: 4200, b: 6500, svet: 3500, strazce: 5300 }; // trojúhelníků na kus
// největší podíl obrazu, kde je shora vidět dovnitř dílu; vrak má shozený pás, ten vnitřní stranu nemá schválně
const RUB = 0.01,
  RUB_KUS = { vrak: 0.03 };
const STAVY = [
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
  {
    w: 0,
    v: 0,
    k: -1,
    T: 0,
    s: 0,
    work: 0,
    carry: 0,
    aim: 0,
    set: 0,
    hp: 0,
    cast: 0,
    chg: 0,
    prod: 0,
    lock: 0,
    alt: 0,
  },
];
let bad = 0,
  tris = 0,
  kb = 0;
const top = [];
for (const k in MODELS) {
  const e = [],
    files = ['.bin', '_a.webp', '_d.webp'].map((x) => `assets/mod/${k}${x}`),
    miss = files.filter((f) => !existsSync(f));
  if (miss.length) {
    bad++;
    console.log('✗', k, 'chybí', miss.join(', '));
    continue;
  }
  const m = read(k),
    { h } = m,
    n = h.i / 3,
    d = BUILDINGS[k] || UNITS[k],
    names = new Set(h.bones.map((b) => b.n));
  tris += n;
  top.push([k, n]);
  for (const f of files) kb += statSync(f).size / 1024;
  if (m.index.length !== h.i || Math.max(...m.index) >= h.v) e.push('indexy mimo rozsah');
  if (n > BUDGET[BUILDINGS[k] ? 'b' : BUDGET[k] ? k : UNITS[k] ? 'u' : 'svet']) e.push(`${n} trojúhelníků`);
  const ov = overlap(m);
  if (ov > 0.004) e.push(`v textuře se překrývá ${(ov * 100).toFixed(1)} % ostrovů`);
  if (BUILDINGS[k] && h.R > d.size * 0.78) e.push(`přesahuje půdorys: R ${h.R.toFixed(2)} při hraně ${d.size}`);
  for (const q of ['muzzle', 'muzzle2']) {
    const z = MODELS[k][q],
      name = typeof z === 'string' ? z : Array.isArray(z) && typeof z[0] === 'string' ? z[0] : null;
    if (name && !names.has(name)) e.push(`${q}: kost ${name} v modelu není`);
  }
  for (const a of STAVY) {
    const D = pose(k, h, a),
      i = D.findIndex(Number.isNaN);
    if (i >= 0) {
      e.push(`póza nezapsala kost ${h.bones[(i / 12) | 0].n}`);
      break;
    }
    const y = Math.min(...vertices(m, D).map((p) => p[1]));
    if (UNITS[k] && !d.air && d.speed && y < -0.35) e.push(`noří se do země ${y.toFixed(2)}`);
  }
  // útesy mají záda ve skále, tam je díra v pořádku
  const rub = /^utes\d/.test(k) ? 0 : rubem(m, vertices(m, pose(k, h, STAVY[1])));
  if (rub > (RUB_KUS[k] || RUB)) e.push(`${(rub * 100).toFixed(1)} % obrazu ukazuje rub (díra ve stěně)`);
  if (e.length) {
    bad++;
    console.log('✗', k, [...new Set(e)].join('; '));
  }
}
for (const k of [...Object.keys(UNITS), ...Object.keys(BUILDINGS)])
  if (!MODELS[k]) {
    bad++;
    console.log('✗ chybí model', k);
  }
top.sort((a, b) => b[1] - a[1]);
console.log(
  `${top.length} modelů, ${tris} trojúhelníků, ${(kb / 1024).toFixed(1)} MB; největší: ${top
    .slice(0, 4)
    .map((r) => r.join(' '))
    .join(', ')}`
);
console.log(bad ? `CHYB: ${bad}` : 'v pořádku');
process.exit(bad ? 1 : 0);

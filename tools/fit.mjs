// Spočítá rámování ikon a portrétů ze skutečné pózy vypečených modelů: node tools/fit.mjs > src/data/fit.js
import { BUILDINGS } from '../src/data/buildings.js';
import { UNITS } from '../src/data/units.js';
import { MODELS } from '../src/gfx/models/index.js';
import { pose, read, vertices } from './model_soubor.mjs';

const FV = Math.tan((24 * Math.PI) / 360),
  out = {};
const still = {
  w: 0.6,
  v: 0,
  k: -1,
  T: 1.35,
  s: 0.35,
  work: 0,
  carry: 0,
  aim: 0.5,
  set: 0.6,
  hp: 1,
  cast: 0,
  chg: 0,
  prod: 1,
  lock: 0,
  alt: 0,
};
const num = (a, b) => a - b,
  at = (A, q) => A[Math.min(A.length - 1, Math.max(0, Math.round(q * (A.length - 1))))];

/** Promítnutí stejnou kamerou jako portrait.js; střed a vzdálenost se dohledají opakováním. */
function fit(v, H, pit, q0, q1) {
  const s = Math.sin(pit),
    c = Math.cos(pit);
  let tx = 0,
    ty = H * 0.5,
    D = H / FV;
  for (let n = 0; n < 24; n++) {
    const X = [],
      Y = [];
    for (const [x, y, z] of v) {
      const dy = y - ty,
        dep = D - (dy * s + z * c);
      X.push((x - tx) / dep / FV);
      Y.push((dy * c - z * s) / dep / FV);
    }
    X.sort(num);
    Y.sort(num);
    const x0 = at(X, q0),
      x1 = at(X, q1),
      y0 = at(Y, q0),
      y1 = at(Y, q1);
    tx += ((x0 + x1) / 2) * D * FV;
    ty += (((y0 + y1) / 2) * D * FV) / c;
    D *= Math.max((x1 - x0) / 2, (y1 - y0) / 2) / 0.9;
  }
  return [tx, ty, D];
}
for (const k in MODELS) {
  if (!UNITS[k] && !BUILDINGS[k]) continue;
  const bld = !!BUILDINGS[k],
    m = read(k),
    body = (yaw) => vertices(m, pose(k, m.h, still, yaw));
  const ic = bld ? fit(body(0), m.h.H, 0.62, 0.004, 0.996) : fit(body(0.62), m.h.H, 0.5, 0.012, 0.988),
    v = body(0.42),
    ys = v.map((p) => p[1]).sort(num),
    rs = v.map((p) => Math.hypot(p[0], p[2])).sort(num);
  out[k] = [...ic, at(ys, 0.01), at(ys, 0.99), at(rs, 0.97)].map((n) => +n.toFixed(2));
}
console.log(
  '// Vyrobil tools/fit.mjs: [střed x, střed y, vzdálenost pro ikonu, spodek, vršek, poloměr v póze]\nexport const FIT = ' +
    JSON.stringify(out).replace(/\],/g, '],\n ') +
    ';'
);

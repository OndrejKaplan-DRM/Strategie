// Spočítá rámování ikon a portrétů ze skutečné pózy vypečených modelů: node tools/dev/fit.mjs > src/data/fit.js
import { readFileSync, existsSync } from 'node:fs';
import { MODELS } from '../../src/gfx/models/index.js';
import { BUILDINGS } from '../../src/data/buildings.js';
import { UNITS } from '../../src/data/units.js';
import { Pose } from '../../src/gfx/pose.js';

const FV = Math.tan((24 * Math.PI) / 360),
  out = {},
  miss = [];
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

/** Vrcholy a kosti ze souboru modelu (bez textur). */
function read(id) {
  const f = readFileSync(`assets/mod/${id}.bin`),
    b = f.buffer.slice(f.byteOffset, f.byteOffset + f.length),
    hl = new DataView(b).getUint32(0, true),
    h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl)));
  let o = 4 + hl;
  const P = new Int16Array(b.slice(o, o + h.v * 8));
  o += h.v * 8 + h.v * 4 + h.v * 4 + h.v * 4;
  return { h, P, B: new Uint8Array(b, o, h.v * 4) };
}
function posed(id, yaw) {
  const { h, P, B } = read(id),
    D = new Float32Array(12 * (h.bones.length + 2)),
    p = new Pose(D),
    bi = Object.fromEntries(h.bones.map((q, i) => [q.n, i])),
    d = MODELS[id],
    o = [];
  p.root(0, 0, 0, yaw);
  p.rest = h.bones;
  if (d.pose) d.pose(p, still, {}, bi);
  else for (let i = 0; i < h.bones.length; i++) p.j(i);
  const mul = (bone, X, Y, Z) => {
    const b = bone * 12,
      r = h.bones[bone].a,
      x = X - r[0],
      y = Y - r[1],
      z = Z - r[2];
    return [
      D[b] * x + D[b + 1] * y + D[b + 2] * z + D[b + 3],
      D[b + 4] * x + D[b + 5] * y + D[b + 6] * z + D[b + 7],
      D[b + 8] * x + D[b + 9] * y + D[b + 10] * z + D[b + 11],
    ];
  };
  for (let i = 0; i < h.v; i++) {
    const x = (P[i * 4] / 32767) * h.sc,
      y = (P[i * 4 + 1] / 32767) * h.sc,
      z = (P[i * 4 + 2] / 32767) * h.sc,
      a = mul(B[i * 4], x, y, z);
    if (!h.skin) {
      o.push(a);
      continue;
    }
    const w = B[i * 4 + 2] / 255,
      c = mul(B[i * 4 + 1], x, y, z);
    o.push([a[0] + (c[0] - a[0]) * w, a[1] + (c[1] - a[1]) * w, a[2] + (c[2] - a[2]) * w]);
  }
  return { v: o, H: h.H };
}
/** Promítnutí stejnou kamerou jako portrait.js; střed a vzdálenost se dohledají opakováním. */
function fit(id, yaw, pit, q0, q1) {
  const { v, H } = posed(id, yaw),
    s = Math.sin(pit),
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
    X.sort((m, k) => m - k);
    Y.sort((m, k) => m - k);
    const at = (A, q) => A[Math.min(A.length - 1, Math.max(0, Math.round(q * (A.length - 1))))],
      x0 = at(X, q0),
      x1 = at(X, q1),
      y0 = at(Y, q0),
      y1 = at(Y, q1);
    tx += ((x0 + x1) / 2) * D * FV;
    ty += (((y0 + y1) / 2) * D * FV) / c;
    D *= Math.max((x1 - x0) / 2, (y1 - y0) / 2) / 0.9;
  }
  return [tx, ty, D].map((n) => +n.toFixed(2));
}
for (const k in MODELS) {
  const d = UNITS[k] || BUILDINGS[k];
  if (!d) continue;
  if (!existsSync(`assets/mod/${k}.bin`)) {
    miss.push(k);
    continue;
  }
  const bld = !!BUILDINGS[k];
  const ic = fit(k, bld ? 0 : 0.62, bld ? 0.62 : 0.5, bld ? 0.004 : 0.012, bld ? 0.996 : 0.988),
    { v } = posed(k, 0.42),
    ys = v.map((p) => p[1]).sort((m, n) => m - n),
    rs = v.map((p) => Math.hypot(p[0], p[2])).sort((m, n) => m - n);
  out[k] = [
    ...ic,
    ys[Math.round(ys.length * 0.01)],
    ys[Math.round(ys.length * 0.99)],
    rs[Math.round(rs.length * 0.97)],
  ].map((n) => +n.toFixed(2));
}
if (miss.length) console.error('chybí:', miss.join(' '));
console.log(
  '// Vyrobil tools/dev/fit.mjs: [střed x, střed y, vzdálenost pro ikonu, spodek, vršek, poloměr v póze]\nexport const FIT = ' +
    JSON.stringify(out).replace(/\],/g, '],\n ') +
    ';'
);

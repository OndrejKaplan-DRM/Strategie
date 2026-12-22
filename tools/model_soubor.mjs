// Čtení vypečeného modelu v Node (bez textur): sdílí ho test/models.mjs a tools/fit.mjs.
import { readFileSync } from 'node:fs';
import { MODELS } from '../src/gfx/models/index.js';
import { Pose } from '../src/gfx/pose.js';

/** Hlavička, polohy vrcholů (i16×4), kosti (u8×4) a indexy ze souboru assets/mod/<id>.bin. */
export function read(id) {
  const f = readFileSync(`assets/mod/${id}.bin`),
    b = f.buffer.slice(f.byteOffset, f.byteOffset + f.length),
    n = new DataView(b).getUint32(0, true);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))),
    o = 4 + n,
    bon = o + h.v * 20,
    idx = bon + h.v * 4;
  const pos = new Int16Array(b.slice(o, o + h.v * 8)),
    bones = new Uint8Array(b, bon, h.v * 4),
    uv = new Uint16Array(b.slice(o + h.v * 16, bon)),
    index = new (h.v < 65536 ? Uint16Array : Uint32Array)(b.slice(idx));
  return { h, pos, bones, uv, index };
}
/** Podíl textury, na který míří víc než jeden trojúhelník (ostrovy přes sebe). Kopie dílů sdílejí texturu schválně, počítají se jednou. */
export function overlap({ h, uv, index }, N = 768) {
  const grid = new Uint8Array(N * N),
    seen = new Set(),
    edge = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
  let over = 0,
    cover = 0;
  for (let i = 0; i < h.i; i += 3) {
    const p = [0, 1, 2].map((k) => [uv[index[i + k] * 2], uv[index[i + k] * 2 + 1]]),
      key = p
        .map((q) => q.join())
        .sort()
        .join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    const [a, b, c] = p.map((q) => q.map((v) => (v / 65535) * N)),
      s = Math.sign(edge(a, b, c[0], c[1]));
    if (!s) continue;
    const lim = (k, f) => f(a[k], b[k], c[k]),
      x1 = Math.min(N - 1, Math.ceil(lim(0, Math.max))),
      y1 = Math.min(N - 1, Math.ceil(lim(1, Math.max)));
    for (let y = Math.max(0, Math.floor(lim(1, Math.min))); y <= y1; y++)
      for (let x = Math.max(0, Math.floor(lim(0, Math.min))); x <= x1; x++) {
        const X = x + 0.5,
          Y = y + 0.5;
        if (s * edge(a, b, X, Y) <= 0.03 || s * edge(b, c, X, Y) <= 0.03 || s * edge(c, a, X, Y) <= 0.03) continue;
        cover++;
        if (grid[y * N + x]++) over++;
      }
  }
  return over / Math.max(1, cover);
}
/** Matice kostí v dané póze; data se předem naplní NaN, aby šlo poznat vynechanou kost. */
export function pose(id, h, a, yaw = 0) {
  const D = new Float32Array(12 * h.bones.length).fill(NaN),
    p = new Pose(D),
    bi = Object.fromEntries(h.bones.map((q, i) => [q.n, i])),
    d = MODELS[id];
  p.root(0, 0, 0, yaw);
  p.rest = h.bones;
  if (d.pose) d.pose(p, a, {}, bi);
  else for (let i = 0; i < h.bones.length; i++) p.j(i);
  return D;
}
/** Vrcholy ve světě pro danou pózu. */
export function vertices({ h, pos, bones }, D) {
  const mul = (i, X, Y, Z) => {
    const b = i * 12,
      r = h.bones[i].a,
      x = X - r[0],
      y = Y - r[1],
      z = Z - r[2];
    return [0, 4, 8].map((k) => D[b + k] * x + D[b + k + 1] * y + D[b + k + 2] * z + D[b + k + 3]);
  };
  const out = [];
  for (let i = 0; i < h.v; i++) {
    const c = [0, 1, 2].map((k) => (pos[i * 4 + k] / 32767) * h.sc),
      a = mul(bones[i * 4], ...c);
    if (!h.skin) {
      out.push(a);
      continue;
    }
    const w = 1 - bones[i * 4 + 2] / 255,
      b = mul(bones[i * 4 + 1], ...c);
    out.push(a.map((v, k) => v + (b[k] - v) * w));
  }
  return out;
}

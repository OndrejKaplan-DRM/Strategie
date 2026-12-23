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
/**
 * Podíl obrazu, kde je shora první vidět rub plochy (0–1). Hra rub nekreslí, takže je tam díra: buď je díl naruby, nebo čištění
 * skrytých ploch vyhodilo stěnu, která vidět je. Šest pohledů ve výšce herní kamery, hloubka po bodech.
 */
export function rubem({ h, index }, V, N = 150) {
  let rub = 0,
    vse = 0;
  for (const [az, el] of [
    [35, 50],
    [125, 40],
    [215, 50],
    [305, 40],
    [80, 65],
    [260, 65],
  ]) {
    const a = (az * Math.PI) / 180,
      e = (el * Math.PI) / 180,
      d = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)],
      r = [Math.cos(a), 0, -Math.sin(a)],
      u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]],
      dot = (A, B) => A[0] * B[0] + A[1] * B[1] + A[2] * B[2],
      P = V.map((p) => [dot(r, p), dot(u, p), dot(d, p)]),
      kraj = (k, f) => P.reduce((m, p) => f(m, p[k]), P[0][k]),
      x0 = kraj(0, Math.min),
      y0 = kraj(1, Math.min),
      s = (N - 2) / Math.max(kraj(0, Math.max) - x0, kraj(1, Math.max) - y0),
      Z = new Float32Array(N * N).fill(-1e9),
      F = new Int8Array(N * N);
    for (let i = 0; i < h.i; i += 3) {
      const [A, B, C] = [0, 1, 2].map((k) => {
          const p = P[index[i + k]];
          return [(p[0] - x0) * s, (p[1] - y0) * s, p[2]];
        }),
        D = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      if (Math.abs(D) < 1e-6) continue;
      const lim = (k, f, g) => Math.max(0, Math.min(N - 1, f(g(A[k], B[k], C[k])))),
        X1 = lim(0, Math.ceil, Math.max),
        Y1 = lim(1, Math.ceil, Math.max);
      for (let y = lim(1, Math.floor, Math.min); y <= Y1; y++)
        for (let x = lim(0, Math.floor, Math.min); x <= X1; x++) {
          const w1 = ((x - A[0]) * (C[1] - A[1]) - (y - A[1]) * (C[0] - A[0])) / D,
            w2 = ((B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (x - A[0])) / D;
          if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue;
          const z = A[2] + (B[2] - A[2]) * w1 + (C[2] - A[2]) * w2,
            k = y * N + x;
          if (z > Z[k]) {
            Z[k] = z;
            F[k] = D > 0 ? 1 : -1;
          }
        }
    }
    for (const f of F) {
      if (f) vse++;
      if (f < 0) rub++;
    }
  }
  return rub / Math.max(1, vse);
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

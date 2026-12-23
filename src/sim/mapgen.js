// Z popisu mapy (tvary, rampy, základny, souměrnost) vyrobí výšky, průchodnost a rozmístění.
import { TAU, fbm2, noise2, hyp, clamp, rng, smooth, wrapA } from '../core/math.js';

export const STEP = 2.8; // výška jednoho patra
export const PAD = 18; // okraj mimo herní pole (jen pro oko)

/** Souměrné obrazy bodu: kam se na mapě otočí totéž místo pro dalšího hráče. První je vždy bod sám. */
export function obrazy({ w, h, sym }) {
  const same = (x, z) => [x, z];
  if (sym === 1) return [same];
  if (sym === 4) return [same, (x, z) => [w - z, x], (x, z) => [w - x, h - z], (x, z) => [z, h - x]];
  return [same, (x, z) => [w - x, h - z]];
}
export function buildMap(def) {
  const { w, h } = def,
    sym = def.sym,
    seed = def.seed || 1;
  const same = (x, z) => [x, z]; // sym 1 = nesouměrná mapa pro tažení
  const imgs =
    sym === 1
      ? [same]
      : sym === 4
        ? [same, (x, z) => [z, w - x], (x, z) => [w - x, h - z], (x, z) => [h - z, x]]
        : [same, (x, z) => [w - x, h - z]];
  const rotOf = sym === 4 ? [0, 1, 2, 3].map((k) => (k * Math.PI) / 2) : [0, Math.PI];
  const back = obrazy(def);
  const FW = 2 * w + 1,
    FH = 2 * h + 1;
  const lvl = new Float32Array(FW * FH),
    ramp = new Uint8Array(FW * FH),
    hgt = new Float32Array(FW * FH);

  const inside = (s, x, z) => {
    const nz = (s.n ?? 1.3) * (fbm2(x * 0.16 + 31, z * 0.16 + 7, seed + 3, 3) - 0.5) * 2;
    if (s.k === 'blob') {
      let dx = x - s.x,
        dz = z - s.z;
      if (s.rot) {
        const c = Math.cos(s.rot),
          n = Math.sin(s.rot),
          t = dx * c + dz * n;
        dz = -dx * n + dz * c;
        dx = t;
      }
      const p = s.p || 2.6,
        ax = Math.abs(dx) / s.rx,
        az = Math.abs(dz) / s.rz;
      const m = Math.min(s.rx, s.rz),
        r = Math.pow(Math.pow(ax, p) + Math.pow(az, p), 1 / p);
      return (r - 1) * m + nz < 0;
    }
    let bd = 1e9; // lomená čára s tloušťkou
    for (let i = 0; i + 1 < s.pts.length; i++) {
      const [ax, az] = s.pts[i],
        [bx, bz] = s.pts[i + 1],
        vx = bx - ax,
        vz = bz - az,
        t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
      bd = Math.min(bd, hyp(x - ax - vx * t, z - az - vz * t));
    }
    return bd - s.w + nz < 0;
  };
  const levelAt = (x, z) => {
    let l = def.ground ?? 1;
    for (const s of def.shapes)
      for (const im of imgs) {
        const [a, b] = im(x, z);
        if (inside(s, a, b)) {
          l = s.lv;
          break;
        }
      }
    return l;
  };
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) lvl[j * FW + i] = levelAt(i / 2, j / 2);
  // změkčení hran útesů
  const tmp = new Float32Array(lvl);
  for (let j = 1; j < FH - 1; j++)
    for (let i = 1; i < FW - 1; i++) {
      const k = j * FW + i;
      let s = 0;
      s +=
        lvl[k] * 4 +
        (lvl[k - 1] + lvl[k + 1] + lvl[k - FW] + lvl[k + FW]) * 2 +
        lvl[k - FW - 1] +
        lvl[k - FW + 1] +
        lvl[k + FW - 1] +
        lvl[k + FW + 1];
      tmp[k] = s / 16;
    }
  const H = (l) => (l - 1) * STEP;
  for (let j = 0; j < FH; j++)
    for (let i = 0; i < FW; i++) {
      const k = j * FW + i,
        x = i / 2,
        z = j / 2;
      let v = H(tmp[k]);
      for (const r of def.ramps)
        for (const im of imgs) {
          const [a, b] = im(x, z),
            vx = r.x1 - r.x0,
            vz = r.z1 - r.z0,
            L = hyp(vx, vz),
            t = ((a - r.x0) * vx + (b - r.z0) * vz) / (L * L),
            s = Math.abs((a - r.x0) * vz - (b - r.z0) * vx) / L;
          if (t < -0.12 || t > 1.12 || s > r.w / 2) continue;
          v =
            H(r.l0) +
            (H(r.l1) - H(r.l0)) * smooth(0, 1, clamp(t, 0, 1)) * 0.35 +
            (H(r.l1) - H(r.l0)) * clamp(t, 0, 1) * 0.65;
          ramp[k] = 1;
        }
      hgt[k] = v + (ramp[k] ? 0 : 0);
    }
  // pole
  const n = w * h,
    lev = new Uint8Array(n),
    stat = new Uint8Array(n),
    flat = new Uint8Array(n),
    rmp = new Uint8Array(n);
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      let lo = 1e9,
        hi = -1e9,
        av = 0,
        rr = 0;
      for (let b = 0; b < 3; b++)
        for (let a = 0; a < 3; a++) {
          const k = (z * 2 + b) * FW + x * 2 + a,
            v = hgt[k];
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
          av += v;
          rr += ramp[k];
        }
      const i = z * w + x;
      av /= 9;
      lev[i] = clamp(Math.round(av / STEP + 1), 0, 4);
      rmp[i] = rr >= 5 ? 1 : 0;
      const water = av < -0.75 * STEP * 0.8;
      stat[i] = hi - lo > (rr ? 1.05 : 0.85) || water || x === 0 || z === 0 || x === w - 1 || z === h - 1 ? 1 : 0;
      flat[i] = !stat[i] && hi - lo < 0.22 && !rr ? 1 : 0;
    }
  // jemné zvlnění země (jen pro oko, pravidla ho neřeší)
  for (let j = 0; j < FH; j++)
    for (let i = 0; i < FW; i++) {
      const k = j * FW + i,
        x = i / 2,
        z = j / 2;
      hgt[k] +=
        (fbm2(x * 0.11, z * 0.11, seed + 9, 3) - 0.5) * 0.55 * (ramp[k] ? 0.35 : 1) +
        (noise2(x * 0.9, z * 0.9, seed + 5) - 0.5) * 0.07;
    }

  // základny
  const trees = [],
    wells = [],
    starts = [],
    bases = [],
    props = [];
  const cell = (v) => Math.floor(v) + 0.5;
  for (const b of def.bases) {
    b.trees = [];
    b.wellsAt = [];
    const N = b.n || 8,
      span = b.span || 2.35,
      R = 7;
    for (let i = 0; i < N; i++) {
      const a = b.ang - span / 2 + (span * i) / (N - 1),
        r = R + (i % 2 ? 0.75 : 0);
      let x = cell(b.x + Math.cos(a) * r),
        z = cell(b.z + Math.sin(a) * r);
      while (b.trees.some((t) => t[0] === x && t[1] === z)) {
        x += Math.sign(Math.cos(a)) || 1;
      }
      b.trees.push([x, z]);
    }
    const wn = b.w ?? 2;
    for (let i = 0; i < wn; i++) {
      const s = i ? -1 : 1,
        a = b.ang + s * (span / 2 + 0.62),
        r = 7.6;
      b.wellsAt.push([cell(b.x + Math.cos(a) * r), cell(b.z + Math.sin(a) * r)]);
    }
  }
  const order = [...def.bases];
  for (let k = 0; k < imgs.length; k++)
    for (const b of order) {
      if (b.once && k >= b.once) continue;
      const f = back[k],
        [x, z] = f(b.x, b.z),
        id = bases.length,
        B = { x, z, ang: wrapA(b.ang + rotOf[k]), trees: [], wells: [], start: -1, id, kind: b.kind || '' };
      for (const [a, c] of b.trees) {
        const [tx, tz] = f(a, c);
        B.trees.push({ x: tx, z: tz });
        trees.push({ x: tx, z: tz, amt: b.rich ? 1500 : 1100 });
      }
      for (const [a, c] of b.wellsAt) {
        const [tx, tz] = f(a, c);
        B.wells.push({ x: tx, z: tz });
        wells.push({ x: tx, z: tz });
      }
      if (b.start) {
        B.start = starts.length;
        starts.push({ x, z });
      }
      bases.push(B);
    }
  for (const q of def.wells || [])
    for (let k = 0; k < imgs.length; k++) {
      if (q.once && k >= q.once) continue;
      const [x, z] = back[k](q.x, q.z);
      wells.push({ x, z });
    }
  // rekvizity – překážky
  for (const q of def.props || [])
    for (let k = 0; k < imgs.length; k++) {
      if (q.once && k >= q.once) continue;
      const [x, z] = back[k](q.x, q.z),
        r = q.r ?? 1;
      props.push({ t: q.t, x, z, r, s: q.s ?? 1, rot: (q.rot ?? 0) + rotOf[k], block: true });
      for (let b = Math.floor(z - r); b <= Math.floor(z + r); b++)
        for (let a = Math.floor(x - r); a <= Math.floor(x + r); a++)
          if (hyp(a + 0.5 - x, b + 0.5 - z) < r + 0.15 && a > 0 && b > 0 && a < w && b < h) {
            stat[b * w + a] = 1;
            flat[b * w + a] = 0;
          }
    }
  // drobná květena (neblokuje)
  const R = rng(seed * 77 + 5),
    flora = [];
  const clearOf = (x, z, d) => bases.every((b) => hyp(b.x - x, b.z - z) > d);
  for (let i = 0; i < (def.flora || 900); i++) {
    const x = R.range(2, w - 2),
      z = R.range(2, h - 2),
      k = (z | 0) * w + (x | 0);
    if (stat[k] || rmp[k] || lev[k] === 0) continue;
    const den = fbm2(x * 0.09, z * 0.09, seed + 41, 3);
    if (den < 0.44 && R() < 0.85) continue;
    if (!clearOf(x, z, 4.4)) continue;
    flora.push({ x, z, s: R.range(0.6, 1.25), r: R() * TAU, k: R(), d: den });
  }
  const heightAt = (x, z) => {
    const fx = clamp(x * 2, 0, FW - 1.001),
      fz = clamp(z * 2, 0, FH - 1.001),
      i = fx | 0,
      j = fz | 0,
      a = fx - i,
      b = fz - j,
      k = j * FW + i;
    return (hgt[k] * (1 - a) + hgt[k + 1] * a) * (1 - b) + (hgt[k + FW] * (1 - a) + hgt[k + FW + 1] * a) * b;
  };
  const mista = (def.mista || []).flatMap((q, g) =>
    imgs.map((f) => {
      const [x, z] = f(q.x, q.z);
      return { x, z, r: q.r || 4.5, g, k: q.k };
    })
  );
  return {
    mista,
    id: def.id,
    name: def.name,
    def,
    w,
    h,
    FW,
    FH,
    hgt,
    lev,
    stat: stat,
    flat,
    rmp,
    trees,
    wells,
    starts,
    bases,
    props,
    flora,
    heightAt,
    light: def.light,
    biome: def.biome,
    seed,
  };
}

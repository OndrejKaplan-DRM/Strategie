// Stavebnice modelů: tvary → jedna síť s kostmi, materiálem, zapečeným zastíněním a vlněním.
import { hash2 } from '../core/math.js';

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s] };
const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];           // 3×4 po řádcích
function mm(a, b) { const o = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); return o; }
function trs(t, r, s) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(r[0]), Math.sin(r[0]), Math.cos(r[1]), Math.sin(r[1]), Math.cos(r[2]), Math.sin(r[2])];
  const m = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx];
  return [m[0] * s[0], m[1] * s[1], m[2] * s[2], t[0], m[3] * s[0], m[4] * s[1], m[5] * s[2], t[1], m[6] * s[0], m[7] * s[1], m[8] * s[2], t[2]];
}

/** Materiály: e svit, g lesk, t týmová barva, d vzor (0 nic, 1 kov, 2 kůže, 3 sklo). */
export class Builder {
  constructor(seed = 1) { this.V = []; this.T = []; this.M = I(); this.st = []; this.seed = seed; this.k = 0; this.color = [1, 1, 1]; this.mt = { e: 0, g: 0.3, t: 0, d: 1 }; this.bn = 0; this.wv = [0, 0, 0, 0]; this.wfn = null; this.edge = 0.35; this.jit = 0.05; this.rest = []; }
  // stav
  col(h, j) { this.color = hex(h); if (j !== undefined) this.jit = j; return this; }
  mat(o) { this.mt = { ...this.mt, ...o }; return this; }
  bone(i) { this.bn = i; return this; }
  /** Zavede kloub i na rodiči p s klidovou polohou o (v souřadnicích rodiče) a začne do něj kreslit. */
  joint(i, p, o = [0, 0, 0]) { const a = p >= 0 ? this.rest[p].a : [0, 0, 0]; this.rest[i] = { p, o, a: [a[0] + o[0], a[1] + o[1], a[2] + o[2]] }; this.bn = i; return this; }
  wave(x, y, z, p = 0) { this.wv = [x, y, z, p]; this.wfn = null; return this; }
  waveFn(f) { this.wfn = f; return this; }
  push() { this.st.push([this.M, this.color, this.mt, this.bn, this.wv, this.wfn, this.edge, this.jit]); return this; }
  pop() { [this.M, this.color, this.mt, this.bn, this.wv, this.wfn, this.edge, this.jit] = this.st.pop(); return this; }
  at(t, r, s, fn) { this.push(); if (typeof r === 'function') { fn = r; r = [0, 0, 0]; s = 1; } else if (typeof s === 'function') { fn = s; s = 1; } this.M = mm(this.M, trs(t, r || [0, 0, 0], typeof s === 'number' ? [s, s, s] : s)); fn(this); return this.pop(); }
  /** Zrcadlí podle roviny x = 0. fn(strana) */
  mir(fn) { for (const s of [1, -1]) { this.push(); this.M = mm(this.M, trs([0, 0, 0], [0, 0, 0], [s, 1, 1])); fn(s); this.pop(); } return this; }
  ring(n, fn, off = 0) { for (let i = 0; i < n; i++) this.at([0, 0, 0], [0, (i / n) * Math.PI * 2 + off, 0], () => fn(i, this)); return this; }
  // síť
  vert(p, n, uv, tint = 1, glow = 0) {
    const M = this.M, x = M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3], y = M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7], z = M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11];
    // normály přes kofaktory (kvůli nerovnoměrnému měřítku a zrcadlení)
    const c = [M[5] * M[10] - M[6] * M[9], M[6] * M[8] - M[4] * M[10], M[4] * M[9] - M[5] * M[8], M[2] * M[9] - M[1] * M[10], M[0] * M[10] - M[2] * M[8], M[1] * M[8] - M[0] * M[9], M[1] * M[6] - M[2] * M[5], M[2] * M[4] - M[0] * M[6], M[0] * M[5] - M[1] * M[4]];
    const dt = M[0] * c[0] + M[1] * c[1] + M[2] * c[2], sg = dt < 0 ? -1 : 1;
    const N = V.norm([(c[0] * n[0] + c[1] * n[1] + c[2] * n[2]) * sg, (c[3] * n[0] + c[4] * n[1] + c[5] * n[2]) * sg, (c[6] * n[0] + c[7] * n[1] + c[8] * n[2]) * sg]);
    const w = this.wfn ? this.wfn([x, y, z]) : this.wv;
    this.V.push({ p: [x, y, z], n: N, uv: uv || null, c: this.color.map((q) => Math.min(1, q * tint * this.jt)), e: Math.min(1, this.mt.e + glow), g: this.mt.g, t: this.mt.t, d: this.mt.d, b: this.bn, w });
    return this.V.length - 1;
  }
  j() { this.jt = 1 + (hash2(this.k++, this.seed, 3) - 0.5) * 2 * this.jit; }
  tri(a, b, c) { const M = this.M, det = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[1] * (M[4] * M[10] - M[6] * M[8]) + M[2] * (M[4] * M[9] - M[5] * M[8]); if (det < 0) this.T.push(a, c, b); else this.T.push(a, b, c); }
  /** Plochý mnohoúhelník (konvexní), body proti směru hodin. */
  poly(pts, tint = 1, glow = 0) { const n = V.norm(V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0]))); const k = pts.map((p) => this.vert(p, n, null, tint, glow)); for (let i = 1; i + 1 < k.length; i++) this.tri(k[0], k[i], k[i + 1]); return this; }
  /** Kvádr se zkosenými hranami, střed v počátku. top = zúžení horní stěny [x, z]. */
  box(w, h, d, b = 0.04, top = [1, 1], sh = [0, 0]) {
    this.j(); const X = w / 2, Y = h / 2, Z = d / 2; b = Math.min(b, X * 0.6, Y * 0.6, Z * 0.6);
    const P = (sx, sy, sz, ax) => { const k = sy > 0 ? top : [1, 1], o = sy > 0 ? sh : [0, 0]; let x = sx * (X - (ax === 0 ? 0 : b)), y = sy * (Y - (ax === 1 ? 0 : b)), z = sz * (Z - (ax === 2 ? 0 : b)); return [x * k[0] + o[0], y, z * k[1] + o[1]]; };
    const E = 1 + this.edge;
    // stěny
    for (const s of [1, -1]) {
      const f = (a) => (s > 0 ? a : a.reverse());
      this.poly(f([P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0)]));
      this.poly(f([P(-1, s, -1, 1), P(-1, s, 1, 1), P(1, s, 1, 1), P(1, s, -1, 1)]));
      this.poly(f([P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2)]));
    }
    if (b > 0.004) {
      for (const a of [1, -1]) for (const c of [1, -1]) {
        const o = (l, r) => (r ? l : l.reverse());
        this.poly(o([P(a, c, -1, 0), P(a, c, -1, 1), P(a, c, 1, 1), P(a, c, 1, 0)], a * c > 0), E);
        this.poly(o([P(a, -1, c, 2), P(a, -1, c, 0), P(a, 1, c, 0), P(a, 1, c, 2)], a * c < 0 ? false : true), E);
        this.poly(o([P(-1, a, c, 1), P(-1, a, c, 2), P(1, a, c, 2), P(1, a, c, 1)], a * c > 0), E);
        for (const q of [1, -1]) this.poly(o([P(a, c, q, 0), P(a, c, q, 1), P(a, c, q, 2)], a * c * q > 0), E * 1.05);
      }
    }
    return this;
  }
  /** Rotační těleso z profilu [[r, y], …] zdola nahoru. */
  lathe(prof, seg = 12, o = {}) {
    this.j(); const sm = o.smooth ?? false, a0 = o.a0 || 0, a1 = o.a1 ?? Math.PI * 2, full = a1 - a0 > 6.28, n = prof.length, fn = o.fn;
    const pt = (i, j) => { const a = a0 + ((a1 - a0) * j) / seg; let [r, y] = prof[i]; if (fn) { const q = fn(a, i / (n - 1), r, y); r = q[0]; y = q[1]; } return [Math.sin(a) * r, y, Math.cos(a) * r]; };
    if (sm) {
      const g = []; const P = []; for (let i = 0; i < n; i++) { P.push([]); for (let j = 0; j <= seg; j++) P[i].push(pt(i, j)); }
      for (let i = 0; i < n; i++) { g.push([]); for (let j = 0; j <= seg; j++) {
        const jl = j === 0 ? (full ? seg - 1 : 0) : j - 1, jr = j === seg ? (full ? 1 : seg) : j + 1, du = V.sub(P[i][jr], P[i][jl]), dv = V.sub(P[Math.min(n - 1, i + 1)][j], P[Math.max(0, i - 1)][j]); let N = V.cross(du, dv);
        if (Math.hypot(...N) < 1e-7) N = [0, prof[i][1] >= prof[Math.floor(n / 2)][1] ? 1 : -1, 0];
        g[i].push(this.vert(P[i][j], V.norm(N), [(j / seg) * (o.u || 3), (i / (n - 1)) * (o.v || 1)], o.tint ? o.tint(i / (n - 1), j / seg) : 1, o.glow ? o.glow(i / (n - 1), j / seg) : 0)); } }
      for (let i = 0; i + 1 < n; i++) for (let j = 0; j < seg; j++) { this.tri(g[i][j], g[i][j + 1], g[i + 1][j + 1]); this.tri(g[i][j], g[i + 1][j + 1], g[i + 1][j]); }
    } else for (let i = 0; i + 1 < n; i++) for (let j = 0; j < seg; j++) {
      const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j), t = o.tint ? o.tint((i + 0.5) / (n - 1), j / seg) : 1, gl = o.glow ? o.glow((i + 0.5) / (n - 1), j / seg) : 0;
      if (prof[i][0] < 1e-4) this.poly([a, c, d], t, gl); else if (prof[i + 1][0] < 1e-4) this.poly([a, b, c], t, gl); else this.poly([a, b, c, d], t, gl);
    }
    return this;
  }
  /** Válec od y = 0 nahoru se zkosenou hranou a víkem. */
  cyl(r0, r1, h, seg = 10, b = 0.03, cap = 3) {
    b = Math.min(b, h * 0.3, r0 * 0.5 + 1e-3, r1 * 0.5 + 1e-3); const E = this.edge, p = [];
    if (cap & 1) p.push([0, 0]); p.push([Math.max(0, r0 - b), 0]); if (b > 0.002) p.push([r0, b]); if (b > 0.002) p.push([r1, h - b]); p.push([Math.max(0, r1 - b), h]); if (cap & 2) p.push([0, h]);
    const k = (cap & 1 ? 1 : 0); this.lathe(p, seg, { tint: (v) => { const i = Math.floor(v * (p.length - 1)); return b > 0.002 && (i === k || i === p.length - 2 - (cap & 2 ? 1 : 0)) ? 1 + E : 1; } }); return this;
  }
  ball(r, seg = 10, o = {}) { const n = Math.max(4, Math.round(seg * 0.6)), p = []; const y0 = o.y0 ?? -1, y1 = o.y1 ?? 1; for (let i = 0; i <= n; i++) { const a = Math.asin(y0) + ((Math.asin(y1) - Math.asin(y0)) * i) / n; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return this.lathe(p, seg, { smooth: true, ...o }); }
  /** Trubka podél křivky. rad = číslo nebo funkce(t). */
  tube(pts, rad, seg = 7, o = {}) {
    this.j(); const n = pts.length, R = typeof rad === 'function' ? rad : () => rad, sm = o.smooth ?? true, rings = [], fl = o.flat || 1; let up = null;
    for (let i = 0; i < n; i++) {
      const t = V.norm(V.sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])); if (!up) up = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const s = V.norm(V.cross(up, t)); up = V.norm(V.cross(t, s)); const r = R(i / (n - 1)), ring = [];
      for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2 + (o.off || 0), c = Math.cos(a), q = Math.sin(a), N = V.add(V.mul(s, c), V.mul(up, q)); ring.push({ p: V.add(pts[i], V.add(V.mul(s, c * r), V.mul(up, q * r * fl))), n: V.norm(V.add(V.mul(s, c), V.mul(up, q / fl))), N }); } rings.push(ring);
    }
    if (sm) { const g = rings.map((r, i) => r.map((v, j) => this.vert(v.p, v.n, [(j / seg) * (o.u || 1), (i / (n - 1)) * (o.v || 2)], o.tint ? o.tint(i / (n - 1), j / seg) : 1, o.glow ? o.glow(i / (n - 1), j / seg) : 0))); for (let i = 0; i + 1 < n; i++) for (let j = 0; j < seg; j++) { this.tri(g[i][j], g[i][j + 1], g[i + 1][j + 1]); this.tri(g[i][j], g[i + 1][j + 1], g[i + 1][j]); } }
    else for (let i = 0; i + 1 < n; i++) for (let j = 0; j < seg; j++) this.poly([rings[i][j].p, rings[i][j + 1].p, rings[i + 1][j + 1].p, rings[i + 1][j].p], o.tint ? o.tint((i + 0.5) / (n - 1), j / seg) : 1, o.glow ? o.glow((i + 0.5) / (n - 1), j / seg) : 0);
    if (o.cap !== false) { if (R(0) > 0.01) this.poly(rings[0].slice(0, seg).map((v) => v.p).reverse()); if (R(1) > 0.01) this.poly(rings[n - 1].slice(0, seg).map((v) => v.p), 1, o.capGlow || 0); }
    return this;
  }
  /** Vytažený obrys v rovině XY, tloušťka podél Z, zkosená hrana. */
  ext(shape, d, b = 0.03) {
    this.j(); const c = shape.reduce((a, p) => [a[0] + p[0] / shape.length, a[1] + p[1] / shape.length], [0, 0]), Z = d / 2, n = shape.length;
    const ins = shape.map((p) => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1, k = Math.max(0, 1 - b / l); return [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]; }), E = 1 + this.edge;
    this.poly(ins.map((p) => [p[0], p[1], Z])); this.poly(ins.map((p) => [p[0], p[1], -Z]).reverse());
    for (let i = 0; i < n; i++) { const a = shape[i], q = shape[(i + 1) % n], A = ins[i], Q = ins[(i + 1) % n], z = Z - b; this.poly([[a[0], a[1], -z], [q[0], q[1], -z], [q[0], q[1], z], [a[0], a[1], z]]); this.poly([[a[0], a[1], z], [q[0], q[1], z], [Q[0], Q[1], Z], [A[0], A[1], Z]], E); this.poly([[A[0], A[1], -Z], [Q[0], Q[1], -Z], [q[0], q[1], -z], [a[0], a[1], -z]], E); }
    return this;
  }
  /** Krystal: hranol se dvěma hroty. */
  gem(n, r, h0, h1, o = {}) { const m = o.mid ?? 0; const p = [[0, -h0], [r * (o.r0 ?? 1), -m], [r, m], [0, h1]]; return this.lathe(m ? p : [[0, -h0], [r, 0], [0, h1]], n, { tint: (v, u) => 0.82 + 0.36 * hash2(Math.floor(u * n), Math.floor(v * 3), this.k), ...o }); }
  torus(R, r, sR = 16, sr = 6, o = {}) { const p = []; const a0 = o.a0 || 0, a1 = o.a1 ?? Math.PI * 2; for (let i = 0; i <= sR; i++) { const a = a0 + ((a1 - a0) * i) / sR; p.push([Math.sin(a) * R, 0, Math.cos(a) * R]); } return this.tubeLoop(p, r, sr, o, a1 - a0 > 6.28); }
  tubeLoop(pts, r, seg, o, closed) {
    this.j(); const n = pts.length, rings = []; for (let i = 0; i < n; i++) { const a = pts[closed ? (i - 1 + n - 1) % (n - 1) : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % (n - 1) : Math.min(n - 1, i + 1)], t = V.norm(V.sub(b, a)), up = [0, 1, 0], s = V.norm(V.cross(up, t)), ring = []; for (let j = 0; j <= seg; j++) { const q = (j / seg) * Math.PI * 2, N = V.add(V.mul(s, Math.cos(q)), V.mul(up, Math.sin(q) * (o.flat || 1))); ring.push([V.add(pts[i], V.mul(N, r)), V.norm(N)]); } rings.push(ring); }
    if (o.smooth === false) { for (let i = 0; i + 1 < n; i++) for (let j = 0; j < seg; j++) this.poly([rings[i][j][0], rings[i][j + 1][0], rings[i + 1][j + 1][0], rings[i + 1][j][0]]); return this; }
    const g = rings.map((q, i) => q.map((v, j) => this.vert(v[0], v[1], [(i / n) * 6, j / seg]))); for (let i = 0; i + 1 < n; i++) for (let j = 0; j < seg; j++) { this.tri(g[i][j], g[i][j + 1], g[i + 1][j + 1]); this.tri(g[i][j], g[i + 1][j + 1], g[i + 1][j]); }
    return this;
  }
  /** Parametrická plocha fn(u, v) → [x, y, z], volitelně oboustranná. */
  surf(fn, nu, nv, o = {}) {
    this.j(); const P = []; for (let i = 0; i <= nu; i++) { P.push([]); for (let j = 0; j <= nv; j++) P[i].push(fn(i / nu, j / nv)); }
    const side = (f) => { const g = P.map((r, i) => r.map((p, j) => { const du = V.sub(P[Math.min(nu, i + 1)][j], P[Math.max(0, i - 1)][j]), dv = V.sub(P[i][Math.min(nv, j + 1)], P[i][Math.max(0, j - 1)]); let N = V.norm(V.cross(du, dv)); if (f < 0) N = V.mul(N, -1); return this.vert(f < 0 && o.thick ? V.add(p, V.mul(N, o.thick * (o.tf ? o.tf(i / nu, j / nv) : 1))) : p, N, [(i / nu) * (o.u || 2), (j / nv) * (o.v || 2)], (o.tint ? o.tint(i / nu, j / nv) : 1) * (f < 0 ? o.under ?? 0.75 : 1), o.glow ? o.glow(i / nu, j / nv, f) : 0); })); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (f > 0) { this.tri(g[i][j], g[i + 1][j], g[i + 1][j + 1]); this.tri(g[i][j], g[i + 1][j + 1], g[i][j + 1]); } else { this.tri(g[i][j], g[i + 1][j + 1], g[i + 1][j]); this.tri(g[i][j], g[i][j + 1], g[i + 1][j + 1]); } } };
    side(1); if (o.two !== false) side(-1); return this;
  }
  rivets(list, r = 0.025) { this.push(); this.edge = 0; for (const p of list) this.at(p, () => this.ball(r, 4, { y0: 0 })); return this.pop(); }

  /** Sloučí vrcholy, dopočte zastínění a vrátí typovaná pole. */
  bake(o = {}) {
    if (!this.rest.length) this.joint(0, -1); const rest = this.rest; for (const v of this.V) { const a = rest[v.b].a; v.q = [v.p[0] + a[0], v.p[1] + a[1], v.p[2] + a[2]]; }
    const vs = this.V, map = new Map(), idx = new Uint32Array(this.T.length), out = [];
    const q = (v) => Math.round(v * 800);
    vs.forEach((v, i) => { const k = q(v.p[0]) + ',' + q(v.p[1]) + ',' + q(v.p[2]) + ',' + Math.round(v.n[0] * 40) + ',' + Math.round(v.n[1] * 40) + ',' + Math.round(v.n[2] * 40) + ',' + v.b + ',' + Math.round(v.c[0] * 255) + ',' + Math.round(v.c[1] * 255) + ',' + Math.round(v.e * 99) + ',' + (v.t * 9 | 0) + ',' + v.d; let j = map.get(k); if (j === undefined) { j = out.length; map.set(k, j); out.push(v); } v.i = j; });
    for (let i = 0; i < this.T.length; i++) idx[i] = vs[this.T[i]].i;
    const n = out.length, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), mat = new Uint8Array(n * 4), wav = new Float32Array(n * 4), uv = new Float32Array(n * 2), bon = new Uint8Array(n);
    const ao = o.ao === false ? null : bakeAO(out, idx, o); let R = 0, H = 0;
    out.forEach((v, i) => {
      pos.set(v.p, i * 3); nor.set([v.n[0] * 127, v.n[1] * 127, v.n[2] * 127, 0], i * 4); let a = ao ? ao[i] : 1; if (v.e > 0.5) a = Math.max(a, 0.8);
      col.set([v.c[0] * 255, v.c[1] * 255, v.c[2] * 255, a * 255], i * 4); mat.set([v.e * 255, v.g * 255, v.t * 255, v.d * 60], i * 4); wav.set(v.w, i * 4); bon[i] = v.b;
      let u = v.uv; if (!u) { const ax = Math.abs(v.n[0]), ay = Math.abs(v.n[1]), az = Math.abs(v.n[2]); u = ay > ax && ay > az ? [v.p[0], v.p[2]] : ax > az ? [v.p[2], v.p[1]] : [v.p[0], v.p[1]]; }
      uv.set(u, i * 2); R = Math.max(R, Math.hypot(v.q[0], v.q[2])); H = Math.max(H, v.q[1]);
    });
    return { pos, nor, col, mat, wav, uv, bon, idx: n < 65536 ? new Uint16Array(idx) : idx, tris: idx.length / 3, verts: n, R, H, rest };
  }
}
/** Zastínění: model se převede na hrubou mřížku a z každého vrcholu se nahmatá, kolik nebe vidí. */
function bakeAO(vs, idx, o) {
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const v of vs) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v.q[k]); hi[k] = Math.max(hi[k], v.q[k]); }
  const ext = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1, N = o.aoRes || 30, c = ext / N, pad = 2, dim = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / c) + pad * 2 + 1), g = new Uint8Array(dim[0] * dim[1] * dim[2]);
  const at = (x, y, z) => { const i = Math.floor((x - lo[0]) / c) + pad, j = Math.floor((y - lo[1]) / c) + pad, k = Math.floor((z - lo[2]) / c) + pad; return i < 0 || j < 0 || k < 0 || i >= dim[0] || j >= dim[1] || k >= dim[2] ? -1 : (k * dim[1] + j) * dim[0] + i; };
  for (let t = 0; t < idx.length; t += 3) { const A = vs[idx[t]].q, B = vs[idx[t + 1]].q, C = vs[idx[t + 2]].q, L = Math.max(Math.hypot(...V.sub(A, B)), Math.hypot(...V.sub(A, C)), Math.hypot(...V.sub(B, C))), n = Math.min(40, Math.ceil(L / c / 0.7)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v, q = at(A[0] * w + B[0] * u + C[0] * v, A[1] * w + B[1] * u + C[1] * v, A[2] * w + B[2] * u + C[2] * v); if (q >= 0) g[q] = 1; } }
  const D = []; for (let i = 0; i < 18; i++) { const y = 1 - (2 * (i + 0.5)) / 18, r = Math.sqrt(1 - y * y), a = i * 2.39996; D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  const out = new Float32Array(vs.length), ground = o.ground !== false, S = o.aoLen || 7;
  vs.forEach((v, i) => {
    let occ = 0, sum = 0; const px = v.q[0] + v.n[0] * c * 1.3, py = v.q[1] + v.n[1] * c * 1.3, pz = v.q[2] + v.n[2] * c * 1.3;
    for (const d of D) { const w = d[0] * v.n[0] + d[1] * v.n[1] + d[2] * v.n[2]; if (w < 0.08) continue; const k = w * (0.6 + 0.4 * Math.max(0, d[1])); sum += k; for (let s = 1; s <= S; s++) { const t = s * c * 0.95, y = py + d[1] * t; if (ground && y < lo[1] - 0.02) { occ += k * 0.55 * (1 - s / (S + 2)); break; } const q = at(px + d[0] * t, y, pz + d[2] * t); if (q >= 0 && g[q]) { occ += k * (1 - (s - 1) / (S + 1)); break; } } }
    out[i] = Math.pow(Math.max(0.12, 1 - (occ / (sum || 1)) * 1.05), 1.15);
  });
  return out;
}

// Květena, která reaguje na světlo: ve dne se rozvine, v noci zavře a svítí.
import * as T from 'three';
import { mat, LIGHT, FOGF } from './glsl.js';
import { rng } from '../core/math.js';

const KIND = {
  slunecnice(b) { // stonek a šest okvětních plátků s kloubem
    b.blade(0, 0, 0, 0, 0.045, 0.62, 0); for (let i = 0; i < 7; i++) b.petal((i / 7) * 6.283, 0.6, 0.3, 0.12); b.dot(0.62, 0.06); for (let i = 0; i < 3; i++) b.leaf(i * 2.1 + 0.4, 0.3, 0.07);
  },
  rakos(b) { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.05 + 0.05 * i * 0.6; b.blade(Math.sin(a) * r, Math.cos(a) * r, a, 0.16, 0.035, 0.5 + 0.38 * ((i * 7) % 5) / 5, 0.25); } },
  kapradi(b) { for (let i = 0; i < 8; i++) b.leaf((i / 8) * 6.283, 0.46, 0.085, 0.24); },
  kristalka(b) { for (let i = 0; i < 6; i++) b.shard((i / 6) * 6.283, 0.3 + 0.12 * (i % 2), 0.05); b.dot(0.2, 0.05); },
};
class B {
  constructor() { this.p = []; this.a = []; this.i = []; }
  v(x, y, z, open, bend, mix, glow) { this.p.push(x, y, z); this.a.push(open, bend, mix, glow); return this.p.length / 3 - 1; }
  blade(x, z, a, lean, w, h, mix) { const s = Math.sin(a), c = Math.cos(a), n = 3; let q = null; for (let k = 0; k <= n; k++) { const t = k / n, W = w * (1 - t * 0.85), X = x + s * lean * t * t, Z = z + c * lean * t * t, l = this.v(X - c * W, h * t, Z + s * W, 0, t * t * 0.16, mix + t * 0.7, 0), r = this.v(X + c * W, h * t, Z - s * W, 0, t * t * 0.16, mix + t * 0.7, 0); if (q) this.i.push(q[0], q[1], r, q[0], r, l); q = [l, r]; } }
  // plátek: open = 10 + úhel otočení; shader ho sklápí podle světla
  petal(a, y, l, w) { const s = Math.sin(a), c = Math.cos(a), o = 10 + a, P = (d, wd, g) => this.v(s * d + c * wd, y, c * d - s * wd, o, 0.12, 2, g); const a0 = P(0.015, -w * 0.25, 0), a1 = P(0.015, w * 0.25, 0), b0 = P(l * 0.55, -w * 0.62, 0.2), b1 = P(l * 0.55, w * 0.62, 0.2), t = P(l, 0, 1); this.i.push(a0, a1, b1, a0, b1, b0, b0, b1, t); }
  leaf(a, l, w, y = 0.05) { const s = Math.sin(a), c = Math.cos(a), o = 20 + a, P = (d, wd, h, m) => this.v(s * d + c * wd, y * 0.2 + h, c * d - s * wd, o, 0.04, m, 0); const a0 = P(0.02, 0, 0, 0.1), b0 = P(l * 0.45, -w, y, 0.5), b1 = P(l * 0.45, w, y, 0.5), t = P(l, 0, y * 0.7, 1); this.i.push(a0, b1, b0, b0, b1, t); }
  shard(a, l, w) { const s = Math.sin(a), c = Math.cos(a), o = 10 + a, P = (d, wd, h, g) => this.v(s * d + c * wd, 0.05 + h, c * d - s * wd, o, 0, 2, g); const p0 = P(0, -w, 0, 0), p1 = P(0, w, 0, 0), p2 = P(0.02, 0, w * 1.6, 0), t = P(l, 0, 0, 1); this.i.push(p0, p2, t, p2, p1, t, p1, p0, t); }
  dot(y, r) { const k = []; for (let i = 0; i < 6; i++) { const a = i * 1.047; k.push(this.v(Math.sin(a) * r, y, Math.cos(a) * r, 0, 0.12, 3, 0.7)); } const t = this.v(0, y + r * 0.9, 0, 0, 0.12, 3, 1); for (let i = 0; i < 6; i++) this.i.push(k[i], k[(i + 1) % 6], t); }
}
const VS = /* glsl */`in vec3 position; in vec4 aA; in vec4 iP; in vec2 iR; uniform mat4 viewMatrix, projectionMatrix; uniform sampler2D uHor; ${LIGHT}${FOGF} out vec4 v; out vec3 li; out float sg;
void main(){ if (iP.w < .01) { gl_Position = vec4(9.); return; } vec3 q = position; float sun = sunAt(iP.xz), op = smoothstep(.12, .75, sun + (iR.y - .5) * .25);
  if (aA.x >= 10.) { float a = mod(aA.x, 10.); vec2 d = vec2(sin(a), cos(a)); float r = dot(q.xz, d), base = aA.x < 20. ? mix(1.42, .12, op) : mix(.95, .1, op); vec2 lat = q.xz - d * r; float cs = cos(base), sn = sin(base); q.xz = lat * (aA.x < 20. ? mix(.55, 1., op) : 1.) + d * r * cs; q.y += r * sn; }
  float cr = cos(iR.x), sr = sin(iR.x); q.xz = mat2(cr, -sr, sr, cr) * q.xz; q *= iP.w; vec2 w = vec2(sin(uTime * 1.3 + iP.x * .6 + iP.z * .3), cos(uTime * 1.1 + iP.z * .5)) * .5 + .4 * vec2(sin(uTime * 3.1 + iP.x * 2.)); q.xz += w * aA.y * iP.w * (1. + smoothstep(.0, .5, sun) * smoothstep(1., .5, sun) * 1.6);
  vec3 W = iP.xyz + q; v = vec4(aA.z, aA.w, op, iR.y); vec3 sd = sunDir(iP.xz); vec2 ho = texture(uHor, iP.xz / uMap).rg; float ht = dot(sd.xz, uLA.xy) < 0. ? ho.r : ho.g; float sh = smoothstep(ht - .05, ht + .12, atan(sd.y, length(sd.xz)) / 1.5708 + .02);
  li = mix(uDarkSky * 1.05 + uMoon * .3, uDaySky * .8 + sunCol(sd.y) * .72 * sh, sun) * (.45 + .55 * smoothstep(.0, .5, position.y)) + lmAt(iP.xz); vec2 fg = fogAt(iP.xz); sg = clamp(fg.g * .4 + fg.r * .7, 0., 1.); gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.); if (fg.g < .1) gl_Position = vec4(2., 2., 2., 1.); }`;
const FS = /* glsl */`in vec4 v; in vec3 li; in float sg; out vec4 o; uniform vec3 uA, uB, uP, uQ; void main(){ vec3 c = v.x < 1.5 ? mix(uA, uB, clamp(v.x, 0., 1.)) : v.x < 2.5 ? mix(uP * .55, uQ, v.y) : uQ; c *= .8 + .4 * v.w; vec3 r = c * li; if (v.x > 1.5) r += uP * (.1 + v.y * 2.4) * (1. - v.z) * .75; o = vec4(r * sg, 1.); }`;

export class Flora {
  constructor(map, bio) {
    this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = false; this.cells = new Map(); const C = (h) => ({ value: new T.Color(h) }), u = { uA: C(bio.blade[0]), uB: C(bio.blade[1]), uP: C(bio.petal[0]), uQ: C(bio.petal[1]) };
    const R = rng(map.seed * 3 + 1), groups = bio.flora.map(() => []); for (const f of map.flora) { const k = f.k < 0.36 ? 0 : f.k < 0.78 ? 1 : 2; groups[k].push(f); if (k === 1 && f.d > 0.5) for (let i = 0; i < 2; i++) groups[1].push({ ...f, x: f.x + R.range(-0.9, 0.9), z: f.z + R.range(-0.9, 0.9), s: f.s * R.range(0.6, 1), r: R() * 6 }); }
    bio.flora.forEach((name, k) => {
      const b = new B(); KIND[name](b); const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('aA', new T.BufferAttribute(new Float32Array(b.a), 4)); g.setIndex(b.i); const l = groups[k], P = new Float32Array(l.length * 4), Q = new Float32Array(l.length * 2);
      l.forEach((f, i) => { const s = f.s * (name === 'rakos' ? 1.4 : name === 'kapradi' ? 1.1 : 1.3); P.set([f.x, map.heightAt(f.x, f.z) - 0.02, f.z, s], i * 4); Q.set([f.r, f.k * 7 % 1], i * 2); const c = (f.z | 0) * map.w + (f.x | 0); if (!this.cells.has(c)) this.cells.set(c, []); this.cells.get(c).push([k, i]); });
      g.setAttribute('iP', new T.InstancedBufferAttribute(P, 4)); g.setAttribute('iR', new T.InstancedBufferAttribute(Q, 2)); g.instanceCount = l.length; const m = new T.Mesh(g, mat(VS, FS, u, { side: T.DoubleSide })); m.frustumCulled = false; this.scene.add(m);
    });
    this.w = map.w;
  }
  /** Odstraní rostliny pod stavbou. */
  clear(cx, cz, w, h) { const touch = new Set(); for (let z = cz; z < cz + h; z++) for (let x = cx; x < cx + w; x++) { const l = this.cells.get(z * this.w + x); if (!l) continue; for (const [k, i] of l) { this.scene.children[k].geometry.attributes.iP.setW(i, 0); touch.add(k); } this.cells.delete(z * this.w + x); } for (const k of touch) this.scene.children[k].geometry.attributes.iP.needsUpdate = true; }
  dispose() { for (const m of this.scene.children) m.geometry.dispose(); }
}

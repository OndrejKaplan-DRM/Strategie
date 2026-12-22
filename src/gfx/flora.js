// Drobnosti na zemi: suché trsy, chrastí a kamínky. Dávají krajině měřítko.
import * as T from 'three';
import { mat, LIGHT, FOGF } from './glsl.js';
import { SHK, STIN } from './pbr.js';
import { rng } from '../core/math.js';

class B {
  constructor() { this.p = []; this.a = []; this.i = []; }
  /** bod, normála zhruba (oktanty stačí), ohyb větrem, odstín */
  v(x, y, z, nx, ny, nz, bend, mix) { this.p.push(x, y, z); this.a.push(Math.atan2(nx, nz), ny, bend, mix); return this.p.length / 3 - 1; }
  /** Zahnuté stéblo. */
  blade(x, z, a, lean, w, h, mix) { const s = Math.sin(a), c = Math.cos(a), n = 3; let q = null; for (let k = 0; k <= n; k++) { const t = k / n, W = w * (1 - t * 0.9), d = lean * t * t, l = this.v(x + s * d - c * W, h * t * (1 - 0.18 * t), z + c * d + s * W, s, 0.55, c, t * t * 0.1, mix + t * 0.75), r = this.v(x + s * d + c * W, h * t * (1 - 0.18 * t), z + c * d - s * W, s, 0.55, c, t * t * 0.1, mix + t * 0.75); if (q) this.i.push(q[0], q[1], r, q[0], r, l); q = [l, r]; } }
  /** Hranatý kamínek. */
  stone(x, z, r, h, R) { const n = 5, o = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + R() * 0.7, q = r * (0.75 + R() * 0.5); o.push([x + Math.sin(a) * q, z + Math.cos(a) * q, a]); } const m = 0.1 + R() * 0.8; for (let i = 0; i < n; i++) { const p = o[i], q = o[(i + 1) % n], a = (p[2] + q[2] + (i === n - 1 ? 6.283 : 0)) / 2, s = Math.sin(a), c = Math.cos(a), k = 0.55, w = (e, f, y, u) => this.v(e, y, f, s, u, c, 0, m); const a0 = w(p[0], p[1], -0.02, 0.25), b0 = w(q[0], q[1], -0.02, 0.25), a1 = w(x + (p[0] - x) * k, z + (p[1] - z) * k, h, 0.25), b1 = w(x + (q[0] - x) * k, z + (q[1] - z) * k, h, 0.25); this.i.push(a0, b0, b1, a0, b1, a1); const t = this.v(x, h * 1.04, z, 0, 1, 0, 0, m + 0.1), u = this.v(x + (p[0] - x) * k, h, z + (p[1] - z) * k, s * 0.3, 0.95, c * 0.3, 0, m), v = this.v(x + (q[0] - x) * k, h, z + (q[1] - z) * k, s * 0.3, 0.95, c * 0.3, 0, m); this.i.push(t, u, v); } }
}
const KIND = {
  trs(b, R) { for (let i = 0; i < 13; i++) { const a = R() * 6.283, r = R() * 0.09; b.blade(Math.sin(a) * r, Math.cos(a) * r, a + R() - 0.5, 0.05 + R() * 0.16, 0.011, 0.13 + R() * 0.2, R() * 0.25); } },
  chrasti(b, R) { for (let i = 0; i < 9; i++) { const a = R() * 6.283, L = 0.16 + R() * 0.2; b.blade(0, 0, a, L * 0.9, 0.009, L, 0.05); const s = Math.sin(a), c = Math.cos(a); for (let k = 0; k < 2; k++) b.blade(s * L * 0.35, c * L * 0.35, a + (k ? 0.9 : -0.9), L * 0.4, 0.006, L * 0.75, 0.15); } },
  kaminky(b, R) { for (let i = 0; i < 6; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 0.42, r = 0.03 + R() * R() * 0.13; b.stone(Math.sin(a) * d, Math.cos(a) * d, r, r * (0.6 + R() * 0.5), R); } },
};
const VS = /* glsl */`in vec3 position; in vec4 aA; in vec4 iP; in vec2 iR; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uA, uB; ${LIGHT}${FOGF}${SHK}${STIN} out vec3 c;
void main(){ if (iP.w < .01) { gl_Position = vec4(9.); return; } vec3 q = position; float cr = cos(iR.x), sr = sin(iR.x); q.xz = mat2(cr, -sr, sr, cr) * q.xz; q *= iP.w; vec2 w = vec2(sin(uTime * 1.6 + iP.x * .6 + iP.z * .3), cos(uTime * 1.2 + iP.z * .5)) * .5 + .4 * vec2(sin(uTime * 3.4 + iP.x * 2.)); q.xz += w * aA.z * iP.w;
  vec3 W = iP.xyz + q; float a = aA.x - iR.x; vec3 N = normalize(vec3(sin(a) * (1. - aA.y * .8), aA.y, cos(a) * (1. - aA.y * .8))); float day = sunAt(iP.xz); vec3 sd = sunDir(iP.xz); bool dn = day > .5; vec3 L = dn ? sd : normalize(MOON), Lc = dn ? sunCol(sd.y) * smoothstep(.5, 1., day) : uMoon * smoothstep(.5, 0., day);
  vec3 alb = mix(uA, uB, clamp(aA.w, 0., 1.)) * (.7 + .6 * iR.y); float up = N.y * .5 + .5, sh = stin(shPos(W + vec3(0., .04, 0.), vec3(0.))); c = alb * (mix(mix(uDarkGnd, uDarkSky, up), mix(uDayGnd, uDaySky, up), day) * (.45 + .55 * smoothstep(0., .16, position.y)) + Lc * max(dot(N, L), 0.) * sh + lmAt(iP.xz) * .7);
  vec2 fg = fogAt(iP.xz); c *= clamp(fg.g * .36 + fg.r * .7, 0., 1.); gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.); if (fg.g < .1) gl_Position = vec4(2., 2., 2., 1.); }`;
const FS = 'in vec3 c; out vec4 o; void main(){ o = vec4(c, 1.); }';

export class Flora {
  constructor(map, bio) {
    this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = false; this.cells = new Map(); this.w = map.w; const R = rng(map.seed * 3 + 1), names = ['trs', 'kaminky', 'chrasti'], groups = names.map(() => []);
    for (const f of map.flora) { const k = f.k < 0.4 ? 0 : f.k < 0.82 ? 1 : 2; groups[k].push({ ...f, s: f.s * R.range(0.8, 1.35) }); if (k === 0) for (let i = 0; i < 3; i++) groups[0].push({ ...f, x: f.x + R.range(-0.7, 0.7), z: f.z + R.range(-0.7, 0.7), s: f.s * R.range(0.5, 1.1), r: R() * 6 }); if (k === 1 && R() < 0.2) groups[1].push({ ...f, x: f.x + R.range(-1.2, 1.2), z: f.z + R.range(-1.2, 1.2), s: f.s * R.range(0.6, 1.5), r: R() * 6 }); }
    names.forEach((name, k) => {
      const b = new B(); KIND[name](b, rng(40 + k)); const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('aA', new T.BufferAttribute(new Float32Array(b.a), 4)); g.setIndex(b.i); const l = groups[k].filter((f) => f.x > 0.2 && f.z > 0.2 && f.x < map.w - 0.2 && f.z < map.h - 0.2), P = new Float32Array(l.length * 4), Q = new Float32Array(l.length * 2);
      l.forEach((f, i) => { P.set([f.x, map.heightAt(f.x, f.z) - 0.015, f.z, f.s], i * 4); Q.set([f.r, (f.k * 7 + f.x) % 1], i * 2); const c = (f.z | 0) * map.w + (f.x | 0); if (!this.cells.has(c)) this.cells.set(c, []); this.cells.get(c).push([k, i]); });
      const C = (h) => ({ value: new T.Color(h) }), col = name === 'kaminky' ? bio.kamen : name === 'trs' ? bio.trava : bio.chrasti; g.setAttribute('iP', new T.InstancedBufferAttribute(P, 4)); g.setAttribute('iR', new T.InstancedBufferAttribute(Q, 2)); g.instanceCount = l.length; const m = new T.Mesh(g, mat(VS, FS, { uA: C(col[0]), uB: C(col[1]) }, { side: T.DoubleSide })); m.frustumCulled = false; this.scene.add(m);
    });
  }
  /** Odstraní rostliny pod stavbou. */
  clear(cx, cz, w, h) { const touch = new Set(); for (let z = cz; z < cz + h; z++) for (let x = cx; x < cx + w; x++) { const l = this.cells.get(z * this.w + x); if (!l) continue; for (const [k, i] of l) { this.scene.children[k].geometry.attributes.iP.setW(i, 0); touch.add(k); } this.cells.delete(z * this.w + x); } for (const k of touch) this.scene.children[k].geometry.attributes.iP.needsUpdate = true; }
  dispose() { for (const m of this.scene.children) m.geometry.dispose(); }
}

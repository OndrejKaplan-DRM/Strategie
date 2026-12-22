// Částice počítané na grafice (procesor jen zapíše narození), paprsky a dráhy střel.
import * as T from 'three';
import { mat, LIGHT, FOGF } from './glsl.js';
import { pixels } from '../core/data.js';
import { TAU } from '../core/math.js';

const PREMUL = {
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendEquation: T.AddEquation,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  blendSrcAlpha: T.OneFactor,
  blendDstAlpha: T.OneMinusSrcAlphaFactor,
};
const quad = () => {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
/** Listy snímků ohně a prachu ze simulace (tools/fx): vrstvy 0 výbuch, 1 plamen, 2 prach; kanály světlo zboku, světlo shora, žár, krytí. */
const uFlm = { value: null };
export async function loadFx(aniso = 1) {
  if (uFlm.value) return;
  const p = await pixels('fx/ohen.webp'),
    t = new T.DataArrayTexture(new Uint8Array(p.d.buffer), p.w, p.w, p.h / p.w);
  t.format = T.RGBAFormat;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  uFlm.value = t;
}

const PVS = /* glsl */ `in vec2 position; in vec4 aP, aV, aS, aC, aK; uniform mat4 viewMatrix, projectionMatrix; ${LIGHT}${FOGF}
out vec2 p; out vec4 c; out vec4 k; out vec3 li, ld;
vec2 rot(vec2 q, float r){ float a = cos(r), b = sin(r); return mat2(a, b, -b, a) * q; }
void main(){
  float t = uTime - aP.w, a = t / aV.w; if (a < 0. || a > 1.) { gl_Position = vec4(9., 9., 9., 1.); return; }
  float dr = aK.y, e = dr > .01 ? (1. - exp(-dr * t)) / dr : t; vec3 w = aP.xyz + aV.xyz * e + vec3(0., -.5 * aK.x * t * t, 0.);
  float s = mix(aS.x, aS.y, 1. - pow(1. - a, 2.)); int ty = int(aK.z + .5); vec2 q = position; p = position; vec4 v;
  float su = sunAt(w.xz); vec3 sd = sunDir(w.xz), sc = sunCol(sd.y); vec3 L = su > .5 ? sd : MOON; float sx = dot(L, vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])) < 0. ? -1. : 1.;
  if (ty == 3) v = viewMatrix * vec4(w + vec3(position.x, 0., position.y) * s, 1.);
  else {
    v = viewMatrix * vec4(w, 1.);
    if (ty == 2 || ty == 5 || ty == 11) {                                 // jiskra, kapka a plamen z hlavně míří podél letu
      vec3 vel = ty == 11 ? aV.xyz : aV.xyz * exp(-dr * t) + vec3(0., -aK.x * t, 0.); vec2 d = (viewMatrix * vec4(vel, 0.)).xy; float l = length(d) + 1e-4; d /= l;
      float th = ty == 11 ? .5 : .2, ln = ty == 2 ? 1. + min(l * .2, 4.5) : ty == 5 ? 1. + min(l * .06, 1.) : 1.; vec2 o = position; if (ty == 11) o.y += .92;
      q = vec2(d.x * o.y * ln + d.y * o.x * th, d.y * o.y * ln - d.x * o.x * th);
      if (ty == 11) v.xyz = (viewMatrix * vec4(aP.xyz, 1.)).xyz;
    } else if (ty == 6) { q = vec2(position.x * .92 * (fract(aS.z) > .5 ? 1. : -1.), position.y + .74); }
    else if (ty == 1 || ty == 8 || ty == 9) { float r = (fract(aS.z * 1.7) - .5) * 1.1 + aS.w * t * .35; q = rot(position * vec2(sx * (.9 + .25 * fract(aS.z * 3.1)), 1.), r); if (ty != 9) q.y += .14; }
    else if (ty != 0) q = p = rot(position, aS.z + aS.w * t);
    v.xy += q * s; v.z += ty == 9 ? s * .35 : s * .5;
  }
  gl_Position = projectionMatrix * v; k = vec4(float(ty), a, aS.z, t); c = aC;
  li = mix(uDarkSky * 1.15, uDaySky, su) + lmAt(w.xz) * .75; ld = mix(uMoon * .8, sc, su); c *= aK.w > .5 ? 1. : smoothstep(.15, .6, fogAt(w.xz).r);
}`;
const PFS = /* glsl */ `in vec2 p; in vec4 c, k; in vec3 li, ld; out vec4 o; uniform sampler2DArray uFlm;
float hs(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
vec4 snim(float l, vec2 q, float f){ vec2 u = vec2(q.x * .5 + .5, .5 - q.y * .5); float a = floor(f), b = min(a + 1., 63.); return mix(texture(uFlm, vec3((vec2(mod(a, 8.), floor(a / 8.)) + u) * .125, l)), texture(uFlm, vec3((vec2(mod(b, 8.), floor(b / 8.)) + u) * .125, l)), f - a); }
// žár: od temně rudé přes sytou oranžovou k žlutému jádru (čísla podle toho, jak barvy projdou filmovou křivkou)
vec3 zar(vec3 col, float h){ float m = max(col.r, max(col.g, col.b)); vec3 q = col / m; float h3 = h * h * h; return m * .28 * (pow(q, vec3(2.2)) * .9 * smoothstep(.04, .4, h) + pow(q, vec3(1.5)) * 4.5 * h3 + pow(q, vec3(.8)) * 15. * h3 * h3 * h); }
void main(){
  float r = length(p), a = k.y, f = 1. - a, v, al; int t = int(k.x + .5); vec3 col = c.rgb;
  if (t == 0) { v = max(0., 1. - r); v *= v; v = (v * .28 + v * v * v * 1.25) * f; o = vec4(col * v * c.a, 0.); return; }
  if (t == 1) { vec4 n = snim(0., p, 15. + a * 48. + fract(k.z * 5.3) * (1. - a) * 7.); al = n.a * c.a * min(1., a * 6.) * min(1., f * 2.2); o = vec4(col * (n.r * ld * .62 + n.g * li * 1.15) * al, al); return; }
  if (t == 9) { vec4 n = snim(2., p, a * 63.); al = n.a * c.a * min(1., a * 9.) * min(1., f * 1.8); o = vec4(col * (n.r * ld * .62 + n.g * li * 1.15) * al, al); return; }
  if (t == 8) { vec4 n = snim(0., p, 63. * pow(a, .85)); float h = min(1., n.b * n.b * 1.28); al = n.a * c.a * min(1., f * 2.4); vec3 so = vec3(.075, .068, .064) * (n.r * ld * .62 + n.g * li * 1.15); o = vec4(so * al + zar(col, h) * c.a * n.a, al * (1. - h * .4)); return; }
  if (t == 6) { float z = mod(k.z * 17. + k.w * 34., 46.) + 17.; vec4 n = snim(1., p, z); float h = min(1., n.b * n.b * 1.2), e = min(1., a * 7.) * min(1., f * 2.6); o = vec4(zar(col, h) * 1.25 * c.a * e, n.a * .3 * c.a * e); return; }
  if (t == 2) { v = smoothstep(1., .1, abs(p.x)) * smoothstep(1., -.6, abs(p.y)) * (.55 + .45 * p.y); o = vec4(col * v * v * c.a * min(1., f * 2.) * 1.6, 0.); return; }
  if (t == 11) { float y = p.y * .5 + .5, n = vn(vec2(y * 5., p.x * 2.5) + k.z * 9.); float w = mix(.1, .85, pow(y, .55)) * (1. - y * y) * (.6 + n) + .06 * (1. - y); v = smoothstep(w, w * .1, abs(p.x)) * smoothstep(0., .04, y) * (1. - y * .6); o = vec4((col * v + vec3(1., .85, .6) * v * v * v * max(col.r, col.g) * .8) * c.a * f, 0.); return; }
  if (t == 3 || t == 7) { float w = .05 + .16 * f; v = smoothstep(w, 0., abs(r - (1. - w))) * f; v += (1. - smoothstep(0., 1., r)) * .1 * f * step(r, 1.); o = vec4(col * v * c.a, 0.); return; }
  if (t == 4) {                                                           // střep skla nebo plechu: ostrý obrys, při rotaci se zaleskne
    v = step(abs(p.x) * 1.7 + abs(p.y) * (p.y > 0. ? 1.1 : .8), .9); if (v < .5) discard; float g = pow(.5 + .5 * sin(k.z * 9. + k.w * 13. + p.x * 1.4), 7.); al = min(1., f * 4.); o = vec4((col * (li * .5 + ld * .22) + (ld * .75 + li) * g * 1.3) * c.a * al, al * mix(.45, .95, g)); return; }
  if (t == 10) {                                                          // hrouda: hranatý obrys, stínovaná jako kámen
    float an = atan(p.y, p.x), R = .72 + .16 * sin(an * 3. + k.z * 7.) + .12 * sin(an * 5. + k.z * 13.); if (r > R) discard; vec2 d = p / R; float nz = sqrt(max(0., 1. - dot(d, d) * .85)); float sh = clamp(dot(normalize(vec3(d + .25 * sin(an * 4. + k.z), nz)), vec3(.5, .62, .6)), 0., 1.); al = min(1., f * 5.); o = vec4(col * (ld * sh * .8 + li * (.6 + .4 * nz)) * al, al); return; }
  if (t == 5) { float d = length(p * vec2(1., .9)); v = smoothstep(1., .6, d); al = v * c.a * min(1., f * 4.); float sp = smoothstep(.42, .1, length(p - vec2(.22, .34))); o = vec4((col * (li + ld * .5) + (ld * .5 + li * .8) * sp * .55) * al, al * .9); return; }
  o = vec4(0.);
}`;

/** Druhy: 0 záře, 1 kouř, 2 jiskra, 3 vlna na zemi, 4 střep, 5 kapka, 6 plamen, 7 vlna v prostoru, 8 ohnivá koule, která chladne v kouř, 9 prach při zemi, 10 hrouda, 11 plamen z hlavně */
export class Particles {
  constructor(max = 5000) {
    this.max = max;
    this.i = 0;
    this.lo = 1e9;
    this.hi = -1;
    this.time = 0;
    this.k = 1;
    const g = quad();
    this.a = {};
    for (const n of ['aP', 'aV', 'aS', 'aC', 'aK']) {
      const b = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4);
      b.setUsage(T.DynamicDrawUsage);
      g.setAttribute(n, b);
      this.a[n] = b;
    }
    this.a.aP.array.fill(-999);
    this.a.aV.array.fill(0.001);
    this.m = mat(PVS, PFS, { uFlm }, PREMUL);
    this.m.side = T.DoubleSide; // zrcadlené snímky mají obrácené vinutí
    this.mesh = new T.Mesh(g, this.m);
    this.mesh.frustumCulled = false;
    this.live = 0;
  }
  /** x,y,z, rychlost, život, velikost od–do, barva, síla, druh, {g gravitace, d odpor, rot, spin, wait, vzdy: vidět i v mlze války} */
  add(x, y, z, vx, vy, vz, life, s0, s1, col, a, type, o = {}) {
    if (this.k < 1 && Math.random() > this.k) return;
    const i = this.i,
      A = this.a,
      t = this.time + (o.wait || 0);
    this.i = (i + 1) % this.max;
    A.aP.setXYZW(i, x, y, z, t);
    A.aV.setXYZW(i, vx, vy, vz, life);
    A.aS.setXYZW(i, s0, s1, o.rot ?? Math.random() * TAU, o.spin || 0);
    A.aC.setXYZW(i, col[0], col[1], col[2], a);
    A.aK.setXYZW(i, o.g || 0, o.d || 0, type, o.vzdy || 0);
    if (i < this.lo) this.lo = i;
    if (i > this.hi) this.hi = i;
    this.until = Math.max(this.until || 0, t + life);
  }
  flush() {
    if (this.hi < 0) return;
    for (const n in this.a) {
      const b = this.a[n];
      b.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4);
      b.needsUpdate = true;
    }
    this.lo = 1e9;
    this.hi = -1;
  }
}

/** Paprsky: stuhy natočené ke kameře. Druhy: 0 paprsek, 1 blesk, 2 zvuková vlna, 3 chapadlo, 4 čára střely */
export class Beams {
  constructor(max = 260, seg = 10) {
    this.max = max;
    this.list = [];
    const g = new T.InstancedBufferGeometry(),
      p = [],
      ix = [];
    for (let i = 0; i <= seg; i++) p.push(i / seg, -1, i / seg, 1);
    for (let i = 0; i < seg; i++) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 2));
    g.setIndex(ix);
    this.a = {};
    for (const n of ['aA', 'aB', 'aC']) {
      const b = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4);
      b.setUsage(T.DynamicDrawUsage);
      g.setAttribute(n, b);
      this.a[n] = b;
    }
    this.m = mat(
      `in vec2 position; in vec4 aA, aB, aC; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform float uTime; out vec2 p; out vec4 c; out float ty; float h(float x){ return fract(sin(x * 91.7) * 4371.3); }
      void main(){ float u = position.x; ty = floor(aB.w); float ph = fract(aB.w) * 100.; vec3 d = aB.xyz - aA.xyz; float L = length(d); vec3 q = aA.xyz + d * u, V = normalize(uCam - q), s = normalize(cross(d, V)); float w = aA.w;
        if (ty == 1.) { float n = h(floor(u * 10. + .5) + floor(uTime * 26.) * 3.1 + ph) - .5; float e = sin(u * ${Math.PI}); q += s * n * e * min(L * .22, .7) + V * (h(floor(u * 10. + .5) * 7. + ph) - .5) * e * .2; }
        if (ty == 3.) { q.y += sin(u * ${Math.PI}) * L * .28; q += s * sin(u * 7. - uTime * 16. + ph) * .14 * sin(u * ${Math.PI}); w *= 1.3 - u; }
        if (ty == 2.) w *= .45 + .75 * u;
        q += s * position.y * w; p = vec2(u, position.y); c = aC; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); if (ty == 2.) p.x = u * L * .9; }`,
      `in vec2 p; in vec4 c; in float ty; uniform float uTime; out vec4 o; void main(){ float a = abs(p.y), k; if (ty == 2.) { float s = fract(p.x - uTime * 5.); k = smoothstep(.0, .5, s) * smoothstep(1., .55, s) * (1. - a * a); o = vec4(c.rgb * k * c.a, 0.); return; } if (ty == 3.) { k = smoothstep(1., .55, a); o = vec4(c.rgb * k * c.a * (.5 + .5 * (1. - a)), k * c.a * .8); return; } if (ty == 4.) { k = (1. - a) * smoothstep(.0, .7, p.x); o = vec4(c.rgb * k * k * c.a, 0.); return; } k = pow(1. - a, 2.2); float core = smoothstep(.34, .05, a); o = vec4((c.rgb * k + vec3(1.) * core * .9 * max(c.r, max(c.g, c.b))) * c.a, 0.); }`,
      {},
      PREMUL
    );
    this.m.side = T.DoubleSide;
    this.mesh = new T.Mesh(g, this.m);
    this.mesh.frustumCulled = false;
    this.now = [];
  }
  /** Paprsek s dobou života; ax.. můžou být funkce vracející bod. */
  add(a, b, w, col, life, type = 0, al = 1) {
    if (this.list.length < this.max) this.list.push({ a, b, w, col, life, t: 0, type, al, ph: Math.random() * 0.98 });
  }
  /** Jednorázová čára jen pro tento snímek. */
  line(ax, ay, az, bx, by, bz, w, col, al = 1, type = 4) {
    if (this.now.length < this.max) this.now.push([ax, ay, az, w, bx, by, bz, type, col[0], col[1], col[2], al]);
  }
  update(dt) {
    let n = 0;
    const { aA, aB, aC } = this.a;
    const put = (ax, ay, az, w, bx, by, bz, ty, r, g, b, al) => {
      if (n >= this.max) return;
      aA.setXYZW(n, ax, ay, az, w);
      aB.setXYZW(n, bx, by, bz, ty);
      aC.setXYZW(n, r, g, b, al);
      n++;
    };
    let j = 0;
    for (const e of this.list) {
      e.t += dt;
      if (e.t >= e.life) continue;
      const f = 1 - e.t / e.life,
        A = typeof e.a === 'function' ? e.a() : e.a,
        B = typeof e.b === 'function' ? e.b() : e.b;
      if (A && B) {
        e.A = A;
        e.B = B;
      }
      if (e.A)
        put(
          e.A.x,
          e.A.y,
          e.A.z,
          e.w * (0.45 + 0.55 * f),
          e.B.x,
          e.B.y,
          e.B.z,
          e.type + e.ph * 0.01,
          e.col[0],
          e.col[1],
          e.col[2],
          e.al * f
        );
      this.list[j++] = e;
    }
    this.list.length = j;
    for (const q of this.now) put(...q);
    this.now.length = 0;
    this.mesh.geometry.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n)
      for (const k in this.a) {
        const b = this.a[k];
        b.clearUpdateRanges();
        b.addUpdateRange(0, n * 4);
        b.needsUpdate = true;
      }
  }
}

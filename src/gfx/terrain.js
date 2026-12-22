// Krajina: síť po kusech, povrchy, zastínění od obzoru, voda, otisky bitvy, mlha války a mapa světel.
import * as T from 'three';
import { mat, LIGHT, FOGF, U, Pass } from './glsl.js';
import { BIOMES } from '../data/biomes.js';
import { fbm2, noise2, clamp, smooth, hyp } from '../core/math.js';
import { PAD } from '../sim/mapgen.js';

const C = (h) => new T.Color(h);
const VS = /* glsl */`
in vec3 position; in vec3 aNor; uniform mat4 viewMatrix, projectionMatrix;
${LIGHT}
out vec3 vW, vN; out vec4 vS; out vec3 vSc; out float vEl;
void main(){ vW = position; vN = aNor; vec3 d = sunDir(position.xz); float s = sunAt(position.xz); vS = vec4(d, s); vSc = sunCol(d.y); vEl = atan(d.y, length(d.xz)) / 1.5708; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const FS = /* glsl */`
in vec3 vW, vN; in vec4 vS; in vec3 vSc; in float vEl; out vec4 o;
${LIGHT}${FOGF}
uniform sampler2DArray uTer; uniform sampler2D uCtl, uHor, uDec; uniform vec3 uC[8]; uniform float uWat;
void main(){
  vec2 p = vW.xz, m = p / uMap;
  // mlha nejdřív: neprozkoumané místo je jen tma a zbytek výpočtu se ušetří
  vec2 out2 = max(abs(m - .5) - .5, 0.) * uMap; float od = max(out2.x, out2.y); vec2 fg = od > 0. ? fogAt(clamp(p, vec2(1.), uMap - 1.)) : fogAt(p); vec3 un = vec3(0.);
  if (fg.g < .995) { float mist = textureLod(uTer, vec3(p * .021 + vec2(uTime * .0035, uTime * .002), 0.), 0.).g * textureLod(uTer, vec3(p * .034 - vec2(uTime * .0028, 0.), 1.), 0.).g; un = vec3(.0035, .005, .011) + vec3(.012, .02, .045) * mist * mist * 1.6; }
  if (fg.g + fg.r < .004) { o = vec4(un * (od > 0. ? exp(-od * .32) : 1.), 1.); return; }
  vec3 N = normalize(vN); float steep = smoothstep(.86, .62, N.y);
  vec4 ctl = texture(uCtl, m); vec4 dec = texture(uDec, m);
  vec2 uv = p * .125;
  vec4 a = texture(uTer, vec3(uv, 0.)), b = texture(uTer, vec3(uv * 1.7 + .37, 1.));
  vec3 ca = mix(uC[0], uC[1], a.r); float cw = 0.;
  if (ctl.b > .22) { vec4 e = texture(uTer, vec3(uv * .8, 3.)); cw = smoothstep(.36, .64, ctl.b + (e.g - a.g) * .5); ca = mix(ca, mix(uC[6], uC[7], e.r), cw); a = mix(a, e, cw); }
  float mk = smoothstep(.42, .62, ctl.r + (b.g - a.g) * .34);
  vec3 alb = mix(ca, mix(uC[2], uC[3], b.r), mk); vec2 nn = mix(a.ba, b.ba, mk) - .5; float h = mix(a.g, b.g, mk);
  if (steep > .01) {
    vec2 t = normalize(vec2(-N.z, N.x) + 1e-4); vec4 r = texture(uTer, vec3(vec2(dot(p, abs(t.x) > abs(t.y) ? vec2(sign(t.x), 0.) : vec2(0., sign(t.y))), vW.y) * .19, 2.));
    alb = mix(alb, mix(uC[4], uC[5], r.r), steep); nn = mix(nn, (r.ba - .5) * 1.5, steep); h = mix(h, r.g, steep);
  }
  alb *= .72 + .56 * ctl.a;                                           // velké skvrny a zastínění
  float wet = smoothstep(-.35, -1.1, vW.y) * uWat; alb *= 1. - wet * .5;
  // otisky: R saze, G útes, B struska, A žhavé
  alb = mix(alb, alb * .13 + .004, dec.r * .84);
  float rf = smoothstep(.28, .62, dec.g + (h - .5) * .5); alb = mix(alb, mix(vec3(.012, .06, .07), vec3(.1, .34, .32), h * h * 1.6), rf);
  float sl = smoothstep(.3, .62, dec.b + (h - .5) * .45); alb = mix(alb, mix(vec3(.03, .027, .025), vec3(.2, .15, .11), h), sl * .85);
  N = normalize(N + vec3(nn.x, 0., nn.y) * 1.5);
  vec2 hz = texture(uHor, m).rg; float ht = dot(vS.xz, uLA.xy) < 0. ? hz.r : hz.g, el = vEl;
  float sh = smoothstep(ht - .035, ht + .085, el) * vS.w;
  float nl = max(dot(N, vS.xyz), 0.), nm = max(dot(N, normalize(MOON)), 0.); float up = N.y * .5 + .5; float ao = mix(.62, 1., h) * mix(1., .8, steep * .5);
  vec3 amb = mix(mix(uDarkGnd, uDarkSky, up), mix(uDayGnd, uDaySky, up), vS.w) * ao;
  float edge = vS.w * (1. - vS.w) * 4.;
  vec3 lm = lmAt(p); vec3 lit = amb + vSc * nl * sh + uMoon * nm * (1. - vS.w * .85) * ao + lm * (.7 + .5 * h);
  vec3 V = normalize(uCam - vW), H = normalize(vS.xyz + V); float sp = pow(max(dot(N, H), 0.), 22.) * (.05 + wet * .9 + cw * .12) * h;
  vec3 c = alb * lit + vSc * sp * sh + vSc * edge * .035 * ao * alb * 6.;
  c += vec3(.0, .5, .42) * rf * pow(max(h - .45, 0.), 1.5) * 1.1 * (1. - vS.w * .8);
  c += vec3(3.2, .75, .08) * dec.a * smoothstep(.35, .75, 1. - h) * (.8 + .2 * sin(uTime * 3. + p.x * 2.));
  float k = clamp(fg.g * .4 + fg.r * .7, 0., 1.);
  c = mix(vec3(dot(c, vec3(.3, .55, .15))) * vec3(.8, .9, 1.15), c, .55 + .45 * fg.r);
  c = c * k + un * (1. - fg.g); if (od > 0.) c *= exp(-od * .32);
  o = vec4(c, 1.);
}`;
const WVS = /* glsl */`in vec3 position; uniform mat4 viewMatrix, projectionMatrix; ${LIGHT} out vec3 vW; out vec4 vS; out vec3 vSc; void main(){ vW = position; vec3 d = sunDir(position.xz); vS = vec4(d, sunAt(position.xz)); vSc = sunCol(d.y); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const WFS = /* glsl */`
in vec3 vW; in vec4 vS; in vec3 vSc; out vec4 o; ${LIGHT}${FOGF}
uniform sampler2DArray uTer; uniform sampler2D uHgt; uniform vec4 uHgtR; uniform vec3 uWd, uWs; uniform float uGlow, uGloss;
void main(){
  vec2 p = vW.xz; float d = vW.y - texture(uHgt, (p - uHgtR.xy) * uHgtR.zw).r; if (d < -.02) discard;
  float sp = uGlow > .5 ? .012 : .03; vec2 a = texture(uTer, vec3(p * .05 + uTime * sp, 1.)).ba - .5, b = texture(uTer, vec3(p * .083 - uTime * sp * .8 + .5, 0.)).ba - .5;
  vec3 N = normalize(vec3((a.x + b.x) * .9, 1.6, (a.y + b.y) * .9)), V = normalize(uCam - vW); float fr = pow(1. - max(dot(N, V), 0.), 4.);
  float k = smoothstep(.0, 1.1, d); vec3 base = mix(uWs, uWd, k); vec3 sky = mix(uDarkSky * 1.5, vec3(.95, .86, .75), vS.w);
  vec3 lit = mix(uDarkSky * .9, uDaySky * 1.4 + vSc * .4, vS.w) + lmAt(p); vec3 c = base * lit;
  if (uGlow > .5) { float cr = texture(uTer, vec3(p * .07 + vec2(uTime * .008, 0.), 0.)).g, c2 = texture(uTer, vec3(p * .11 - vec2(0., uTime * .013), 2.)).g; float hot = smoothstep(.62, .2, cr * .6 + c2 * .5); c = mix(vec3(.05, .015, .01) * (1. + lit), mix(vec3(1.6, .18, .02), vec3(5., 1.9, .35), hot * hot), hot); }
  else {
    c += sky * (.05 + fr * .8) * uGloss * .5; vec3 H = normalize(vS.xyz + V); c += vSc * pow(max(dot(N, H), 0.), 180.) * 3.5 * vS.w * uGloss; vec3 Hm = normalize(normalize(MOON) + V); c += uMoon * pow(max(dot(N, Hm), 0.), 90.) * 2.2 * (1. - vS.w);
    float fo = smoothstep(.34, .0, d + (a.x + b.y) * .35 + sin(uTime * .8 + p.x + p.y) * .03); c += fo * .22 * lit; c += uWs * uGlow * 2.;
  }
  vec2 fg = fogAt(clamp(p, vec2(1.), uMap - 1.)); c *= clamp(fg.g * .4 + fg.r * .7, 0., 1.); vec2 e = max(abs(p / uMap - .5) - .5, 0.) * uMap; c *= exp(-max(e.x, e.y) * .32);
  o = vec4(c, uGlow > .5 ? 1. : mix(.55, .96, k));
}`;

/** Hladina jen tam, kde země klesá pod ni. */
function waterGeo(m, y) {
  const pos = [], idx = [], S = 2; for (let z = 0; z < m.h; z += S) for (let x = 0; x < m.w; x += S) { let low = false; for (let b = 0; b <= S * 2 && !low; b++) for (let a = 0; a <= S * 2; a++) { const i = x * 2 + a, j = z * 2 + b; if (i < m.FW && j < m.FH && m.hgt[j * m.FW + i] < y + 0.12) { low = true; break; } } if (!low) continue; const n = pos.length / 3; pos.push(x, y, z, x, y, z + S, x + S, y, z + S, x + S, y, z); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos.length ? pos : [0, -50, 0, 0, -50, 0, 0, -50, 0], 3)); g.setIndex(idx.length ? idx : [0, 1, 2]); return g;
}
export class Terrain {
  constructor(renderer, map, terTex) {
    this.map = map; this.r = renderer; const { w, h } = map, bio = (this.bio = BIOMES[map.biome]);
    U.uMap.value.set(w, h);
    this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = false; this.water = new T.Scene(); this.water.matrixWorldAutoUpdate = false;
    // výšková textura
    const f = (this.hw = map.FW), g = (this.hh = map.FH); this.hgt = new T.DataTexture(map.hgt, f, g, T.RedFormat, T.FloatType); this.hgt.magFilter = this.hgt.minFilter = renderer.extensions.has('OES_texture_float_linear') ? T.LinearFilter : T.NearestFilter; this.hgt.needsUpdate = true;
    U.uHgt.value = this.hgt; U.uHgtR.value.set(-0.25, -0.25, 2 / f, 2 / g);
    this.horizon(); this.control();
    // mlha války
    this.fogD = new Uint8Array(w * h * 2); this.fogV = new Float32Array(w * h); this.fogE = new Float32Array(w * h); this.fog = new T.DataTexture(this.fogD, w, h, T.RGFormat, T.UnsignedByteType); this.fog.magFilter = this.fog.minFilter = T.LinearFilter; this.fog.unpackAlignment = 1; this.fog.needsUpdate = true; U.uFog.value = this.fog;
    // otisky bitvy
    this.decRT = new T.WebGLRenderTarget(1024, 1024, { depthBuffer: false, type: T.UnsignedByteType, generateMipmaps: false }); renderer.setRenderTarget(this.decRT); renderer.setClearColor(0, 0); renderer.clear(); renderer.setRenderTarget(null);
    this.decQ = []; this.decPass();
    const cols = [bio.soil, bio.moss, bio.rock, bio.crust].flat().map(C);
    this.m = mat(VS, FS, { uTer: { value: terTex }, uCtl: { value: this.ctl }, uDec: { value: this.decRT.texture }, uC: { value: cols }, uWat: { value: 1 } });
    this.build();
    if (map.lev.some((l) => l === 0)) {
      const W = bio.water, wm = mat(WVS, WFS, { uTer: { value: terTex }, uWd: { value: C(W.deep) }, uWs: { value: C(W.shallow) }, uGlow: { value: W.glow }, uGloss: { value: W.gloss }, uHgtR: U.uHgtR }, { transparent: true, depthWrite: false });
      const geo = waterGeo(map, W.glow > 0.5 ? -1.25 : -0.85); const q = new T.Mesh(geo, wm); q.frustumCulled = false; this.water.add(q); this.waterM = wm;
    }
  }
  h(x, z) { return this.map.heightAt(x, z); }
  /** Obzor: jak vysoko musí být slunce, aby místo osvítilo (zvlášť ze dvou stran). */
  horizon() {
    const { map } = this, N = 2, W = map.w * N, H = map.h * N, a = map.light?.dir ?? 0.35, dx = Math.cos(a), dz = Math.sin(a), out = new Uint8Array(W * H * 2);
    const hh = new Float32Array(map.hgt); // rekvizity do výšky
    for (const p of map.props) { const R = p.r + 0.2, top = p.t === 'zebro' ? 5 : p.t === 'fulgurit' ? 4.2 : p.t === 'kost' ? 1.6 : 2.4 * p.r; for (let j = Math.floor((p.z - R) * 2); j <= (p.z + R) * 2; j++) for (let i = Math.floor((p.x - R) * 2); i <= (p.x + R) * 2; i++) { if (i < 0 || j < 0 || i >= map.FW || j >= map.FH) continue; const d = hyp(i / 2 - p.x, j / 2 - p.z) / R; if (d < 1) hh[j * map.FW + i] += top * Math.sqrt(1 - d * d) * 0.8; } }
    const at = (x, z) => { const i = clamp(Math.round(x * 2), 0, map.FW - 1), j = clamp(Math.round(z * 2), 0, map.FH - 1); return hh[j * map.FW + i]; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = (i + 0.5) / N, z = (j + 0.5) / N, y = map.hgt[Math.round(z * 2) * map.FW + Math.round(x * 2)] + 0.15; let m0 = 0, m1 = 0;
      for (let s = 0.6; s < 15; s *= 1.28) { const u = (at(x - dx * s, z - dz * s) - y) / s, v = (at(x + dx * s, z + dz * s) - y) / s; if (u > m0) m0 = u; if (v > m1) m1 = v; }
      out[(j * W + i) * 2] = Math.min(255, (Math.atan(m0) / 1.5708) * 255); out[(j * W + i) * 2 + 1] = Math.min(255, (Math.atan(m1) / 1.5708) * 255);
    }
    this.hor = new T.DataTexture(out, W, H, T.RGFormat, T.UnsignedByteType); this.hor.magFilter = this.hor.minFilter = T.LinearFilter; this.hor.unpackAlignment = 1; this.hor.needsUpdate = true; U.uHor.value = this.hor;
  }
  /** Řídicí mapa: R porost, B krusta, A velké skvrny a zastínění v koutech. */
  control() {
    const { map, bio } = this, N = 2, W = map.w * N, H = map.h * N, d = new Uint8Array(W * H * 4), s = map.seed;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = (i + 0.5) / N, z = (j + 0.5) / N, k = j * W + i, c = (z | 0) * map.w + (x | 0), fi = Math.min(map.FW - 2, Math.round(x * 2)), fj = Math.min(map.FH - 2, Math.round(z * 2)), y = map.hgt[fj * map.FW + fi];
      let mo = smooth(0.4, 0.66, fbm2(x * 0.09, z * 0.09, s + 41, 4)) * bio.mossK + (fbm2(x * 0.3, z * 0.3, s + 8, 2) - 0.5) * 0.3; if (map.rmp[c]) mo *= 0.25;
      let bd = 99; for (const b of map.bases) bd = Math.min(bd, hyp(b.x - x, b.z - z)); mo *= smooth(3, 9, bd) * 0.75 + 0.25;
      let cr = smooth(0.5, 0.6, fbm2(x * 0.07 + 9, z * 0.07 + 4, s + 77, 3) + (bio.crustK - 0.5) * 0.34 - (y > 1 ? 0.05 : 0) + smooth(0, -1, y) * 0.3);
      // zastínění: průměrná výška okolí nad bodem
      let o = 0; for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) { const v = map.hgt[clamp(fj + b, 0, map.FH - 1) * map.FW + clamp(fi + a, 0, map.FW - 1)] - y; o += clamp(v, -0.4, 2.4); }
      const big = fbm2(x * 0.045, z * 0.045, s + 60, 3);
      d[k * 4] = clamp(mo, 0, 1) * 255; d[k * 4 + 1] = 0; d[k * 4 + 2] = cr * 255; d[k * 4 + 3] = clamp(0.55 + (big - 0.5) * 0.9 - o * 0.045, 0, 1) * 255;
    }
    this.ctl = new T.DataTexture(d, W, H, T.RGBAFormat, T.UnsignedByteType); this.ctl.magFilter = this.ctl.minFilter = T.LinearFilter; this.ctl.needsUpdate = true;
  }
  build() {
    const { map } = this, S = 12, sd = map.seed; this.chunks = [];
    const H = (x, z) => { // výška i za okrajem
      const cx = clamp(x, 0, map.w), cz = clamp(z, 0, map.h), od = Math.max(Math.abs(x - cx), Math.abs(z - cz)); let y = map.heightAt(cx, cz); if (od > 0) y += (fbm2(x * 0.13, z * 0.13, sd + 90, 3) - 0.35) * Math.min(od, 9) * 0.75 + smooth(0, 7, od) * 1.2; return y; };
    const x0 = -PAD, z0 = -PAD, x1 = map.w + PAD, z1 = map.h + PAD;
    for (let cz = z0; cz < z1; cz += S) for (let cx = x0; cx < x1; cx += S) {
      const inside = cx + S > -1 && cz + S > -1 && cx < map.w + 1 && cz < map.h + 1, st = inside ? 0.5 : 1.5, n = Math.round(S / st), P = [], Nn = [], I = []; let lo = 1e9, hi = -1e9;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        let x = cx + i * st, z = cz + j * st; const e = 0.5, hx = (H(x + e, z) - H(x - e, z)) / (2 * e), hz = (H(x, z + e) - H(x, z - e)) / (2 * e), sl = Math.hypot(hx, hz); let y = H(x, z);
        const k = smooth(0.9, 1.8, sl); if (k > 0) { x += (noise2(x * 1.7, z * 1.7, 5) - 0.5) * 0.42 * k; z += (noise2(x * 1.7, z * 1.7, 9) - 0.5) * 0.42 * k; y += (noise2(x * 2.3, z * 2.3, 13) - 0.5) * 0.5 * k; }
        P.push(x, y, z); lo = Math.min(lo, y); hi = Math.max(hi, y); const l = Math.hypot(hx, 1, hz); Nn.push(-hx / l, 1 / l, -hz / l);
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (Math.abs(P[a * 3 + 1] - P[d * 3 + 1]) < Math.abs(P[b * 3 + 1] - P[c * 3 + 1])) I.push(a, c, d, a, d, b); else I.push(a, c, b, b, c, d); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); const N8 = new Int8Array(Nn.length / 3 * 4); for (let i = 0; i < Nn.length / 3; i++) { N8[i * 4] = Nn[i * 3] * 127; N8[i * 4 + 1] = Nn[i * 3 + 1] * 127; N8[i * 4 + 2] = Nn[i * 3 + 2] * 127; } g.setAttribute('aNor', new T.BufferAttribute(N8, 4, true)); g.setIndex(I);
      g.boundingSphere = new T.Sphere(new T.Vector3(cx + S / 2, (lo + hi) / 2, cz + S / 2), Math.hypot(S * 0.71 + 0.5, (hi - lo) / 2 + 0.5)); const q = new T.Mesh(g, this.m); q.matrixAutoUpdate = false; this.scene.add(q); this.chunks.push(q);
    }
  }
  // ── mlha války ──
  updateFog(fog, team, dt, snap) {
    const v = fog.vis[team], e = fog.exp[team], n = v.length, D = this.fogD, k = snap ? 1 : Math.min(1, dt * 5);
    if (this.fogN !== fog.ver || this.fogK !== team) { this.fogN = fog.ver; this.fogK = team; this.tV = this.soft(v, this.tV, 0); this.tE = this.soft(e, this.tE, 1); this.fogDone = 0; } if (this.fogDone > 1.6 && !snap) return; this.fogDone += dt; const { tV, tE, fogV, fogE } = this;
    for (let i = 0; i < n; i++) { fogV[i] += (tV[i] - fogV[i]) * k; fogE[i] += (tE[i] - fogE[i]) * k; D[i * 2] = fogV[i] * 255; D[i * 2 + 1] = fogE[i] * 255; } this.fog.needsUpdate = true;
  }
  /** Zaoblí okraj viditelnosti, aby mlha nebyla po čtvercích. */
  soft(src, out) {
    const { w, h } = this.map, n = w * h, A = (this.sA ||= new Float32Array(n)); out ||= new Float32Array(n); for (let i = 0; i < n; i++) out[i] = src[i];
    for (let it = 0; it < 2; it++) { for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x; A[i] = (out[x > 0 ? i - 1 : i] + 2 * out[i] + out[x < w - 1 ? i + 1 : i]) * 0.25; } for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x; out[i] = (A[z > 0 ? i - w : i] + 2 * A[i] + A[z < h - 1 ? i + w : i]) * 0.25; } }
    for (let i = 0; i < n; i++) { const q = Math.min(1, Math.max(0, (out[i] - 0.12) / 0.7)); out[i] = q * q * (3 - 2 * q); } return out;
  }
  revealAll() { this.fogD.fill(255); this.fog.needsUpdate = true; }
  // ── otisky ──
  decPass() {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); this.decA = new T.InstancedBufferAttribute(new Float32Array(64 * 4), 4); this.decB = new T.InstancedBufferAttribute(new Float32Array(64 * 4), 4); g.setAttribute('aA', this.decA); g.setAttribute('aB', this.decB);
    const m = mat(`in vec2 position; in vec4 aA, aB; uniform vec2 uMap; out vec2 vP; out vec4 vB; out float vR; void main(){ vP = position; vB = aB; vR = aA.w; float c = cos(aA.w), s = sin(aA.w); vec2 q = mat2(c, -s, s, c) * position * aA.z + aA.xy; gl_Position = vec4(q / uMap * 2. - 1., 0., 1.); }`,
      `in vec2 vP; in vec4 vB; in float vR; out vec4 o; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2)) + vR) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
       void main(){ float r = length(vP), a = atan(vP.y, vP.x); float k = 1. - smoothstep(.35, 1., r + (n(vP * 3.5 + 7.) - .5) * .5 + (n(vec2(a * 3., 1.)) - .5) * .25); o = vB * k; }`,
      {}, { depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor });
    this.decMesh = new T.Mesh(g, m); this.decMesh.frustumCulled = false; this.decS = new T.Scene(); this.decS.add(this.decMesh); this.decC = new T.Camera(); this.fade = new Pass('out vec4 o; void main(){ o = vec4(0., 0., 0., 0.02); }', {}, { transparent: true, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor });
    // ochlazování žhavých míst: násobí jen alfa kanál
    this.cool = new Pass('out vec4 o; void main(){ o = vec4(1., 1., 1., .93); }', {}, { transparent: true, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.SrcAlphaFactor });
  }
  /** Otisk: x, z, poloměr, [saze, útes, struska, žár]. */
  decal(x, z, r, v) { this.decQ.push([x, z, r, Math.random() * 6.28, ...v]); }
  flush(dt) {
    this.coolT = (this.coolT || 0) + dt; const hot = this.coolT > 0.25; if (!this.decQ.length && !(hot && this.hotUntil > performance.now())) return;
    const rt = this.r.getRenderTarget(), ac = this.r.autoClear; this.r.autoClear = false;
    if (hot) { this.coolT = 0; this.cool.draw(this.r, this.decRT); }
    while (this.decQ.length) { const l = this.decQ.splice(0, 64); l.forEach((q, i) => { this.decA.setXYZW(i, q[0], q[1], q[2], q[3]); this.decB.setXYZW(i, q[4], q[5], q[6], q[7]); if (q[7]) this.hotUntil = performance.now() + 15000; }); this.decA.needsUpdate = this.decB.needsUpdate = true; this.decMesh.geometry.instanceCount = l.length; this.r.setRenderTarget(this.decRT); this.r.render(this.decS, this.decC); }
    this.r.setRenderTarget(rt); this.r.autoClear = ac;
  }
  dispose() { for (const c of this.chunks) c.geometry.dispose(); this.hgt.dispose(); this.hor.dispose(); this.ctl.dispose(); this.fog.dispose(); this.decRT.dispose(); }
}

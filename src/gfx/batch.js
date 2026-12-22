// Vykreslení jednotek a staveb: každý druh jedna síť, kosti všech kusů v jedné textuře.
import * as T from 'three';
import { mat, LIGHT, FOGF, U } from './glsl.js';
import { PBR, STIN, SHK, LDIR } from './pbr.js';
import { data, pixels } from '../core/data.js';

export const TW = 1024;
const VS = /* glsl */`
in vec3 position; in vec4 aNor, aCol, aMat, aWav; in vec2 aUv; in float aBone;
uniform sampler2D uBones; uniform int uBase, uStride; uniform mat4 viewMatrix, projectionMatrix;
${LIGHT}${FOGF}
#ifdef SHADOW
uniform sampler2D uHgt; uniform vec4 uHgtR;
#endif
uniform sampler2D uHor;
out vec3 vC, vN, vW, vL, vTeam; out vec4 vM; out vec2 vUv; out vec4 vX; out vec3 vS; out float vK;
vec4 tx(int i){ return texelFetch(uBones, ivec2(i & ${TW - 1}, i >> 10), 0); }
void main(){
  int b0 = uBase + gl_InstanceID * uStride;
  vec4 h0 = tx(b0), h1 = tx(b0 + 1), h2 = tx(b0 + 2);
  int k = b0 + 3 + int(aBone + .5) * 3;
  vec4 r0 = tx(k), r1 = tx(k + 1), r2 = tx(k + 2);
  vec4 P = vec4(position + aWav.xyz * sin(h2.x + aWav.w), 1.);
  vec3 w = vec3(dot(r0, P), dot(r1, P), dot(r2, P));
  vec2 g0 = h0.xz;
  float sun = sunAt(g0); vec3 sd = sunDir(g0);
#ifdef SHADOW
  float rel = max(0., w.y - h0.y); vec2 q = w.xz - sd.xz / max(sd.y, .24) * min(rel, 7.);
  float gy = texture(uHgt, (q - uHgtR.xy) * uHgtR.zw).r;
  vK = sun; vX = h2; vec2 ho = texture(uHor, g0 / uMap).rg; float ht = dot(sd.xz, uLA.xy) < 0. ? ho.r : ho.g;
  vK *= smoothstep(ht - .05, ht + .12, atan(sd.y, length(sd.xz)) / 1.5708) * fogAt(g0).r; vW = vec3(q.x, gy, q.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(q.x, gy + .05, q.y, 1.);
#else
  vN = vec3(dot(r0.xyz, aNor.xyz), dot(r1.xyz, aNor.xyz), dot(r2.xyz, aNor.xyz));
  vC = aCol.rgb * aCol.rgb; vM = vec4(aMat.rgb, aCol.a); vUv = aUv; vTeam = h1.rgb; vX = vec4(h1.a, h2.yzw); vK = floor(aMat.a * 255. / 60. + .5);
  vec2 ho = texture(uHor, g0 / uMap).rg; float ht = dot(sd.xz, uLA.xy) < 0. ? ho.r : ho.g;
  float sh = smoothstep(ht - .05, ht + .12, atan(sd.y, length(sd.xz)) / 1.5708 + (w.y - h0.y) * .035);
  vS = vec3(sun * sh, sun, w.y - h0.y); vL = lmAt(w.xz) * smoothstep(5., 0., w.y - h0.y - 1.);
  vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); if (fogAt(g0).g < .05) gl_Position = vec4(2., 2., 2., 1.);
#endif
}`;
const FS = /* glsl */`
in vec3 vC, vN, vW, vL, vTeam; in vec4 vM; in vec2 vUv; in vec4 vX; in vec3 vS; in float vK; out vec4 o;
${LIGHT}${FOGF}
uniform sampler2DArray uDet; uniform float uGain;
#ifdef GHOST
uniform vec3 uGhost;
#endif
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
void main(){
  vec3 N = normalize(vN), V = normalize(uCam - vW); if (dot(N, V) < -.25) N = -N;
#ifdef GHOST
  float f = pow(1. - abs(dot(N, V)), 1.4), l = smoothstep(.42, .5, abs(fract(vW.y * 2.2 - uTime * .5) - .5)) * .22, q = max(dot(N, normalize(vec3(.4, .8, .3))), 0.); o = vec4(uGhost * (.16 + q * .55 + f * 1.3 + l) + dot(vC, vec3(.3, .5, .2)) * uGhost * .9, .62 + f * .3); return;
#endif
#ifdef CUT
  float cutGlow = 0.;
  if (vX.z > .5) {
    if (vX.z < 1.5) { float y = vX.y; float e = y - vS.z + (h31(floor(vW * 5.)) - .5) * .5; if (e < 0.) discard; cutGlow = smoothstep(.34, 0., e) * (.3 + .7 * smoothstep(.3, 1.5, y)); }
    else { float r = h31(floor(vW * 4.2)) * .8 + h31(floor(vW * 13.)) * .2; if (r > vX.y) discard; cutGlow = smoothstep(.13, 0., vX.y - r); }
  }
#endif
  vec4 dt = texture(uDet, vec3(vUv * (vK > 1.5 && vK < 2.5 ? 1.1 : .62), max(0., vK - 1.)));
  vec3 alb = vC; float gl = vM.g;
  float lum = dot(alb, vec3(.3, .55, .15));
  alb = mix(alb, vTeam * (.3 + lum * 1.25), vM.b);
  if (vK > .5) { alb *= .62 + dt.r * .76; N = normalize(N + vec3(dt.b - .5, 0., dt.a - .5) * (vK < 1.5 ? .5 : .35)); gl *= .55 + dt.g * .9; }
  float ao = vM.a;
  float grd = smoothstep(-.1, .7, vS.z);
  vec3 sd = sunDir(vW.xz), sc = sunCol(sd.y);
  float nl = max(dot(N, sd), 0.), nm = max(dot(N, normalize(MOON)), 0.);
  float up = N.y * .5 + .5;
  vec3 amb = mix(mix(uDarkGnd, uDarkSky, up), mix(uDayGnd, uDaySky, up), vS.y) * ao * mix(.7, 1., grd);
  vec3 lit = amb + sc * nl * vS.x * mix(.6, 1., ao) + uMoon * nm * (1. - vS.y * .85) * mix(.5, 1., ao) + vL * (.55 + .45 * (1. - N.y)) * mix(.55, 1., ao);
  vec3 H = normalize(sd + V); float sp = pow(max(dot(N, H), 0.), 6. + gl * 70.) * gl * gl * 2.6;
  vec3 Hm = normalize(normalize(MOON) + V); float sm = pow(max(dot(N, Hm), 0.), 8. + gl * 50.) * gl * gl;
  vec3 c = alb * lit + (sc * sp * vS.x + uMoon * sm * 1.6 * (1. - vS.y * .7)) * ao;
  float ndv = max(dot(N, V), 0.), fr = pow(1. - ndv, 3.);
  if (vK > 2.5) {
    vec3 R = reflect(-V, N); float s = smoothstep(-.3, .9, R.y);
    vec3 env = mix(mix(uDarkGnd, uDarkSky * 1.7, s), mix(uDayGnd * 1.3, vec3(1.15, 1.05, .95), s * s), vS.y);
    env += sc * pow(max(dot(R, sd), 0.), 24.) * vS.x * 2.2; env += vL * .8;
    vec3 ir = .5 + .5 * cos(6.2832 * (vec3(0., .34, .67) + ndv * .9 + vUv.x * .35 + dot(N, vec3(.35, .5, .2))));
    c = alb * (lit * .34 + .05) + env * (.13 + .72 * fr) * (.5 + .5 * ao) + ir * alb * (.12 + fr * .6) * (.4 + vS.y * .8 + dot(vL, vec3(.3)));
  } else c += mix(uDarkSky, uDaySky, vS.y) * fr * (.18 + gl * .5) * ao;
  vec3 emc = mix(alb, sqrt(alb), .35);
  // bledá záře se ve dne nesmí přepálit do běla
  c += emc * vM.r * vM.r * (2.6 + 1.5 * (1. - vS.y)) * (1. - .62 * vS.y * smoothstep(.4, .85, dot(emc, vec3(.3, .55, .15)))) * vX.w;
#ifdef CUT
  c += mix(vec3(4., 1.5, .35), mix(vec3(.3, 2.6, 2.), vec3(2.6, 2., 2.6), step(2.5, vX.z)), step(1.5, vX.z)) * cutGlow * cutGlow * 1.4;
#endif
  c = mix(c, vec3(1.6, 1.5, 1.4), clamp(vX.x, 0., 1.) * .75);
  vec2 fg = fogAt(vW.xz); c *= mix(.0, 1., clamp(fg.g * .42 + fg.r * .7, 0., 1.));
  o = vec4(c * uGain, 1.);
}`;
const FS_SHADOW = /* glsl */`
in vec4 vX; in float vK; in vec3 vW; out vec4 o;
void main(){ if (vX.z > 1.5 && vX.y < .5) discard; o = vec4(0.02, 0.015, 0.05, vK * .56); }`;

const VS2 = /* glsl */`
in vec4 aPos, aNor, aTan, aBon; in vec2 aUv;
uniform sampler2D uBones; uniform int uBase, uStride; uniform mat4 viewMatrix, projectionMatrix; uniform float uSc; uniform vec3 uRest[NB];
${LIGHT}${FOGF}${SHK}${LDIR}
out vec3 vW, vN, vSc, vSh, vL, vLd; out vec4 vT, vS; out vec2 vUv; flat out vec3 vTeam; flat out vec4 vX; out float vH;
vec4 tx(int i){ return texelFetch(uBones, ivec2(i & ${TW - 1}, i >> 10), 0); }
void main(){
  int b0 = uBase + gl_InstanceID * uStride; vec4 h0 = tx(b0), h1 = tx(b0 + 1), h2 = tx(b0 + 2); vec3 p0 = aPos.xyz * uSc; p0 += aNor.xyz * aPos.w * .16 * sin(h2.x + dot(p0, vec3(2.3, 1.1, 3.1)));
  int bi = int(aBon.x + .5), k = b0 + 3 + bi * 3; vec4 r0 = tx(k), r1 = tx(k + 1), r2 = tx(k + 2), P = vec4(p0 - uRest[bi], 1.); vec3 w = vec3(dot(r0, P), dot(r1, P), dot(r2, P));
#ifdef SKIN
  float wk = aBon.z / 255.; vec4 s0, s1, s2; if (wk < .996) { int b2 = int(aBon.y + .5); k = b0 + 3 + b2 * 3; s0 = tx(k); s1 = tx(k + 1); s2 = tx(k + 2); vec4 Q = vec4(p0 - uRest[b2], 1.); w = mix(vec3(dot(s0, Q), dot(s1, Q), dot(s2, Q)), w, wk); r0 = mix(s0, r0, wk); r1 = mix(s1, r1, wk); r2 = mix(s2, r2, wk); }
#endif
#ifdef SHADOW
  vX = vec4(h1.a, h2.yzw); vW = w; vH = w.y - h0.y; vec3 q = shPos(w, vec3(0.)); gl_Position = vec4(q.xy * 2. - 1., (q.z + .0022) * 2. - 1., 1.); if (fogAt(h0.xz).r < .05 && uFogOn > .5) gl_Position = vec4(2., 2., 2., 1.);
#else
  vN = vec3(dot(r0.xyz, aNor.xyz), dot(r1.xyz, aNor.xyz), dot(r2.xyz, aNor.xyz)); vT = vec4(dot(r0.xyz, aTan.xyz), dot(r1.xyz, aTan.xyz), dot(r2.xyz, aTan.xyz), aNor.w); vUv = aUv; vTeam = h1.rgb; vX = vec4(h1.a, h2.yzw); vW = w; vH = w.y - h0.y;
  vec3 sd = sunDir(w.xz); vS = vec4(sd, sunAt(w.xz)); vSc = sunCol(sd.y); vSh = shPos(w, normalize(vN)); vLd = ldir(w.xz, vL); vL *= smoothstep(6., 0., vH - 1.);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); if (fogAt(h0.xz).g < .05) gl_Position = vec4(2., 2., 2., 1.);
#endif
}`;
const CUTF = /* glsl */`
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float rez(vec3 w, float h, vec4 x){ if (x.z < .5) return 0.; if (x.z < 1.5) { float e = x.y - h + (h31(floor(w * 7.)) - .5) * .35; if (e < 0.) discard; return smoothstep(.2, 0., e) * (.3 + .7 * smoothstep(.3, 1.5, x.y)); } float r = h31(floor(w * 5.)) * .75 + h31(floor(w * 17.)) * .25; if (r > x.y) discard; return smoothstep(.1, 0., x.y - r); }
`;
const FS2 = /* glsl */`
in vec3 vW, vN, vSc, vSh, vL, vLd; in vec4 vT, vS; in vec2 vUv; flat in vec3 vTeam; flat in vec4 vX; in float vH; out vec4 o;
${LIGHT}${FOGF}${SHK}${STIN}${PBR}${CUTF}
uniform sampler2D uT0, uT1, uT2; uniform float uGain, uEmi, uTk;
#ifdef GHOST
uniform vec3 uGhost;
#endif
void main(){
#ifdef CUT
  float hot = rez(vW, vH, vX);
#endif
  vec4 a = texture(uT0, vUv), b = texture(uT1, vUv); vec2 e = texture(uT2, vUv).rg;
  vec3 n = vec3(b.rg * 2. - 1., 0.); n.z = sqrt(max(0., 1. - dot(n.xy, n.xy))); vec3 Ng = normalize(vN), Tg = vT.xyz - Ng * dot(vT.xyz, Ng); Tg /= max(length(Tg), 1e-4); vec3 N = normalize(Tg * n.x + cross(Ng, Tg) * vT.w * n.y + Ng * n.z), V = normalize(uCam - vW); if (dot(Ng, V) < -.35) N = -N;
#ifdef GHOST
  float f = pow(1. - abs(dot(N, V)), 1.4), l = smoothstep(.42, .5, abs(fract(vW.y * 2.2 - uTime * .5) - .5)) * .22, q = max(dot(N, normalize(vec3(.4, .8, .3))), 0.); o = vec4(uGhost * (.12 + q * .42 + f * 1.1 + l) + dot(a.rgb, vec3(.3, .5, .2)) * uGhost * 1.2, .66);
#else
  vec3 alb = a.rgb, tc = mix(vec3(dot(vTeam, vec3(.3, .55, .15))), vTeam, .9); alb = mix(alb, alb * uTk * tc, e.g); float me = a.a, ro = b.b, ao = b.a;
#ifdef ALIAS
  float dv = dot(fwidth(N), vec3(1.)); ro = min(1., ro + dv * dv * .12);
#endif
  vec3 c = svit(N, V, alb, ro, me, ao, vS, vSc, stin(vSh), vL, vLd);
  c += alb * e.r * e.r * uEmi * vX.w;
#ifdef CUT
  c += mix(vec3(6., 2.1, .5), mix(vec3(.2, 2.2, 1.9), vec3(1.4, 2.3, 3.2), step(2.5, vX.z)), step(1.5, vX.z)) * hot * hot * 1.6;
#endif
  c = mix(c, vec3(2.4, 2., 1.6), clamp(vX.x, 0., 1.) * .6); vec2 fg = fogAt(vW.xz); c *= clamp(fg.g * .42 + fg.r * .7, 0., 1.); c = min(c, vec3(60.)); if (!(c.r + c.g + c.b >= 0.)) c = vec3(0.); o = vec4(c * uGain, 1.);
#endif
}`;
const FS2S = /* glsl */`flat in vec4 vX; in vec3 vW; in float vH; out vec4 o; ${CUTF} void main(){ rez(vW, vH, vX); o = vec4(1.); }`;

/** Rozbalí model z Blenderu: hlavička, vrcholy po 24 B, indexy, dvě textury a půlková maska svitu a barvy týmu. */
async function loadOne(type, aniso) {
  const [b, A, D] = await Promise.all([data(`mod/${type}.bin`), pixels(`mod/${type}_a.webp`), pixels(`mod/${type}_d.webp`)]), dv = new DataView(b), hl = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))); let o = 4 + hl; const g = new T.InstancedBufferGeometry(), at = (n, C, k, norm) => { const a = new C(b, o, h.v * k); o += a.byteLength; g.setAttribute(n, new T.BufferAttribute(a, k, norm)); };
  at('aPos', Int16Array, 4, true); at('aNor', Int8Array, 4, true); at('aTan', Int8Array, 4, true); at('aUv', Uint16Array, 2, true); at('aBon', Uint8Array, 4, false); g.setIndex(new T.BufferAttribute(h.v < 65536 ? new Uint16Array(b, o, h.i) : new Uint32Array(b, o, h.i), 1));
  const R = A.w, n = R * R, a = A.d, d = D.d, W = D.w, t0 = new Uint8Array(n * 4), t1 = new Uint8Array(n * 4), H = R >> 1, t2 = new Uint8Array(H * H * 2);
  for (let y = 0; y < R; y++) for (let x = 0, i = y * R * 4, p = y * W * 4 + 1, q = (y + R) * W * 4 + 1, s = (y + 2 * R) * W * 4 + 1; x < R; x++, i += 4, p += 4, q += 4, s += 4) { t0[i] = a[i]; t0[i + 1] = a[i + 1]; t0[i + 2] = a[i + 2]; t0[i + 3] = d[s]; t1[i] = d[p]; t1[i + 1] = d[p + R * 4]; t1[i + 2] = d[q]; const v = d[q + R * 4]; t1[i + 3] = (v * v) / 255; }
  for (let y = 0; y < H; y++) for (let x = 0, i = y * H * 2, p = ((y + 2 * R) * W + R) * 4 + 1; x < H; x++, i += 2, p += 4) { t2[i] = d[p]; t2[i + 1] = d[p + H * 4]; }
  const tx = (q, s, f, cs) => { const t = new T.DataTexture(q, s, s, f, T.UnsignedByteType); t.colorSpace = cs; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  return { baked: true, type, geo: g, bones: h.bones.length, rest: h.bones, skin: h.skin, R: h.R, H: h.H, tris: h.i / 3, verts: h.v, sc: h.sc, tex: [tx(t0, R, T.RGBAFormat, T.SRGBColorSpace), tx(t1, R, T.RGBAFormat, T.NoColorSpace), tx(t2, H, T.RGFormat, T.NoColorSpace)], bi: Object.fromEntries(h.bones.map((q, i) => [q.n, i])), meta: h };
}

export class Models {
  constructor(defs) { this.defs = defs; this.cache = new Map(); this.wait = new Map(); this.aniso = 4; }
  /** Načte modely, které ještě nejsou v paměti. step(podíl) hlásí průběh. */
  async load(list, step = () => 0) { const l = [...new Set(list)].filter((k) => this.defs[k]?.baked && !this.cache.has(k)); let n = 0; await Promise.all(l.map((k) => { let p = this.wait.get(k); if (!p) this.wait.set(k, (p = loadOne(k, this.aniso).catch((e) => { if (!__DEV__) throw e; console.info('náhradní model za', k); return loadOne('houfnice', this.aniso).then((q) => { q.nahrada = true; return q; }); }).then((m) => { const d = (m.def = m.nahrada ? { baked: true } : this.defs[k]); m.pose = d.pose || null; if (typeof d.muzzle?.[0] === 'string') d.muzzle[0] = m.bi[d.muzzle[0]]; if (typeof d.muzzle2 === 'string') d.muzzle2 = m.bi[d.muzzle2]; d.init?.(m); this.cache.set(k, m); }))); return p.then(() => step(++n / l.length)); })); }
  get(type) {
    let m = this.cache.get(type); if (m) return m; const d = this.defs[type]; if (!d) throw new Error('Chybí model ' + type); if (d.baked) throw new Error('Model není načtený: ' + type);
    const B = d.build(), a = B.bake ? B.bake(d.bakeOpt) : B, g = new T.InstancedBufferGeometry(); const A = (n, arr, k, norm) => g.setAttribute(n, new T.BufferAttribute(arr, k, norm));
    A('position', a.pos, 3); A('aNor', a.nor, 4, true); A('aCol', a.col, 4, true); A('aMat', a.mat, 4, true); A('aWav', a.wav, 4); A('aUv', a.uv, 2); A('aBone', a.bon, 1);
    g.setIndex(new T.BufferAttribute(a.idx, 1)); m = { geo: g, bones: a.rest.length, rest: a.rest, pose: d.pose || null, R: a.R, H: a.H, tris: a.tris, verts: a.verts, def: d, type }; this.cache.set(type, m); return m;
  }
}
/** Zápis kostí: násobení 3×4 matic přímo do textury. */
export class Pose {
  constructor(data) { this.d = data; this.o = 0; this.r = new Float32Array(12); }
  root(x, y, z, yaw, pitch = 0, roll = 0, s = 1) {
    const r = this.r, cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
    r[0] = (cy * cz + sy * sx * sz) * s; r[1] = (-cy * sz + sy * sx * cz) * s; r[2] = sy * cx * s; r[3] = x;
    r[4] = cx * sz * s; r[5] = cx * cz * s; r[6] = -sx * s; r[7] = y;
    r[8] = (-sy * cz + cy * sx * sz) * s; r[9] = (sy * sz + cy * sx * cz) * s; r[10] = cy * cx * s; r[11] = z;
  }
  /** Kost i s rodičem p (-1 = kořen): posun, otočení YXZ, měřítko. */
  b(i, p, tx, ty, tz, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const d = this.d, o = this.o + i * 12, A = p < 0 ? this.r : d, q = p < 0 ? 0 : this.o + p * 12;
    const a0 = A[q], a1 = A[q + 1], a2 = A[q + 2], a3 = A[q + 3], a4 = A[q + 4], a5 = A[q + 5], a6 = A[q + 6], a7 = A[q + 7], a8 = A[q + 8], a9 = A[q + 9], a10 = A[q + 10], a11 = A[q + 11];
    let m0 = 1, m1 = 0, m2 = 0, m3 = 0, m4 = 1, m5 = 0, m6 = 0, m7 = 0, m8 = 1;
    if (rx || ry || rz) {
      const cx = Math.cos(rx), s1 = Math.sin(rx), cy = Math.cos(ry), s2 = Math.sin(ry), cz = Math.cos(rz), s3 = Math.sin(rz);
      m0 = cy * cz + s2 * s1 * s3; m1 = -cy * s3 + s2 * s1 * cz; m2 = s2 * cx; m3 = cx * s3; m4 = cx * cz; m5 = -s1; m6 = -s2 * cz + cy * s1 * s3; m7 = s2 * s3 + cy * s1 * cz; m8 = cy * cx;
    }
    m0 *= sx; m3 *= sx; m6 *= sx; m1 *= sy; m4 *= sy; m7 *= sy; m2 *= sz; m5 *= sz; m8 *= sz;
    d[o] = a0 * m0 + a1 * m3 + a2 * m6; d[o + 1] = a0 * m1 + a1 * m4 + a2 * m7; d[o + 2] = a0 * m2 + a1 * m5 + a2 * m8; d[o + 3] = a0 * tx + a1 * ty + a2 * tz + a3;
    d[o + 4] = a4 * m0 + a5 * m3 + a6 * m6; d[o + 5] = a4 * m1 + a5 * m4 + a6 * m7; d[o + 6] = a4 * m2 + a5 * m5 + a6 * m8; d[o + 7] = a4 * tx + a5 * ty + a6 * tz + a7;
    d[o + 8] = a8 * m0 + a9 * m3 + a10 * m6; d[o + 9] = a8 * m1 + a9 * m4 + a10 * m7; d[o + 10] = a8 * m2 + a9 * m5 + a10 * m8; d[o + 11] = a8 * tx + a9 * ty + a10 * tz + a11;
  }
  /** Kloub z klidové polohy modelu: otočení, měřítko, posun navíc. */
  j(i, rx = 0, ry = 0, rz = 0, s = 1, dx = 0, dy = 0, dz = 0, sy = s, sz = s) { const r = this.rest[i], o = r.o; this.b(i, r.p, o[0] + dx, o[1] + dy, o[2] + dz, rx, ry, rz, s, sy, sz); }
  /** Kloub otočený o úhel an kolem osy (ax, ay, az), předtím celý kolem svislice o ry. */
  osa(i, ax, ay, az, an, ry = 0) {
    const R = this.rest[i], o = R.o, d = this.d, k = this.o + i * 12, A = R.p < 0 ? this.r : d, q = R.p < 0 ? 0 : this.o + R.p * 12, c = Math.cos(an), s = Math.sin(an), t = 1 - c, cy = Math.cos(ry), sy = Math.sin(ry);
    const n0 = t * ax * ax + c, n1 = t * ax * ay - s * az, n2 = t * ax * az + s * ay, n3 = t * ax * ay + s * az, n4 = t * ay * ay + c, n5 = t * ay * az - s * ax, n6 = t * ax * az - s * ay, n7 = t * ay * az + s * ax, n8 = t * az * az + c;
    const m0 = cy * n0 + sy * n6, m1 = cy * n1 + sy * n7, m2 = cy * n2 + sy * n8, m6 = cy * n6 - sy * n0, m7 = cy * n7 - sy * n1, m8 = cy * n8 - sy * n2;
    for (let r = 0; r < 3; r++) { const a = A[q + r * 4], b = A[q + r * 4 + 1], e = A[q + r * 4 + 2], f = A[q + r * 4 + 3], z = k + r * 4; d[z] = a * m0 + b * n3 + e * m6; d[z + 1] = a * m1 + b * n4 + e * m7; d[z + 2] = a * m2 + b * n5 + e * m8; d[z + 3] = a * o[0] + b * o[1] + e * o[2] + f; }
  }
  /** Poloha kosti ve světě (pro ústí hlavní apod.). */
  at(i, x, y, z, out) { const d = this.d, o = this.o + i * 12; out.x = d[o] * x + d[o + 1] * y + d[o + 2] * z + d[o + 3]; out.y = d[o + 4] * x + d[o + 5] * y + d[o + 6] * z + d[o + 7]; out.z = d[o + 8] * x + d[o + 9] * y + d[o + 10] * z + d[o + 11]; return out; }
}
export class Batch {
  constructor(models, o = {}) {
    this.models = models; const h = o.rows || 64; this.data = new Float32Array(TW * h * 4); this.max = TW * h;
    this.tex = new T.DataTexture(this.data, TW, h, T.RGBAFormat, T.FloatType); this.tex.magFilter = this.tex.minFilter = T.NearestFilter; this.tex.needsUpdate = true; this.first = true;
    this.pose = new Pose(this.data); this.scene = new T.Scene(); this.shadow = new T.Scene(); this.shadow2 = new T.Scene(); this.scene.matrixWorldAutoUpdate = this.shadow.matrixWorldAutoUpdate = this.shadow2.matrixWorldAutoUpdate = false;
    this.lists = new Map(); this.ent = new Map(); this.uni = o.uniforms || {}; this.shadows = o.shadows !== false; this.ghost = o.ghost || null; this.used = 0; this.stats = { n: 0, tris: 0, calls: 0 };
  }
  meshes(type) {
    let e = this.ent.get(type); if (e) return e; const m = this.models.get(type); if (m.baked) return this.meshes2(type, m); const sh = { uBones: { value: this.tex }, uGain: { value: 1 }, uHgtR: U.uHgtR, ...this.uni };
    const mk = (def, fs, o) => { const u = { ...sh, ...(this.ghost ? { uGhost: this.ghost } : {}), uBase: { value: 0 }, uStride: { value: 3 + m.bones * 3 } }, M = mat(def + VS, def + fs, u, o), q = new T.Mesh(new T.InstancedBufferGeometry(), M); for (const k in m.geo.attributes) q.geometry.setAttribute(k, m.geo.attributes[k]); q.geometry.setIndex(m.geo.index); q.frustumCulled = false; q.matrixAutoUpdate = false; q.visible = false; return q; };
    if (this.ghost) { const G = '#define GHOST\n'; e = { m, a: mk(G, FS, { transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth }), c: mk(G, FS, {}), pre: mk(G, FS, { colorWrite: false }) }; this.scene.add(e.pre, e.a); this.ent.set(type, e); return e; }
    e = { m, a: mk('', FS, {}), c: mk('#define CUT\n', FS, {}) }; this.scene.add(e.a, e.c);
    if (this.shadows) { e.s = mk('#define SHADOW\n', FS_SHADOW, { transparent: true, depthWrite: false, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); e.s.geometry.instanceCount = 0; this.shadow.add(e.s); }
    this.ent.set(type, e); return e;
  }
  /** Vypečený model: textury z Blenderu a fyzikální osvětlení. */
  meshes2(type, m) {
    const NB = m.bones <= 12 ? 12 : m.bones <= 40 ? 40 : 90, rest = new Float32Array(NB * 3); m.rest.forEach((b, i) => rest.set(b.a, i * 3)); const sh = { uBones: { value: this.tex }, uGain: { value: 1 }, uSc: { value: m.sc }, uRest: { value: rest }, uT0: { value: m.tex[0] }, uT1: { value: m.tex[1] }, uT2: { value: m.tex[2] }, uEmi: { value: m.def.emi ?? 7 }, uTk: { value: m.def.skala ? 2.78 : 1.95 }, ...this.uni }, pre = `#define NB ${NB}\n${m.skin ? '#define SKIN\n' : ''}`;
    const mk = (def, fs, o) => { const M = mat(pre + def + VS2, pre + def + fs, { ...sh, ...(this.ghost ? { uGhost: this.ghost } : {}), uBase: { value: 0 }, uStride: { value: 3 + m.bones * 3 } }, o), q = new T.Mesh(new T.InstancedBufferGeometry(), M); for (const k in m.geo.attributes) q.geometry.setAttribute(k, m.geo.attributes[k]); q.geometry.setIndex(m.geo.index); q.frustumCulled = false; q.matrixAutoUpdate = false; q.visible = false; return q; };
    let e; if (this.ghost) { const G = '#define GHOST\n'; e = { m, a: mk(G, FS2, { transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth }), c: mk(G, FS2, {}), pre: mk(G, FS2, { colorWrite: false }) }; this.scene.add(e.pre, e.a); this.ent.set(type, e); return e; }
    e = { m, a: mk('', FS2, {}), c: mk('#define CUT\n', FS2, { side: T.DoubleSide }) }; this.scene.add(e.a, e.c); if (this.shadows) { e.s = mk('#define SHADOW\n', FS2S, { side: T.DoubleSide }); this.shadow2.add(e.s); } this.ent.set(type, e); return e;
  }
  begin() { for (const l of this.lists.values()) { l.n.length = 0; l.c.length = 0; } }
  /** v: { type, x, y, z, yaw, pitch, roll, s, team:[r,g,b], flash, wave, cut (0/1/2/3), prog, glow, anim } */
  add(v) { let l = this.lists.get(v.type); if (!l) this.lists.set(v.type, (l = { n: [], c: [] })); (v.cut ? l.c : l.n).push(v); }
  end() {
    let o = 0; const d = this.data, P = this.pose; this.stats.n = this.stats.tris = this.stats.calls = 0;
    for (const [type, l] of this.lists) {
      const e = this.meshes(type), n = l.n.length + l.c.length; e.a.visible = l.n.length > 0; e.c.visible = l.c.length > 0; if (e.s) e.s.visible = false; if (!n) continue;
      const st = 3 + e.m.bones * 3; if (o + st * n > this.max) { e.a.visible = e.c.visible = false; continue; }
      e.a.material.uniforms.uBase.value = o; e.a.geometry.instanceCount = l.n.length; e.c.material.uniforms.uBase.value = o + st * l.n.length; e.c.geometry.instanceCount = l.c.length;
      if (e.pre) { e.pre.visible = e.a.visible; e.pre.material.uniforms.uBase.value = o; e.pre.geometry.instanceCount = l.n.length; e.pre.material.uniforms.uGhost = e.a.material.uniforms.uGhost = this.ghost; }
      if (e.s) { e.s.visible = true; e.s.material.uniforms.uBase.value = o; e.s.geometry.instanceCount = n; }
      for (const list of [l.n, l.c]) for (const v of list) {
        const k = o * 4; d[k] = v.x; d[k + 1] = v.gy ?? v.y; d[k + 2] = v.z; d[k + 3] = v.s || 1; d[k + 4] = v.team[0]; d[k + 5] = v.team[1]; d[k + 6] = v.team[2]; d[k + 7] = v.flash || 0;
        d[k + 8] = v.wave || 0; d[k + 9] = v.prog ?? 1; d[k + 10] = v.cut || 0; d[k + 11] = v.glow ?? 1;
        P.o = k + 12; P.root(v.x, v.y, v.z, v.yaw || 0, v.pitch || 0, v.roll || 0, v.s || 1);
        P.rest = e.m.rest; if (v.bones) d.set(v.bones, k + 12); else if (e.m.pose) e.m.pose(P, v.anim, v, e.m.bi); else for (let i = 0; i < e.m.bones; i++) P.j(i);
        if (v.post) v.post(P, k + 12, e.m); o += st;
      }
      this.stats.n += n; this.stats.tris += e.m.tris * n; this.stats.calls += (l.n.length ? 1 : 0) + (l.c.length ? 1 : 0);
    }
    this.used = o; const rows = Math.ceil(o / TW); this.tex.clearUpdateRanges(); if (!this.first && rows) for (let r = 0; r < rows; r++) this.tex.addUpdateRange(r * TW * 4, TW * 4); this.first = false; this.tex.needsUpdate = true;
  }
}

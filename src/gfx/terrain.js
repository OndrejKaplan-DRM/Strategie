// Krajina: síť po kusech, skenované povrchy, voda a láva, otisky bitvy, mlha války.
import * as T from 'three';
import { mat, LIGHT, FOGF, U, Pass } from './glsl.js';
import { PBR, STIN, SHK, LDIR } from './pbr.js';
import { pixels } from '../core/data.js';
import { BIOMES } from '../data/biomes.js';
import { TAU, fbm2, noise2, clamp, smooth, hyp } from '../core/math.js';
import { PAD } from '../sim/mapgen.js';

const C = (h) => new T.Color(h);
const VS = /* glsl */ `
in vec3 position; in vec3 aNor; uniform mat4 viewMatrix, projectionMatrix;
${LIGHT}${FOGF}${SHK}${LDIR}
#ifdef SHADOW
void main(){ vec3 q = shPos(position, vec3(0.)); gl_Position = vec4(q.xy * 2. - 1., (q.z + .0022) * 2. - 1., 1.); }
#else
out vec3 vW, vN, vSc, vSh, vL, vLd; out vec4 vS;
void main(){ vW = position; vN = aNor; vec3 d = sunDir(position.xz); vS = vec4(d, sunAt(position.xz)); vSc = sunCol(d.y); vSh = shPos(position, aNor); vLd = ldir(position.xz, vL); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }
#endif
`;
const FS = /* glsl */ `
in vec3 vW, vN, vSc, vSh, vLd, vL; in vec4 vS; out vec4 o;
${LIGHT}${FOGF}${SHK}${STIN}${PBR}
uniform sampler2DArray uZA, uZD, uNA, uND; uniform sampler2D uCtl, uDec, uStop; uniform vec4 uMer, uMer2; uniform float uWat;
// vrstvy krajiny: 0 základ, 1 druhá, 2 krusta, 3 skála, 4 suť, 5 struska; vrstvy národů: 0 panely Molotu, 1 biofilm Benthosu, 2 sklo Plutonu
void main(){
  vec2 p = vW.xz, m = p / uMap;
  // mlha nejdřív: neprozkoumané místo je jen tma a zbytek výpočtu se ušetří
  vec2 out2 = max(abs(m - .5) - .5, 0.) * uMap; float od = max(out2.x, out2.y); vec2 fg = od > 0. ? fogAt(clamp(p, vec2(1.), uMap - 1.)) : fogAt(p); vec3 un = vec3(0.);
  if (fg.g < .995) { float mist = textureLod(uZA, vec3(p * .013 + vec2(uTime * .0025, uTime * .0015), 0.), 3.).a * textureLod(uZA, vec3(p * .021 - vec2(uTime * .002, 0.), 1.), 3.).a; un = vec3(.0028, .0036, .0052) + vec3(.011, .014, .02) * mist * mist * 2.2; }
  if (fg.g + fg.r < .004) { o = vec4(un * (od > 0. ? exp(-od * .7) : 1.), 1.); return; }
  vec3 Ng = normalize(vN); float steep = smoothstep(.84, .6, Ng.y); vec4 ctl = texture(uCtl, m), dec = texture(uDec, m);
  // základ ve dvou měřítkách, aby nebylo vidět opakování
  vec2 u0 = p * uMer.x, uf = vec2(u0.y * .8 - u0.x * .6, u0.x * .8 + u0.y * .6) * .34 + .31; float mk = smoothstep(.34, .66, ctl.a + (texture(uZA, vec3(p * .017, 3.)).a - .5) * .5);
  vec4 A = mix(texture(uZA, vec3(u0, 0.)), texture(uZA, vec3(uf, 0.)), mk), D = mix(texture(uZD, vec3(u0, 0.)), texture(uZD, vec3(uf, 0.)), mk);
  #define VRSTVA(l, uv, w, k) if (w > .015) { vec4 a_ = texture(uZA, vec3(uv, l)), d_ = texture(uZD, vec3(uv, l)); float q_ = smoothstep(-k, k, w * 2. - 1. + (a_.a - A.a) * .9); A = mix(A, a_, q_); D = mix(D, d_, q_); }
  VRSTVA(1., p * uMer.y, ctl.r, .22) VRSTVA(2., p * uMer.z, ctl.b, .2) VRSTVA(4., p * uMer2.x, ctl.g, .3)
  float sl = clamp(dec.b, 0., 1.); VRSTVA(5., p * uMer2.z, sl, .25)
  // obydlená zem: nejdřív jen ušlapaná (bez kamínků, v tónu národa), pak vydlážděná. Je klidnější než okolí, aby na ní vynikly jednotky.
  vec3 zs = texture(uStop, m).rgb; float zw = zs.r + zs.g + zs.b, zu = 0.;
  if (zw > .012) {
    zu = smoothstep(.05, .42, zw + (A.a - .5) * .16 + (ctl.a - .5) * .12); vec3 ton = (zs.r * vec3(.058, .049, .042) + zs.g * vec3(.036, .055, .053) + zs.b * vec3(.082, .086, .104)) / zw;
    D.rg = mix(D.rg, vec2(.5), zu * .7); D.b = mix(D.b, (zs.r * .84 + zs.g * .4 + zs.b * .62) / zw, zu * .8); A.rgb = mix(A.rgb, ton * (.55 + .9 * A.a), zu * .8);
    float zm = max(zs.r, max(zs.g, zs.b)), zq = smoothstep(.44, .82, zm);
    if (zq > .015) { float l = zs.r >= zm ? 0. : zs.g >= zm ? 1. : 2.; vec2 uv = p * (l == 1. ? 1. / 7. : 1. / 8.); vec4 a_ = texture(uNA, vec3(uv, l)), d_ = texture(uND, vec3(uv, l)); float q_ = smoothstep(-.24, .24, zq * 2. - 1. + (a_.a - A.a) * .85); A = mix(A, a_, q_); D = mix(D, d_, q_); }
  }
  vec3 N; vec2 n2 = D.rg * 2. - 1.;
  if (steep > .01) {
    vec2 t = abs(Ng.x) > abs(Ng.z) ? vec2(0., sign(Ng.x)) : vec2(-sign(Ng.z), 0.); vec2 uv = vec2(dot(p, t), -vW.y * 1.15) * uMer.w; vec4 a_ = texture(uZA, vec3(uv, 3.)), d_ = texture(uZD, vec3(uv, 3.)), a2 = texture(uZA, vec3(uv * .37 + .2, 3.)); a_.rgb *= .55 + a2.a * .9;
    float q = smoothstep(-.2, .2, steep * 2. - 1. + (a_.a - A.a) * .5); A = mix(A, a_, q); vec2 r = d_.rg * 2. - 1.; D = mix(D, d_, q); vec3 nr = normalize(Ng + (vec3(t.x, 0., t.y) * r.x + vec3(0., 1., 0.) * r.y) * 1.5); N = normalize(mix(normalize(Ng + vec3(n2.x, 0., -n2.y) * 1.25), nr, q));
  } else N = normalize(Ng + vec3(n2.x, 0., -n2.y) * 1.25);
  vec3 alb = A.rgb * mix(.36 + ctl.a, .8 + .24 * ctl.a, zu * .8); float h = A.a, ro = D.b, ao = mix(.5, 1., smoothstep(0., .6, h)) * (.72 + .28 * smoothstep(.2, .55, ctl.a)), me = 0.;
  float wet = smoothstep(-.42, -.95, vW.y) * uWat; alb *= 1. - wet * .55; ro = mix(ro, .22, wet * .8);
  vec3 em = vec3(0.);
  alb = mix(alb, alb * .12 + .003, clamp(dec.r, 0., 1.) * .88); ro = mix(ro, .93, clamp(dec.r, 0., 1.) * .7);
  vec3 V = normalize(uCam - vW), c = svit(N, V, alb, ro, me, ao, vS, vSc, stin(vSh), vL, vLd) + em;
  float zh = dec.a * smoothstep(.42, .85, 1. - h + (dec.a - .5) * .35); c += mix(vec3(2.6, .22, .02), vec3(6., 1.7, .22), zh) * zh * zh * (.85 + .15 * sin(uTime * 2.3 + p.x * 2. + p.y));
  float k = clamp(fg.g * .36 + fg.r * .7, 0., 1.); c = mix(vec3(dot(c, vec3(.3, .55, .15))) * vec3(.78, .9, 1.15), c, .45 + .55 * fg.r); c = c * k + un * (1. - fg.g); if (od > 0.) c *= exp(-od * .7);
  o = vec4(c, 1.);
}`;
const WVS = /* glsl */ `in vec3 position; uniform mat4 viewMatrix, projectionMatrix; ${LIGHT}${FOGF}${SHK} out vec3 vW, vSc, vSh; out vec4 vS; void main(){ vW = position; vec3 d = sunDir(position.xz); vS = vec4(d, sunAt(position.xz)); vSc = sunCol(d.y); vSh = shPos(position, vec3(0., 1., 0.)); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const WFS = /* glsl */ `
in vec3 vW, vSc, vSh; in vec4 vS; out vec4 o; ${LIGHT}${FOGF}${SHK}${STIN}${PBR}
uniform sampler2DArray uZA, uZD; uniform sampler2D uHgt; uniform vec4 uHgtR; uniform vec3 uWd, uWs; uniform float uGlow, uGloss;
// vlnění: šest směrů, každá vlna trochu ohýbá tu další a celou plochu předem zvlní pomalý ohyb, jinak je na jezeře vidět mřížka.
// Vlnky, které by na obraz vyšly jen na pár bodů, se nekreslí a přejdou do drsnosti odlesku (třetí složka).
vec3 vlny(vec2 p, float t, float px){
  vec2 q = p + 1.1 * vec2(sin(p.y * .31 + 1.4 * sin(p.x * .19 + t * .03)), sin(p.x * .37 + 1.6 * sin(p.y * .16 - t * .02))), g = vec2(0.), d = vec2(.8, .6);
  float f = 1.35, a = .5, s = 0.;
  for (int i = 0; i < 6; i++) { float v = 1. - smoothstep(.35, 1.1, f * px), w = dot(q, d) * f + t * sqrt(f) * 1.25 + dot(g, d) * .9; g += d * cos(w) * a * v; s += a * a * (1. - v); d = vec2(d.x * -.737 - d.y * .676, d.x * .676 - d.y * .737); f *= 1.72; a *= .74; }
  return vec3(g, s);
}
void main(){
  vec2 p = vW.xz; float d = vW.y - texture(uHgt, (p - uHgtR.xy) * uHgtR.zw).r; if (d < -.02) discard; vec3 V = normalize(uCam - vW), c; float k = smoothstep(0., 1.1, d), al;
  if (uGlow > .5) {
    // láva: chladnoucí strusková kůra s puklinami
    vec2 f = vec2(uTime * .006, uTime * .004); vec4 a = texture(uZA, vec3(p * .1 + f, 3.)), b = texture(uZA, vec3(p * .061 - f * .7 + .4, 0.)); float hot = smoothstep(.62, .22, a.a * .62 + b.a * .42) * smoothstep(-.02, .25, d); vec2 r = texture(uZD, vec3(p * .1 + f, 3.)).rg * 2. - 1.; vec3 N = normalize(vec3(r.x * 1.6, 1., -r.y * 1.6));
    c = svit(N, V, a.rgb * .8, .62, 0., .6, vS, vSc, stin(vSh), lmAt(p), vec3(0., 1., 0.)) + mix(vec3(.9, .05, .004), vec3(9., 2.7, .35), hot * hot) * hot * (.86 + .14 * sin(uTime * .9 + p.x * .4 + p.y * .3)); al = 1.;
  } else {
    float mel = smoothstep(0., .5, d), vitr = .3 + 1.05 * smoothstep(.46, .78, textureLod(uZA, vec3(p * .021 + vec2(uTime * .0025, 0.), 0.), 5.).a); vec3 vl = vlny(p, uTime, max(length(dFdx(p)), length(dFdy(p)))); vec2 a = vl.xy * mix(.05, .11, mel) * vitr; vec3 N = normalize(vec3(-a.x, 1., -a.y)); float nv = max(dot(N, V), .03), fr = .02 + .98 * pow(1. - nv, 5.);
    vec3 lit = mix(uDarkSky, uDaySky + vSc * .32 * max(vS.y, 0.) * stin(vSh), vS.w) + lmAt(p); c = mix(uWs, uWd, k) * lit; vec3 R = reflect(-V, N); R.y = abs(R.y); c = mix(c, okoli(R, .2, vS.w), min(1., fr * 1.8 + .055) * uGloss); c += (uWs * .05 + vec3(.003, .006, .010)) * (1. - vS.w) * (.7 + a.x * 1.6); bool dn = vS.w > .5; vec3 L = dn ? vS.xyz : normalize(MOON), H = normalize(L + V); c += (dn ? vSc * vS.w : uMoon * 2.5 * (1. - vS.w)) * min(ggx(max(dot(N, H), 0.), .0025 + vl.z * .012 * vitr) * .02, 14.) * stin(vSh);
    float fo = smoothstep(.17, .0, d + (a.x + a.y) * .5 + sin(uTime * .8 + p.x + p.y) * .02); c += fo * .1 * lit; al = mix(.5, .97, k);
  }
  vec2 fg = fogAt(clamp(p, vec2(1.), uMap - 1.)); c *= clamp(fg.g * .36 + fg.r * .7, 0., 1.); vec2 e = max(abs(p / uMap - .5) - .5, 0.) * uMap; c *= exp(-max(e.x, e.y) * .7); o = vec4(c, al);
}`;

/** Načte vrstvy země jedné krajiny do dvou polí textur. */
export async function loadGround(bio, aniso = 4) {
  return vrstvy([...bio.zem, 'struska'], aniso);
}
/** Povrchy obydlené země tří národů, společné pro všechny krajiny. */
export const loadNarody = (aniso = 4) => vrstvy(['panely', 'povlak', 'sklo'], aniso);
async function vrstvy(L, aniso) {
  const P = await Promise.all(L.flatMap((n) => [pixels(`zem/${n}_a.webp`), pixels(`zem/${n}_d.webp`)])),
    S = P[0].w,
    n = S * S * 4,
    A = new Uint8Array(n * L.length),
    D = new Uint8Array(n * L.length);
  L.forEach((_, l) => {
    const a = P[l * 2].d,
      d = P[l * 2 + 1].d,
      W = S * 2;
    for (let y = 0; y < S; y++)
      for (
        let x = 0, i = y * S * 4, o = l * n + i, q = y * W * 4 + 1, r = (y + S) * W * 4 + 1;
        x < S;
        x++, i += 4, o += 4, q += 4, r += 4
      ) {
        A[o] = a[i];
        A[o + 1] = a[i + 1];
        A[o + 2] = a[i + 2];
        A[o + 3] = d[q];
        D[o] = d[q + S * 4];
        D[o + 1] = d[r];
        D[o + 2] = d[r + S * 4];
        D[o + 3] = 255;
      }
  });
  const mk = (d, cs) => {
    const t = new T.DataArrayTexture(d, S, S, L.length);
    t.format = T.RGBAFormat;
    t.type = T.UnsignedByteType;
    t.colorSpace = cs;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = aniso;
    t.needsUpdate = true;
    return t;
  };
  return { A: mk(A, T.SRGBColorSpace), D: mk(D, T.NoColorSpace) };
}

/** Hladina jen tam, kde země klesá pod ni. */
function waterGeo(m, y) {
  const pos = [],
    idx = [],
    S = 2;
  for (let z = 0; z < m.h; z += S)
    for (let x = 0; x < m.w; x += S) {
      let low = false;
      for (let b = 0; b <= S * 2 && !low; b++)
        for (let a = 0; a <= S * 2; a++) {
          const i = x * 2 + a,
            j = z * 2 + b;
          if (i < m.FW && j < m.FH && m.hgt[j * m.FW + i] < y + 0.12) {
            low = true;
            break;
          }
        }
      if (!low) continue;
      const n = pos.length / 3;
      pos.push(x, y, z, x, y, z + S, x + S, y, z + S, x + S, y, z);
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos.length ? pos : [0, -50, 0, 0, -50, 0, 0, -50, 0], 3));
  g.setIndex(idx.length ? idx : [0, 1, 2]);
  return g;
}
export class Terrain {
  constructor(renderer, map, ground, narody) {
    this.map = map;
    this.r = renderer;
    const { w, h } = map,
      bio = (this.bio = BIOMES[map.biome]);
    U.uMap.value.set(w, h);
    this.scene = new T.Scene();
    this.scene.matrixWorldAutoUpdate = false;
    this.water = new T.Scene();
    this.water.matrixWorldAutoUpdate = false;
    // výšková textura
    const f = (this.hw = map.FW),
      g = (this.hh = map.FH);
    this.hgt = new T.DataTexture(map.hgt, f, g, T.RedFormat, T.FloatType);
    this.hgt.magFilter = this.hgt.minFilter = renderer.extensions.has('OES_texture_float_linear')
      ? T.LinearFilter
      : T.NearestFilter;
    this.hgt.needsUpdate = true;
    U.uHgt.value = this.hgt;
    U.uHgtR.value.set(-0.25, -0.25, 2 / f, 2 / g);
    this.control();
    // mlha války
    this.fogD = new Uint8Array(w * h * 2);
    this.fogV = new Float32Array(w * h);
    this.fogE = new Float32Array(w * h);
    this.fog = new T.DataTexture(this.fogD, w, h, T.RGFormat, T.UnsignedByteType);
    this.fog.magFilter = this.fog.minFilter = T.LinearFilter;
    this.fog.unpackAlignment = 1;
    this.fog.needsUpdate = true;
    U.uFog.value = this.fog;
    // otisky bitvy
    this.decRT = new T.WebGLRenderTarget(1024, 1024, {
      depthBuffer: false,
      type: T.UnsignedByteType,
      generateMipmaps: false,
    });
    renderer.setRenderTarget(this.decRT);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.setRenderTarget(null);
    this.decQ = [];
    this.decPass();
    const tx = { uZA: { value: ground.A }, uZD: { value: ground.D } },
      nr = { uNA: { value: narody.A }, uND: { value: narody.D } },
      k = bio.mer.map((v) => 1 / v);
    this.m = mat(VS, FS, {
      ...tx,
      ...nr,
      uCtl: { value: this.ctl },
      uDec: { value: this.decRT.texture },
      uMer: { value: new T.Vector4(k[0], k[1], k[2], k[3]) },
      uMer2: { value: new T.Vector4(k[4], 1 / 5.5, 1 / 6, 0) },
      uWat: { value: bio.water.glow > 0.5 ? 0 : 1 },
    });
    this.shadow = new T.Scene();
    this.shadow.matrixWorldAutoUpdate = false;
    this.ms = mat('#define SHADOW\n' + VS, 'out vec4 o; void main(){ o = vec4(1.); }', {}, { side: T.DoubleSide });
    this.build();
    if (map.lev.some((l) => l === 0)) {
      const W = bio.water,
        wm = mat(
          WVS,
          WFS,
          {
            ...tx,
            uWd: { value: C(W.deep) },
            uWs: { value: C(W.shallow) },
            uGlow: { value: W.glow },
            uGloss: { value: W.gloss },
            uHgtR: U.uHgtR,
          },
          { transparent: true, depthWrite: false }
        );
      const geo = waterGeo(map, W.glow > 0.5 ? -1.25 : -0.85);
      const q = new T.Mesh(geo, wm);
      q.frustumCulled = false;
      this.water.add(q);
      this.waterM = wm;
    }
  }
  h(x, z) {
    return this.map.heightAt(x, z);
  }
  /** Řídicí mapa: R porost, B krusta, A velké skvrny a zastínění v koutech. */
  control() {
    const { map, bio } = this,
      N = 2,
      W = map.w * N,
      H = map.h * N,
      d = new Uint8Array(W * H * 4),
      s = map.seed;
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const x = (i + 0.5) / N,
          z = (j + 0.5) / N,
          k = j * W + i,
          c = (z | 0) * map.w + (x | 0),
          fi = Math.min(map.FW - 2, Math.round(x * 2)),
          fj = Math.min(map.FH - 2, Math.round(z * 2)),
          y = map.hgt[fj * map.FW + fi];
        let mo =
          smooth(0.4, 0.66, fbm2(x * 0.09, z * 0.09, s + 41, 4)) * bio.mossK +
          (fbm2(x * 0.3, z * 0.3, s + 8, 2) - 0.5) * 0.3;
        if (map.rmp[c]) mo *= 0.25;
        let bd = 99;
        for (const b of map.bases) bd = Math.min(bd, hyp(b.x - x, b.z - z));
        mo *= smooth(3, 9, bd) * 0.75 + 0.25;
        let cr = smooth(
          0.46,
          0.66,
          fbm2(x * 0.07 + 9, z * 0.07 + 4, s + 77, 3) +
            (fbm2(x * 0.42, z * 0.42, s + 19, 3) - 0.5) * 0.42 +
            (bio.crustK - 0.5) * 0.34 -
            (y > 1 ? 0.05 : 0) +
            smooth(0, -1, y) * 0.3
        );
        // zastínění: průměrná výška okolí nad bodem
        let o = 0;
        for (const [a, b] of [
          [3, 0],
          [-3, 0],
          [0, 3],
          [0, -3],
          [2, 2],
          [-2, 2],
          [2, -2],
          [-2, -2],
        ]) {
          const v = map.hgt[clamp(fj + b, 0, map.FH - 1) * map.FW + clamp(fi + a, 0, map.FW - 1)] - y;
          o += clamp(v, -0.4, 2.4);
        }
        const big = fbm2(x * 0.045, z * 0.045, s + 60, 3);
        d[k * 4] = clamp(mo, 0, 1) * 255;
        d[k * 4 + 1] =
          clamp(
            smooth(0.5, 3.6, o) * 1.15 + (fbm2(x * 0.5, z * 0.5, s + 5, 2) - 0.5) * 0.7 * smooth(0.1, 1.5, o),
            0,
            1
          ) * 255;
        d[k * 4 + 2] = cr * 255;
        d[k * 4 + 3] =
          clamp(0.55 + (big - 0.5) * 1.15 + (fbm2(x * 0.17, z * 0.17, s + 23, 3) - 0.5) * 0.3 - o * 0.045, 0, 1) * 255;
      }
    this.ctl = new T.DataTexture(d, W, H, T.RGBAFormat, T.UnsignedByteType);
    this.ctl.magFilter = this.ctl.minFilter = T.LinearFilter;
    this.ctl.needsUpdate = true;
  }
  build() {
    const { map } = this,
      S = 12,
      sd = map.seed;
    this.chunks = [];
    const H = (x, z) => {
      // výška i za okrajem
      const cx = clamp(x, 0, map.w),
        cz = clamp(z, 0, map.h),
        od = Math.max(Math.abs(x - cx), Math.abs(z - cz));
      let y = map.heightAt(cx, cz);
      if (od > 0) y += (fbm2(x * 0.13, z * 0.13, sd + 90, 3) - 0.35) * Math.min(od, 9) * 0.75 + smooth(0, 7, od) * 1.2;
      return y;
    };
    const x0 = -PAD,
      z0 = -PAD,
      x1 = map.w + PAD,
      z1 = map.h + PAD;
    for (let cz = z0; cz < z1; cz += S)
      for (let cx = x0; cx < x1; cx += S) {
        const inside = cx + S > -1 && cz + S > -1 && cx < map.w + 1 && cz < map.h + 1,
          st = inside ? 0.5 : 1.5,
          n = Math.round(S / st),
          P = [],
          Nn = [],
          I = [];
        let lo = 1e9,
          hi = -1e9;
        for (let j = 0; j <= n; j++)
          for (let i = 0; i <= n; i++) {
            let x = cx + i * st,
              z = cz + j * st;
            const e = 0.5,
              hx = (H(x + e, z) - H(x - e, z)) / (2 * e),
              hz = (H(x, z + e) - H(x, z - e)) / (2 * e),
              sl = Math.hypot(hx, hz);
            let y = H(x, z);
            const k = smooth(0.9, 1.8, sl);
            if (k > 0) {
              x += (noise2(x * 1.7, z * 1.7, 5) - 0.5) * 0.42 * k;
              z += (noise2(x * 1.7, z * 1.7, 9) - 0.5) * 0.42 * k;
              y += (noise2(x * 2.3, z * 2.3, 13) - 0.5) * 0.5 * k;
            }
            P.push(x, y, z);
            lo = Math.min(lo, y);
            hi = Math.max(hi, y);
            const l = Math.hypot(hx, 1, hz);
            Nn.push(-hx / l, 1 / l, -hz / l);
          }
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const a = j * (n + 1) + i,
              b = a + 1,
              c = a + n + 1,
              d = c + 1;
            if (Math.abs(P[a * 3 + 1] - P[d * 3 + 1]) < Math.abs(P[b * 3 + 1] - P[c * 3 + 1])) I.push(a, c, d, a, d, b);
            else I.push(a, c, b, b, c, d);
          }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
        const N8 = new Int8Array((Nn.length / 3) * 4);
        for (let i = 0; i < Nn.length / 3; i++) {
          N8[i * 4] = Nn[i * 3] * 127;
          N8[i * 4 + 1] = Nn[i * 3 + 1] * 127;
          N8[i * 4 + 2] = Nn[i * 3 + 2] * 127;
        }
        g.setAttribute('aNor', new T.BufferAttribute(N8, 4, true));
        g.setIndex(I);
        g.boundingSphere = new T.Sphere(
          new T.Vector3(cx + S / 2, (lo + hi) / 2, cz + S / 2),
          Math.hypot(S * 0.71 + 0.5, (hi - lo) / 2 + 0.5)
        );
        const q = new T.Mesh(g, this.m);
        q.matrixAutoUpdate = false;
        this.scene.add(q);
        this.chunks.push(q);
        const v = new T.Mesh(g, this.ms);
        v.matrixAutoUpdate = false;
        v.frustumCulled = false;
        this.shadow.add(v);
      }
  }
  // ── mlha války ──
  updateFog(fog, team, dt, snap) {
    const v = fog.vis[team],
      e = fog.exp[team],
      n = v.length,
      D = this.fogD,
      k = snap ? 1 : Math.min(1, dt * 5);
    if (this.fogN !== fog.ver || this.fogK !== team) {
      this.fogN = fog.ver;
      this.fogK = team;
      this.tV = this.soft(v, this.tV, 0);
      this.tE = this.soft(e, this.tE, 1);
      this.fogDone = 0;
    }
    if (this.fogDone > 1.6 && !snap) return;
    this.fogDone += dt;
    const { tV, tE, fogV, fogE } = this;
    for (let i = 0; i < n; i++) {
      fogV[i] += (tV[i] - fogV[i]) * k;
      fogE[i] += (tE[i] - fogE[i]) * k;
      D[i * 2] = fogV[i] * 255;
      D[i * 2 + 1] = fogE[i] * 255;
    }
    this.fog.needsUpdate = true;
  }
  /** Zaoblí okraj viditelnosti, aby mlha nebyla po čtvercích. */
  soft(src, out) {
    const { w, h } = this.map,
      n = w * h,
      A = (this.sA ||= new Float32Array(n));
    out ||= new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = src[i];
    for (let it = 0; it < 2; it++) {
      for (let z = 0; z < h; z++)
        for (let x = 0; x < w; x++) {
          const i = z * w + x;
          A[i] = (out[x > 0 ? i - 1 : i] + 2 * out[i] + out[x < w - 1 ? i + 1 : i]) * 0.25;
        }
      for (let z = 0; z < h; z++)
        for (let x = 0; x < w; x++) {
          const i = z * w + x;
          out[i] = (A[z > 0 ? i - w : i] + 2 * A[i] + A[z < h - 1 ? i + w : i]) * 0.25;
        }
    }
    for (let i = 0; i < n; i++) {
      const q = Math.min(1, Math.max(0, (out[i] - 0.12) / 0.7));
      out[i] = q * q * (3 - 2 * q);
    }
    return out;
  }
  revealAll() {
    this.fogD.fill(255);
    this.fog.needsUpdate = true;
  }
  // ── otisky ──
  decPass() {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.decA = new T.InstancedBufferAttribute(new Float32Array(64 * 4), 4);
    this.decB = new T.InstancedBufferAttribute(new Float32Array(64 * 4), 4);
    g.setAttribute('aA', this.decA);
    g.setAttribute('aB', this.decB);
    const m = mat(
      `in vec2 position; in vec4 aA, aB; uniform vec2 uMap; out vec2 vP; out vec4 vB; out float vR; void main(){ vP = position; vB = aB; vR = aA.w; float c = cos(aA.w), s = sin(aA.w); vec2 q = mat2(c, -s, s, c) * position * aA.z + aA.xy; gl_Position = vec4(q / uMap * 2. - 1., 0., 1.); }`,
      `in vec2 vP; in vec4 vB; in float vR; out vec4 o; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2)) + vR) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
       void main(){ float r = length(vP), a = atan(vP.y, vP.x); float k = 1. - smoothstep(.35, 1., r + (n(vP * 3.5 + 7.) - .5) * .5 + (n(vec2(a * 3., 1.)) - .5) * .25); o = vB * k; }`,
      {},
      {
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending: T.CustomBlending,
        blendEquation: T.AddEquation,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
        blendSrcAlpha: T.OneFactor,
        blendDstAlpha: T.OneFactor,
      }
    );
    this.decMesh = new T.Mesh(g, m);
    this.decMesh.frustumCulled = false;
    this.decS = new T.Scene();
    this.decS.add(this.decMesh);
    this.decC = new T.Camera();
    // zavátí: saze (kanál R) prach pomalu zakrývá, asi za sedm minut
    this.zavej = new Pass(
      'out vec4 o; void main(){ o = vec4(.96, 1., 1., 1.); }',
      {},
      {
        transparent: true,
        blending: T.CustomBlending,
        blendSrc: T.ZeroFactor,
        blendDst: T.SrcColorFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneFactor,
      }
    );
    // ochlazování žhavých míst: násobí jen alfa kanál
    this.cool = new Pass(
      'out vec4 o; void main(){ o = vec4(1., 1., 1., .93); }',
      {},
      {
        transparent: true,
        blending: T.CustomBlending,
        blendSrc: T.ZeroFactor,
        blendDst: T.OneFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.SrcAlphaFactor,
      }
    );
  }
  /** Otisk: x, z, poloměr, [saze, volné, struska, žár]. */
  decal(x, z, r, v) {
    this.decQ.push([x, z, r, Math.random() * TAU, ...v]);
  }
  flush(dt) {
    this.zavT = (this.zavT || 0) + dt;
    this.coolT = (this.coolT || 0) + dt;
    const hot = this.coolT > 0.25;
    if (!this.decQ.length && !(hot && this.hotUntil > performance.now())) return;
    const rt = this.r.getRenderTarget(),
      ac = this.r.autoClear;
    this.r.autoClear = false;
    if (hot) {
      this.coolT = 0;
      this.cool.draw(this.r, this.decRT);
    }
    if (this.zavT > 16) {
      this.zavT = 0;
      this.zavej.draw(this.r, this.decRT);
    }
    while (this.decQ.length) {
      const l = this.decQ.splice(0, 64);
      l.forEach((q, i) => {
        this.decA.setXYZW(i, q[0], q[1], q[2], q[3]);
        this.decB.setXYZW(i, q[4], q[5], q[6], q[7]);
        if (q[7]) this.hotUntil = performance.now() + 15000;
      });
      this.decA.needsUpdate = this.decB.needsUpdate = true;
      this.decMesh.geometry.instanceCount = l.length;
      this.r.setRenderTarget(this.decRT);
      this.r.render(this.decS, this.decC);
    }
    this.r.setRenderTarget(rt);
    this.r.autoClear = ac;
  }
  dispose() {
    for (const c of this.chunks) c.geometry.dispose();
    for (const m of this.water.children) m.geometry.dispose();
    this.decMesh.geometry.dispose();
    this.hgt.dispose();
    this.ctl.dispose();
    this.fog.dispose();
    this.decRT.dispose();
  }
}

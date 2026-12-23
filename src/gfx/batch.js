// Vykreslení jednotek, staveb a skal: každý druh jedna síť, kosti všech kusů v jedné textuře.
import * as T from 'three';
import { mat, LIGHT, FOGF } from './glsl.js';
import { PBR, STIN, SHK, LDIR } from './pbr.js';
import { Pose } from './pose.js';
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';

export const TW = 1024;
const VS = /* glsl */ `
in vec4 aPos, aNor, aTan, aBon; in vec2 aUv;
uniform sampler2D uBones; uniform int uBase, uStride; uniform mat4 viewMatrix, projectionMatrix; uniform float uSc; uniform vec3 uRest[NB];
${LIGHT}${FOGF}${SHK}${LDIR}
#ifdef MASKA
flat out float vSt;
#elif defined(OBRYS)
uniform vec4 uObr; uniform float uObK; flat out vec4 vO;
#else
out vec3 vW, vN, vSc, vSh, vL, vLd; out vec4 vT, vS; out vec2 vUv; flat out vec3 vTeam; flat out vec4 vX; flat out float vZiv; out float vH;
#endif
vec4 tx(int i){ return texelFetch(uBones, ivec2(i & ${TW - 1}, i >> 10), 0); }
void main(){
  int b0 = uBase + gl_InstanceID * uStride; vec4 h0 = tx(b0), h1 = tx(b0 + 1), h2 = tx(b0 + 2); vec3 p0 = aPos.xyz * uSc; p0 += aNor.xyz * aPos.w * .16 * sin(h2.x + dot(p0, vec3(2.3, 1.1, 3.1)));
  int bi = int(aBon.x + .5), k = b0 + 3 + bi * 3; vec4 r0 = tx(k), r1 = tx(k + 1), r2 = tx(k + 2), P = vec4(p0 - uRest[bi], 1.); vec3 w = vec3(dot(r0, P), dot(r1, P), dot(r2, P));
#ifdef SKIN
  float wk = aBon.z / 255.; vec4 s0, s1, s2; if (wk < .996) { int b2 = int(aBon.y + .5); k = b0 + 3 + b2 * 3; s0 = tx(k); s1 = tx(k + 1); s2 = tx(k + 2); vec4 Q = vec4(p0 - uRest[b2], 1.); w = mix(vec3(dot(s0, Q), dot(s1, Q), dot(s2, Q)), w, wk); r0 = mix(s0, r0, wk); r1 = mix(s1, r1, wk); r2 = mix(s2, r2, wk); }
#endif
#ifdef SHADOW
  vX = vec4(h1.a, h2.yzw); vW = w; vH = w.y - h0.y; vec3 q = shPos(w, vec3(0.)); gl_Position = vec4(q.xy * 2. - 1., (q.z + .0022) * 2. - 1., 1.); if (fogAt(h0.xz).r < .05 && uFogOn > .5) gl_Position = vec4(2., 2., 2., 1.);
#elif defined(OBRYS)
  vec3 n_ = mat3(viewMatrix) * vec3(dot(r0.xyz, aNor.xyz), dot(r1.xyz, aNor.xyz), dot(r2.xyz, aNor.xyz)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); gl_Position.xy += n_.xy / max(length(n_.xy), 1e-4) * uObr.xy * uObK * gl_Position.w;
  float d_ = sunAt(h0.xz); vO = vec4(h1.rgb / max(max(h1.r, h1.g), max(h1.b, .01)) * mix(1.25, 1.7, d_), uObr.z); if (h0.a < .5 || fogAt(h0.xz).g < .05) gl_Position = vec4(2., 2., 2., 1.);
#elif defined(MASKA)
  vSt = h0.a; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); if (h0.a < .5 || fogAt(h0.xz).g < .05) gl_Position = vec4(2., 2., 2., 1.);
#else
  vN = vec3(dot(r0.xyz, aNor.xyz), dot(r1.xyz, aNor.xyz), dot(r2.xyz, aNor.xyz)); vT = vec4(dot(r0.xyz, aTan.xyz), dot(r1.xyz, aTan.xyz), dot(r2.xyz, aTan.xyz), aNor.w); vUv = aUv; vTeam = h1.rgb; vX = vec4(h1.a, h2.yzw); vZiv = step(.5, h0.a); vW = w; vH = w.y - h0.y;
  vec3 sd = sunDir(w.xz); vS = vec4(sd, sunAt(w.xz)); vSc = sunCol(sd.y); vSh = shPos(w, normalize(vN)); vLd = ldir(w.xz, vL); vL *= smoothstep(6., 0., vH - 1.);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); if (fogAt(h0.xz).g < .05) gl_Position = vec4(2., 2., 2., 1.);
#endif
}`;
// Rozestavěné a mizející modely. x.y = postup, x.z = způsob (1 Huť, 2 Příliv, 3 Chór). Vrací žár hrany, -1 = holá kostra.
const CUTF = /* glsl */ `
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n31(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(1., 0.); return mix(mix(mix(h31(i), h31(i + e.xyy), f.x), mix(h31(i + e.yxy), h31(i + e.xxy), f.x), f.y), mix(mix(h31(i + e.yyx), h31(i + e.xyx), f.x), mix(h31(i + e.yxx), h31(i + 1.), f.x), f.y), f.z); }
float rez(vec3 w, float h, vec4 x){
  if (x.z < .5) return 0.;
  if (x.z < 1.5) {                                                        // plechy přibývají po tabulích, nad nimi stojí kostra z nosníků
    float e = x.y - h + (h31(vec3(floor(w.x * 1.7), 3., floor(w.z * 1.7))) - .5) * .8;
    if (e < 0.) { if (e < -1.7) discard; vec3 n = abs(cross(dFdx(w), dFdy(w))), g = step(vec3(.44), abs(fract(w * 1.45) - .5)); if ((n.x > max(n.y, n.z) ? max(g.y, g.z) : n.y > n.z ? max(g.x, g.z) : max(g.x, g.y)) < .5) discard; return -1.; }
    return smoothstep(.16, 0., e) * step(.66, h31(floor(w * 6.) + floor(vec3(uTime * 7.))));
  }
  float r; if (x.z < 2.5) r = smoothstep(.22, .78, n31(w * 2.6) * .6 + n31(w * 6.3) * .28 + n31(w * 15.) * .12);
  else { vec3 q = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6) * w; r = h31(floor(q * 3.1)) * .55 + h31(floor(q.yzx * 7.3 + q * 2.1)) * .45; }
  if (r > x.y) discard; return smoothstep(.07, 0., x.y - r);
}
`;
// Jednotky a stavby musí vystoupit ze země v každé krajině i v noci. Rozhoduje odstín, ne jas: celý stroj dostane shora nádech barvy hráče,
// k tomu světlou hranu a v noci měkké světlo od kamery. Krajina (vZiv = 0) nic z toho nedostane.
const VYSTUP = /* glsl */ `
vec3 vystup(vec3 N, vec3 V, vec3 alb, vec3 team, float nater, float ao, float day){
  float nv = max(dot(N, V), 0.), kl = .5 + .5 * dot(N, vec3(-.33, .82, .47)), hrana = pow(1. - nv, 2.4) * smoothstep(-.35, .45, N.y) * (.35 + .65 * ao);
  vec3 lem = mix(mix(vec3(.5, .62, .85), vec3(1., .93, .82), day), team * 1.3, .5);
  return alb * (kl * kl * ao * mix(uVyr.y, uVyr.x, day) + nater * mix(.5, .25, day)) + lem * hrana * uVyr.z * mix(.5, .9, day);
}
`;
const FS = /* glsl */ `
in vec3 vW, vN, vSc, vSh, vL, vLd; in vec4 vT, vS; in vec2 vUv; flat in vec3 vTeam; flat in vec4 vX; flat in float vZiv; in float vH; out vec4 o;
${LIGHT}${FOGF}${SHK}${STIN}${PBR}${CUTF}
uniform sampler2D uT0, uT1, uT2; uniform float uGain, uEmi, uEmD, uTk, uNat; uniform vec2 uTon; uniform vec4 uVyr;
${VYSTUP}
#ifdef GHOST
uniform vec3 uGhost;
#endif
void main(){
#ifdef CUT
  float hot = rez(vW, vH, vX); bool kos = hot < 0.; hot = max(hot, 0.);
#endif
  vec4 a = texture(uT0, vUv), b = texture(uT1, vUv); vec2 e = texture(uT2, vUv).rg;
  vec3 n = vec3(b.rg * 2. - 1., 0.); n.z = sqrt(max(0., 1. - dot(n.xy, n.xy))); vec3 Ng = normalize(vN), Tg = vT.xyz - Ng * dot(vT.xyz, Ng); Tg /= max(length(Tg), 1e-4); vec3 N = normalize(Tg * n.x + cross(Ng, Tg) * vT.w * n.y + Ng * n.z), V = normalize(uCam - vW); if (dot(Ng, V) < -.35) N = -N;
#ifdef GHOST
  float f = pow(1. - abs(dot(N, V)), 1.4), l = smoothstep(.42, .5, abs(fract(vW.y * 2.2 - uTime * .5) - .5)) * .22, q = max(dot(N, normalize(vec3(.4, .8, .3))), 0.); o = vec4(uGhost * (.12 + q * .42 + f * 1.1 + l) + dot(a.rgb, vec3(.3, .5, .2)) * uGhost * 1.2, .66);
#else
  float nat = vZiv > .5 ? mix(e.g, smoothstep(.04, .5, e.g), uNat) : e.g; vec3 alb = a.rgb, tc = mix(vec3(dot(vTeam, vec3(.3, .55, .15))), vTeam, mix(.86, 1., vZiv)); alb = mix(alb, alb * uTk * tc * (1. + .45 * vZiv), nat); vec3 jas = vTeam / max(max(vTeam.r, vTeam.g), max(vTeam.b, .01));
  if (vZiv > .5) { float l = dot(alb, vec3(.3, .55, .15)), k = uVyr.w * (1. - nat) * (1. - min(e.r * 1.6, 1.)); alb = mix(alb, l * vec3(.84, .96, 1.14), uTon.y * k); alb = mix(alb, (l + .012) * mix(vec3(dot(jas, vec3(.3, .55, .15))), jas, .9) * 1.75, uTon.x * k * smoothstep(-.1, .8, N.y)); }
  float me = a.a, ro = b.b, ao = b.a; float uhel = max(-vX.x, 0.); alb *= 1. - uhel; ro = mix(ro, .92, uhel * .7);
#ifdef CUT
  if (kos) { alb = vec3(.085, .08, .075); me = .85; ro = .5; ao = 1.; e.r = 0.; }
#endif
#ifdef ALIAS
  float dv = dot(fwidth(N), vec3(1.)); ro = min(1., ro + dv * dv * .12);
#endif
  vec3 c = svit(N, V, alb, ro, me, ao, vS, vSc, stin(vSh), vL, vLd);
  c += alb * e.r * e.r * uEmi * vX.w * mix(1., uEmD, vS.w); if (vZiv > .5) c += vystup(N, V, alb, jas, nat, ao, vS.w);
#ifdef CUT
  c += mix(vec3(14., 6., 2.), mix(vec3(.05, .42, .36), vec3(2., 1.9, 2.8), step(2.5, vX.z)), step(1.5, vX.z)) * hot * hot;
#endif
  { float z = clamp(vX.x, 0., 1.); c = c * (1. + z * 1.7) + vec3(.34, .27, .2) * z; } vec2 fg = fogAt(vW.xz); c *= clamp(fg.g * .42 + fg.r * .7, 0., 1.); c = min(c, vec3(60.)); if (!(c.r + c.g + c.b >= 0.)) c = vec3(0.); o = vec4(c * uGain, 1.);
#endif
}`;
const FS_STIN = /* glsl */ `uniform float uTime; flat in vec4 vX; in vec3 vW; in float vH; out vec4 o; ${CUTF} void main(){ rez(vW, vH, vX); o = vec4(1.); }`;

// siluety technického pohledu: červený kanál moje, zelený nepřítel, modrý spojenec a ostatní
const FS_MASKA = `flat in float vSt; out vec4 o; void main(){ o = vec4(vSt < 1.5, abs(vSt - 3.) < .5, abs(vSt - 2.) < .5 || vSt > 3.5, 1.); }`;

// obrys v barvě hráče: obálka modelu roztažená o bod až dva, vidět je jen mimo siluety (hlídá šablona hloubky)
const FS_OBRYS = `flat in vec4 vO; out vec4 o; void main(){ o = vec4(vO.rgb * vO.a, vO.a); }`;

export class Batch {
  constructor(models, o = {}) {
    this.models = models;
    const h = o.rows || 64;
    this.data = new Float32Array(TW * h * 4);
    this.max = TW * h;
    this.tex = new T.DataTexture(this.data, TW, h, T.RGBAFormat, T.FloatType);
    this.tex.magFilter = this.tex.minFilter = T.NearestFilter;
    this.tex.needsUpdate = true;
    this.first = true;
    this.pose = new Pose(this.data);
    this.scene = new T.Scene();
    this.shadow = new T.Scene();
    this.maska = new T.Scene();
    this.obrysy = new T.Scene();
    this.scene.matrixWorldAutoUpdate =
      this.shadow.matrixWorldAutoUpdate =
      this.maska.matrixWorldAutoUpdate =
      this.obrysy.matrixWorldAutoUpdate =
        false;
    this.lists = new Map();
    this.ent = new Map();
    this.uni = o.uniforms || {};
    this.shadows = o.shadows !== false;
    this.siluety = !!o.siluety;
    this.ghost = o.ghost || null;
    this.used = 0;
    this.stats = { n: 0, tris: 0, calls: 0 };
  }
  /** Sítě jednoho druhu: celé kusy (a), rozestavěné a mizející (c), stín (s), u náhledu stavby průchod hloubky (pre). */
  meshes(type) {
    let e = this.ent.get(type);
    if (e) return e;
    const m = this.models.get(type),
      NB = m.bones <= 12 ? 12 : m.bones <= 40 ? 40 : 90,
      rest = new Float32Array(NB * 3);
    m.rest.forEach((b, i) => rest.set(b.a, i * 3));
    const pre = `#define NB ${NB}\n${m.skin ? '#define SKIN\n' : ''}`,
      uni = {
        uBones: { value: this.tex },
        uGain: { value: 1 },
        uSc: { value: m.sc },
        uRest: { value: rest },
        uT0: { value: m.tex[0] },
        uT1: { value: m.tex[1] },
        uT2: { value: m.tex[2] },
        uEmi: { value: m.def.emi ?? 7 },
        uEmD: { value: m.def.emiDen ?? 0.8 },
        uTk: { value: m.def.skala ? 2.78 : (m.def.tk ?? 1.4) },
        uNat: { value: m.def.nater ?? 1 }, // jak sytě kryje nátěr v barvě hráče
        uObK: { value: m.def.obrys ?? 1 }, // ostny a tenké nohy by plný obrys slil do jedné barevné skvrny
        uTon: {
          value: new T.Vector2(...((m.puvodni ? null : m.def.ton) ?? (BUILDINGS[type] ? [0.06, 0] : [0.17, 0.6]))),
        }, // nádech barvy hráče, odstín studené oceli
        ...this.uni,
      };
    const mk = (def, fs, o) => {
      const M = mat(
          pre + def + VS,
          pre + def + fs,
          {
            ...uni,
            ...(this.ghost ? { uGhost: this.ghost } : {}),
            uBase: { value: 0 },
            uStride: { value: 3 + m.bones * 3 },
          },
          o
        ),
        q = new T.Mesh(new T.InstancedBufferGeometry(), M);
      for (const k in m.geo.attributes) q.geometry.setAttribute(k, m.geo.attributes[k]);
      q.geometry.setIndex(m.geo.index);
      q.frustumCulled = false;
      q.matrixAutoUpdate = false;
      q.visible = false;
      return q;
    };
    if (this.ghost) {
      const G = '#define GHOST\n';
      e = {
        m,
        a: mk(G, FS, { transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth }),
        c: mk(G, FS, {}),
        pre: mk(G, FS, { colorWrite: false }),
      };
      this.scene.add(e.pre, e.a);
    } else {
      const zivy = this.siluety && !!(UNITS[type] || BUILDINGS[type]),
        sablona = zivy ? { stencilWrite: true, stencilRef: 1, stencilZPass: T.ReplaceStencilOp } : {};
      e = { m, a: mk('', FS, sablona), c: mk('#define CUT\n', FS, { side: T.DoubleSide, ...sablona }) };
      this.scene.add(e.a, e.c);
      if (this.shadows) {
        e.s = mk('#define SHADOW\n', FS_STIN, { side: T.DoubleSide });
        this.shadow.add(e.s);
      }
      if (this.siluety) {
        e.t = mk('#define MASKA\n', FS_MASKA, { side: T.DoubleSide, depthTest: false, depthWrite: false });
        this.maska.add(e.t);
      }
      if (zivy) {
        e.o = mk('#define OBRYS\n', FS_OBRYS, {
          side: T.BackSide,
          transparent: true,
          depthWrite: false,
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
          stencilWrite: true,
          stencilWriteMask: 0,
          stencilRef: 1,
          stencilFunc: T.NotEqualStencilFunc,
        });
        this.obrysy.add(e.o);
      }
    }
    this.ent.set(type, e);
    return e;
  }
  /** Uvolní obaly geometrie; vrcholy samotné patří modelu a slouží i dalším partiím. */
  dispose() {
    this.tex.dispose();
    for (const e of this.ent.values())
      for (const q of [e.a, e.c, e.s, e.t, e.o, e.pre]) {
        if (!q) continue;
        q.geometry.attributes = {};
        q.geometry.index = null;
        q.geometry.dispose();
      }
    this.ent.clear();
  }
  begin() {
    for (const l of this.lists.values()) {
      l.n.length = 0;
      l.c.length = 0;
    }
  }
  /** v: { type, x, y, z, yaw, pitch, roll, s, team: [r, g, b], flash (záblesk, záporné = ohoření), wave, cut (0–3), prog, glow, anim, bones } */
  add(v) {
    let l = this.lists.get(v.type);
    if (!l) this.lists.set(v.type, (l = { n: [], c: [] }));
    (v.cut ? l.c : l.n).push(v);
  }
  put(v, e, k) {
    const d = this.data,
      P = this.pose;
    d[k] = v.x;
    d[k + 1] = v.gy ?? v.y;
    d[k + 2] = v.z;
    d[k + 3] = v.strana || 0;
    d[k + 4] = v.team[0];
    d[k + 5] = v.team[1];
    d[k + 6] = v.team[2];
    d[k + 7] = v.flash || 0;
    d[k + 8] = v.wave || 0;
    d[k + 9] = v.prog ?? 1;
    d[k + 10] = v.cut || 0;
    d[k + 11] = v.glow ?? 1;
    P.o = k + 12;
    P.rest = e.m.rest;
    P.root(v.x, v.y, v.z, v.yaw || 0, v.pitch || 0, v.roll || 0, v.s || 1);
    if (v.bones) d.set(v.bones, k + 12);
    else if (e.m.pose) e.m.pose(P, v.anim, v, e.m.bi);
    else for (let i = 0; i < e.m.bones; i++) P.j(i);
    if (v.post) v.post(P, k + 12, e.m);
  }
  end() {
    let o = 0;
    this.stats.n = this.stats.tris = this.stats.calls = 0;
    const run = (q, base, n) => {
      q.visible = n > 0;
      q.material.uniforms.uBase.value = base;
      q.geometry.instanceCount = n;
    };
    for (const [type, l] of this.lists) {
      const N = l.n.length,
        C = l.c.length,
        n = N + C;
      if (!n) {
        const e = this.ent.get(type);
        if (e) for (const q of [e.a, e.c, e.s, e.t, e.o, e.pre]) if (q) q.visible = false;
        continue;
      }
      const e = this.meshes(type),
        st = 3 + e.m.bones * 3;
      if (o + st * n > this.max) {
        e.a.visible = e.c.visible = false;
        if (e.s) e.s.visible = false;
        if (e.t) e.t.visible = false;
        if (e.o) e.o.visible = false;
        continue;
      }
      run(e.a, o, N);
      run(e.c, o + st * N, C);
      if (e.pre) {
        run(e.pre, o, N);
        e.pre.material.uniforms.uGhost = e.a.material.uniforms.uGhost = this.ghost;
      }
      if (e.s) run(e.s, o, n);
      if (e.t) run(e.t, o, n);
      if (e.o) run(e.o, o, N);
      for (const v of l.n) {
        this.put(v, e, o * 4);
        o += st;
      }
      for (const v of l.c) {
        this.put(v, e, o * 4);
        o += st;
      }
      this.stats.n += n;
      this.stats.tris += e.m.tris * n;
      this.stats.calls += (N ? 1 : 0) + (C ? 1 : 0);
    }
    this.used = o;
    const rows = Math.ceil(o / TW);
    this.tex.clearUpdateRanges();
    if (!this.first && rows) for (let r = 0; r < rows; r++) this.tex.addUpdateRange(r * TW * 4, TW * 4);
    this.first = false;
    this.tex.needsUpdate = true;
  }
}

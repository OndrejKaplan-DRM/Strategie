// Technický pohled (levý Alt): síť polí na zemi, siluety stran a dosahy. Zazáří od středu pohledu a zase zmizí.
// Dosahy se nejdřív nakreslí shora do pomocného obrazu: každý bod drží, jak hluboko uvnitř nejbližšího dosahu leží. Největší hodnota
// vyhrává, takže se kružnice stejné strany samy slijí do jednoho obrysu. Druhý obraz sčítá sílu palby a podle ní sytí plochu.
import * as T from 'three';
import { mat, LIGHT, FOGF, Pass } from './glsl.js';
import { weaponRange } from '../sim/cile.js';
import { SMYSLY } from '../data/zver.js';
import { sat, smooth } from '../core/math.js';

const NEJVIC = 420, // tolik jednotek a staveb najednou má kreslený dosah
  ROZ = 512, // hrana pomocného obrazu dosahů
  JEDNOTLIVE = 12, // nejvýš tolik vybraných jednotek má navíc každá svůj kruh
  DOSAH = 16, // o kolik polí za okraj obrazu ještě může někdo zasahovat
  TUK = 0.28, // kratší stisk než tolik vteřin je ťuknutí
  VYDRZ = 3.2; // a po ťuknutí pohled tolik vteřin vydrží

const VS_POLE = /* glsl */ `
in vec2 position; in vec4 aA, aB; uniform vec4 uOb; out vec2 p; flat out vec4 a, b;
void main(){ a = aA; b = aB; p = position * (max(aB.x + aA.z * 1.42 + aA.w, aB.y) + 1.5); vec2 q = (aA.xy + p - uOb.xy) * uOb.zw; gl_Position = vec4(q * 2. - 1., 0., 1.); }`;
// a: x, z, půl hrany stavby, poloměr; b: dostřel, dohled, mrtvý úhel, síla palby (záporná = nepřítel)
const DOSTREL = /* glsl */ `in vec2 p; flat in vec4 a, b; out vec4 o;
float dostrel(){ float d = a.z > 0. ? length(max(abs(p) - a.z, 0.)) : length(p) - a.w; return b.x > 0. ? min(b.x - d, d - b.z + .02) : -50.; }`;
// zdola omezené na -2: na okraji čtverce by jinak skok hodnoty nakreslil falešnou čáru
const FS_POLE = `${DOSTREL} void main(){ vec2 f = max(vec2(dostrel(), b.y - length(p)), -2.); o = b.w >= 0. ? vec4(f, -2., -2.) : vec4(-2., -2., f); }`;
const FS_PALBA = `${DOSTREL} void main(){ float q = smoothstep(-.2, .2, dostrel()) * abs(b.w); o = b.w >= 0. ? vec4(q, 0., 0., 0.) : vec4(0., q, 0., 0.); }`;

const VS_ZEM = /* glsl */ `in vec3 position; uniform mat4 viewMatrix, projectionMatrix; out vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const FS_ZEM = /* glsl */ `
in vec3 vW; out vec4 o; ${LIGHT}${FOGF}
uniform vec4 uOb, uVyb[${JEDNOTLIVE}]; uniform int uNv; uniform sampler2D uPole, uPalba, uPruch; uniform float uK, uVlna, uBlesk; uniform vec2 uStr;
const vec3 MOJE = vec3(.2, 1.25, .42), CIZI = vec3(1.7, .15, .08), SIT = vec3(.34, .72, .82);
float cara(float v, float w, float px){ return 1. - smoothstep(px - .5, px + .6, abs(v) / w); }
void main(){
  vec2 p = vW.xz; if (min(p.x, p.y) < 1. || p.x > uMap.x - 1. || p.y > uMap.y - 1.) discard;
  float fg = fogAt(p).g; if (fg < .05) discard;
  float R = distance(p, uStr), celo = exp(-pow((R - uVlna) * .5, 2.)) * uBlesk, je = smoothstep(uVlna + .5, uVlna - 3., R);
  vec2 w = max(fwidth(p), vec2(1e-4)), g1 = abs(fract(p + .5) - .5) / w, g5 = abs(fract(p * .2 + .5) - .5) * 5. / w;
  float l1 = 1. - min(min(g1.x, g1.y), 1.), l5 = 1. - min(min(g5.x, g5.y) * .8, 1.), zavreno = texelFetch(uPruch, ivec2(p), 0).r;
  float srafy = zavreno * (1. - smoothstep(.0, .09, abs(fract((p.x + p.y) * 1.5) - .5) - .06));
  float sit = l1 * .15 + l5 * .15 + srafy * .07; vec3 c = SIT * sit; float a = sit * .3;
  vec2 u = (p - uOb.xy) * uOb.zw; vec4 f = texture(uPole, u), d = max(fwidth(f), vec4(1e-3)); vec2 q = 1. - exp(-texture(uPalba, u).rg / 55.);
  float pul = mod(floor(p.x * 2.) + floor(p.y * 2.), 2.);
  vec2 plna = vec2(cara(f.r, d.r, 1.25), cara(f.b, d.b, 1.25)), car = vec2(cara(f.g, d.g, .85), cara(f.a, d.a, .85)) * pul;
  vec2 okraj = vec2(f.r > 0. ? exp(-f.r * 1.5) : 0., f.b > 0. ? exp(-f.b * 1.5) : 0.), plocha = (q * .1 + okraj * .11) * mix(.45, 1., sunAt(p));
  c += MOJE * (plna.x * .95 + car.x * .5 + plocha.x) + CIZI * (plna.y * .95 + car.y * .5 + plocha.y);
  a += (plocha.x + plocha.y) * .8 + max(plna.x, plna.y) * .7 + max(car.x, car.y) * .35;
  float mp = max(w.x, w.y), kruh = 0.;
  for (int i = 0; i < uNv; i++) { vec4 v = uVyb[i]; kruh = max(kruh, cara(length(max(abs(p - v.xy) - v.z, 0.)) - abs(v.w), mp, .8)); }
  c += mix(uVyb[0].w < 0. ? CIZI : MOJE, vec3(1.), .4) * kruh * .5; a += kruh * .45;
  c += SIT * celo * (.1 + l1 * .7); a += celo * .1;
  float k = uK * max(je, celo) * smoothstep(.05, .4, fg); o = vec4(c * k, clamp(a, 0., .85) * k);
}`;
// obrys: nejbližší soused z masky mimo siluetu; uvnitř lehká výplň, okolí o kus ztmavne, aby jednotky vystoupily
const FS_SILUETA = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uMaska; uniform vec2 uPx; uniform float uK, uTl;
const vec3 MOJE = vec3(.34, 1.45, .55), CIZI = vec3(1.9, .2, .12), JINE = vec3(1.4, .95, .3);
vec3 barva(vec3 m){ return MOJE * m.r + CIZI * m.g + JINE * m.b; }
void main(){
  vec4 m = texture(uMaska, vUv); vec3 b = vec3(0.), s = vec3(0.); float dira = 1.;
  for (int i = 0; i < 8; i++) { float an = float(i) * .7854; vec2 e = vec2(cos(an), sin(an)) * uPx; vec4 x = texture(uMaska, vUv + e * uTl), y = texture(uMaska, vUv + e * uTl * 2.8); b = max(b, x.rgb); s += y.rgb; dira = min(dira, x.a); }
  float ven = 1. - m.a, linka = max(max(b.r, b.g), b.b) * ven, zare = max(max(s.r, s.g), s.b) * .125 * ven, vnitrni = m.a * (1. - dira);
  vec3 c = barva(b) * ven * .95 + barva(s * .125) * ven * .4 + barva(m.rgb) * (.06 + vnitrni * .35);
  float a = mix(.3, 0., m.a) * (1. - linka) + linka * .75 + m.a * (.1 + vnitrni * .3); o = vec4(c, a) * uK;
}`;
const MIX = {
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
  },
  CIL = { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, generateMipmaps: false };

export class Technika {
  constructor(V) {
    this.V = V;
    this.k = 0; // jak moc je vidět, 0 až 1
    this.dole = false;
    this.od = -99; // kdy začal stisk
    this.do = -99; // do kdy vydržet po ťuknutí
    this.vlna = 0;
    this.n = 0;
    const g = (this.geo = new T.InstancedBufferGeometry());
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    [this.aA, this.aB] = ['aA', 'aB'].map((k) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(NEJVIC * 4), 4);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute(k, a);
      return a;
    });
    const { w, h } = V.W.map;
    this.pruch = new T.DataTexture(new Uint8Array(w * h), w, h, T.RedFormat, T.UnsignedByteType);
    this.pruch.unpackAlignment = 1;
    this.uOb = { value: new T.Vector4(0, 0, 1, 1) };
    this.uK = { value: 0 };
    const sit = (fs, eq) => {
      const s = new T.Scene(),
        m = new T.Mesh(
          g,
          mat(
            VS_POLE,
            fs,
            { uOb: this.uOb },
            {
              transparent: true,
              depthTest: false,
              depthWrite: false,
              side: T.DoubleSide,
              blending: T.CustomBlending,
              blendEquation: eq,
              blendSrc: T.OneFactor,
              blendDst: T.OneFactor,
            }
          )
        );
      m.frustumCulled = false;
      s.add(m);
      return s;
    };
    this.sPole = sit(FS_POLE, T.MaxEquation);
    this.sPalba = sit(FS_PALBA, T.AddEquation);
    this.cam = new T.Camera();
    this.prazdno = new Pass('out vec4 o; uniform float uV; void main(){ o = vec4(uV); }', { uV: { value: 0 } });
    this.silueta = new Pass(
      FS_SILUETA,
      { uMaska: { value: null }, uPx: { value: new T.Vector2() }, uK: this.uK, uTl: { value: 1.6 } },
      MIX
    );
    this.zem = mat(
      VS_ZEM,
      FS_ZEM,
      {
        uOb: this.uOb,
        uK: this.uK,
        uPole: { value: null },
        uPalba: { value: null },
        uPruch: { value: this.pruch },
        uVlna: { value: 0 },
        uBlesk: { value: 0 },
        uStr: { value: new T.Vector2() },
        uVyb: { value: Array.from({ length: JEDNOTLIVE }, () => new T.Vector4()) },
        uNv: { value: 0 },
      },
      { ...MIX, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }
    );
  }
  /** Klávesa nebo tlačítko: krátce = zazáří a sám zhasne, podržet = svítí, dokud se nepustí. Druhé ťuknutí ho zhasne hned. */
  stisk() {
    if (this.dole) return false;
    const t = this.V.time;
    this.dole = true;
    this.zhasni = this.k > 0.5 && t < this.do;
    this.od = t;
    if (this.k < 0.15) {
      this.vlna = 0;
      this.stred = null;
    }
    return !this.zhasni;
  }
  pust() {
    if (!this.dole) return;
    const t = this.V.time;
    this.dole = false;
    this.do = !this.zhasni && t - this.od < TUK ? t + VYDRZ : t;
  }
  zrus() {
    this.dole = false;
    this.do = -99;
    this.k = 0;
  }
  get aktivni() {
    return this.k > 0.004;
  }
  snimek(dt) {
    const V = this.V,
      sviti = this.dole ? !this.zhasni : V.time < this.do;
    this.k = sat(this.k + (sviti ? dt / 0.16 : -dt / 0.4));
    if (!this.aktivni) return;
    this.vlna += dt * (60 + this.vlna * 5);
    this.stred ??= { x: V.cam.x, z: V.cam.z };
    this.sber();
  }
  /** Sesbírá, co je v dohledu nebo na obraz zvenku dosáhne. */
  sber() {
    const V = this.V,
      W = V.W,
      A = this.aA.array,
      B = this.aB.array,
      { uVyb, uNv } = this.zem.uniforms;
    const cich = SMYSLY[W.players[V.me]?.faction]?.drav ?? 6.5,
      vsimne = (e) => cich && cich + 2 * (1 - W.light.at(e.x, e.z));
    let n = 0;
    uNv.value = 0;
    const pridej = (e, x, z, moje) => {
      if (n >= NEJVIC || !V.near(x, z, DOSAH)) return;
      const w = e.def.w,
        b = e.kind === 'b',
        i = n++ * 4,
        sila = w && (!b || e.ready) ? (w.dmg * (w.targets || 1)) / (w.cd || 1) : 0;
      A[i] = x;
      A[i + 1] = z;
      A[i + 2] = b ? e.size / 2 : 0;
      A[i + 3] = b ? 0 : e.r;
      B[i] = sila ? Math.max(weaponRange(W, e), 0.45) : 0;
      // u dravce je dohled vzdálenost, na kterou si všimne právě hráčova národa
      B[i + 1] = e.zv ? vsimne(e) : !b || e.ready ? W.fog.sight(e) : 0;
      B[i + 2] = w?.min || 0;
      B[i + 3] = (moje ? 1 : -1) * Math.max(sila, 0.001);
      if (B[i] && V.sel.size <= JEDNOTLIVE && V.sel.has(e.id))
        uVyb.value[uNv.value++].set(x, z, A[i + 2], (moje ? 1 : -1) * (B[i] + A[i + 3]));
    };
    for (const u of W.units) if (!u.dead && (!u.zv || u.def.w) && V.vidi(u)) pridej(u, u.x, u.z, V.strana(u) < 3);
    for (const b of W.builds) if (!b.dead && (V.vidi(b) || V.ghosts.has(b.id))) pridej(b, b.x, b.z, V.strana(b) < 3);
    this.n = n;
    this.geo.instanceCount = n;
    for (const a of [this.aA, this.aB]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = true;
    }
    if (this.navVer !== W.nav.ver || this.tik !== W.tick >> 4) {
      this.navVer = W.nav.ver;
      this.tik = W.tick >> 4;
      const d = this.pruch.image.data,
        c = W.nav.clear;
      for (let i = 0; i < d.length; i++) d[i] = c[i] ? 0 : 255;
      this.pruch.needsUpdate = true;
    }
  }
  cile(E) {
    if (!this.tPole) {
      const L = { minFilter: T.LinearFilter, magFilter: T.LinearFilter };
      this.tPole = new T.WebGLRenderTarget(ROZ, ROZ, { ...CIL, ...L });
      this.tPalba = new T.WebGLRenderTarget(ROZ / 2, ROZ / 2, { ...CIL, ...L });
    }
    if (!this.tMaska || this.tMaska.width !== E.W || this.tMaska.height !== E.H) {
      this.tMaska?.dispose();
      this.tMaska = new T.WebGLRenderTarget(E.W, E.H, {
        depthBuffer: false,
        generateMipmaps: false,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      });
    }
  }
  /** Volá se nad hotovou scénou, před ukazateli zdraví. */
  kresli(E) {
    const { V } = this,
      r = E.r,
      b = V.box,
      m = 3,
      u = this.zem.uniforms,
      s = this.silueta.m.uniforms;
    this.cile(E);
    this.uK.value = smooth(0, 1, this.k);
    this.uOb.value.set(b.x0 - m, b.z0 - m, 1 / (b.x1 - b.x0 + m * 2), 1 / (b.z1 - b.z0 + m * 2));
    const do_ = (cil, scena, cam, cisti) => {
      if (cisti !== undefined) {
        this.prazdno.m.uniforms.uV.value = cisti;
        this.prazdno.draw(r, cil);
      } else r.setRenderTarget(cil);
      r.render(scena, cam);
    };
    do_(this.tPole, this.sPole, this.cam, -2);
    do_(this.tPalba, this.sPalba, this.cam, 0);
    do_(this.tMaska, V.batch.maska, E.cam, 0);
    u.uPole.value = this.tPole.texture;
    u.uPalba.value = this.tPalba.texture;
    u.uVlna.value = this.vlna;
    u.uBlesk.value = Math.max(0, 1 - this.vlna / 160);
    u.uStr.value.set(this.stred.x, this.stred.z);
    s.uMaska.value = this.tMaska.texture;
    s.uPx.value.set(1 / E.W, 1 / E.H);
    s.uTl.value = Math.max(1, (1.7 * E.H) / E.cssH);
    this.silueta.draw(r, E.main);
    const z = V.terrain.scene;
    z.overrideMaterial = this.zem;
    r.render(z, E.cam);
    z.overrideMaterial = null;
  }
  /** Scény k přeložení shaderů předem, aby se první stisk nezasekl. */
  get scenes() {
    const s = new T.Scene(),
      m = new T.Mesh(this.V.terrain.scene.children.find((q) => q.isMesh)?.geometry, this.zem);
    s.add(m);
    return [this.sPole, this.sPalba, this.prazdno.s, this.silueta.s, this.V.batch.maska, s];
  }
  dispose() {
    for (const t of [this.tPole, this.tPalba, this.tMaska, this.pruch, this.geo]) t?.dispose();
  }
}

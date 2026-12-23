// Vykreslovací jádro: cílový obraz s vysokým rozsahem, mapa světel, záře, tónování a vyhlazení.
import * as T from 'three';
import { mat, U, Pass, AGX } from './glsl.js';
import { ShadowMap } from './shadow.js';
import { loadGround, loadNarody } from './terrain.js';
import { BIOMES } from '../data/biomes.js';

const HDR = { type: T.UnsignedInt101111Type, format: T.RGBFormat };

/** Desítky pohyblivých světel naráz: kreslí se jako skvrny do malé mapy nad krajinou. */
export class LightMap {
  constructor(size = 192, max = 512) {
    this.rt = new T.WebGLRenderTarget(size, size, {
      depthBuffer: false,
      ...HDR,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      generateMipmaps: false,
    });
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(T.DynamicDrawUsage);
    this.c = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('aP', this.a);
    g.setAttribute('aC', this.c);
    this.q = new T.Mesh(
      g,
      mat(
        'in vec2 position; in vec3 aP, aC; uniform vec4 uLmR; out vec2 p; out vec3 c; void main(){ p = position; c = aC; gl_Position = vec4((aP.xy + position * aP.z - uLmR.xy) * uLmR.zw * 2. - 1., 0., 1.); }',
        'in vec2 p; in vec3 c; out vec4 o; void main(){ float d = dot(p, p); if (d > 1.) discard; float k = 1. - d; o = vec4(c * k * k, 1.); }',
        {},
        { depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending, blendSrc: T.OneFactor }
      )
    );
    this.q.material.blending = T.CustomBlending;
    this.q.material.blendSrc = this.q.material.blendDst = T.OneFactor;
    this.q.frustumCulled = false;
    this.s = new T.Scene();
    this.s.add(this.q);
    this.cam = new T.Camera();
    this.n = 0;
    this.max = max;
    U.uLm.value = this.rt.texture;
  }
  begin(cx, cz, span) {
    this.n = 0;
    const s = Math.round(span / 8) * 8,
      t = s / this.rt.width;
    this.x0 = Math.floor((cx - s / 2) / t) * t;
    this.z0 = Math.floor((cz - s / 2) / t) * t;
    this.span = s;
    U.uLmR.value.set(this.x0, this.z0, 1 / s, 1 / s);
  }
  add(x, z, r, cr, cg, cb) {
    if (
      this.n >= this.max ||
      x + r < this.x0 ||
      z + r < this.z0 ||
      x - r > this.x0 + this.span ||
      z - r > this.z0 + this.span
    )
      return;
    const i = this.n++;
    this.a.setXYZ(i, x, z, r);
    this.c.setXYZ(i, cr, cg, cb);
  }
  draw(r) {
    this.a.clearUpdateRanges();
    this.c.clearUpdateRanges();
    if (this.n) {
      this.a.addUpdateRange(0, this.n * 3);
      this.c.addUpdateRange(0, this.n * 3);
      this.a.needsUpdate = this.c.needsUpdate = true;
    }
    this.q.geometry.instanceCount = this.n;
    this.q.visible = this.n > 0;
    const ac = r.autoClear;
    r.autoClear = true;
    r.setRenderTarget(this.rt);
    r.setClearColor(0, 1);
    r.render(this.s, this.cam);
    r.autoClear = ac;
  }
}

const DOWN = /* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform vec2 uPx; uniform float uThr;
void main(){ vec3 c = texture(tA, vUv + uPx * vec2(-.5, -.5)).rgb + texture(tA, vUv + uPx * vec2(.5, -.5)).rgb + texture(tA, vUv + uPx * vec2(-.5, .5)).rgb + texture(tA, vUv + uPx * vec2(.5, .5)).rgb; c *= .25; if (uThr > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uThr, uThr + 1.2, l); c = min(c, vec3(9.)); } o = vec4(c, 1.); }`;
const UP = /* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c = texture(tA, vUv).rgb * 4.; c += (texture(tA, vUv + uPx * vec2(-1., 0.)).rgb + texture(tA, vUv + uPx * vec2(1., 0.)).rgb + texture(tA, vUv + uPx * vec2(0., -1.)).rgb + texture(tA, vUv + uPx * vec2(0., 1.)).rgb) * 2.; c += texture(tA, vUv + uPx).rgb + texture(tA, vUv - uPx).rgb + texture(tA, vUv + uPx * vec2(1., -1.)).rgb + texture(tA, vUv + uPx * vec2(-1., 1.)).rgb; o = vec4(c / 16. * uK, 1.); }`;
const FIN = /* glsl */ `in vec2 vUv; out vec4 o; uniform sampler2D tA, tB; uniform vec2 uPx; uniform float uBloom, uAA, uVig, uTime, uFade, uHurt, uSharp, uExp, uJas; uniform vec4 uBoure;
float hb(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); } float vb(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(hb(i), hb(i + vec2(1., 0.)), f.x), mix(hb(i + vec2(0., 1.)), hb(i + 1.), f.x), f.y); }
vec3 S(vec2 u){ return texture(tA, u).rgb; } float L(vec3 c){ c = c / (1. + max(c.r, max(c.g, c.b))); return dot(c, vec3(.3, .59, .11)); }
${AGX}void main(){
  vec3 c = S(vUv);
  if (uAA > .5) {
    vec3 ca = S(vUv - uPx), cb = S(vUv + vec2(uPx.x, -uPx.y)), cd = S(vUv + vec2(-uPx.x, uPx.y)), ce = S(vUv + uPx); float m = L(c), a = L(ca), b = L(cb), d = L(cd), e = L(ce);
    float lo = min(m, min(min(a, b), min(d, e))), hi = max(m, max(max(a, b), max(d, e)));
    if (hi - lo > max(.018, hi * .15)) {
      vec2 g = vec2(-((a + b) - (d + e)), (a + d) - (b + e)); float r = max((a + b + d + e) * .03125, .0078); g = clamp(g / (min(abs(g.x), abs(g.y)) + r), -8., 8.) * uPx;
      vec3 A = .5 * (S(vUv + g * (1. / 3. - .5)) + S(vUv + g * (2. / 3. - .5))), B = A * .5 + .25 * (S(vUv - g * .5) + S(vUv + g * .5)); float lb = L(B); c = lb < lo || lb > hi ? A : B;
    } else {                                                            // mimo hrany doostřit kresbu povrchu
      vec3 mn = min(c, min(min(ca, cb), min(cd, ce))), mx = max(c, max(max(ca, cb), max(cd, ce))), q = (mx - mn) * .3; c = clamp(c + (c - (ca + cb + cd + ce) * .25) * uSharp, max(mn - q, 0.), mx + q);
    }
  }
  if (uBoure.a > 0.) { float n = vb(vUv * vec2(4., 8.) + vec2(-uTime * 1.5, uTime * .22)) * .55 + vb(vUv * vec2(10., 24.) + vec2(-uTime * 3.2, uTime * .5)) * .3 + vb(vUv * vec2(22., 60.) - vec2(uTime * 6., 0.)) * .15; c = mix(c, uBoure.rgb * (.5 + .75 * n), uBoure.a * (.2 + .52 * n)); }
  c += texture(tB, vUv).rgb * uBloom; vec2 q = vUv - .5; c *= (1. - uVig * dot(q, q) * 1.25) * uExp;
  c = pow(tonuj(c), vec3(uJas)); float l = dot(c, vec3(.3, .59, .11));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - .5) * .014 * (1. - l);
  c = mix(c, vec3(.55, .045, .02), uHurt * smoothstep(.12, .5, dot(q, q))); o = vec4(c * uFade, 1.);
}`;

export class Engine {
  constructor(canvas, o = {}) {
    this.canvas = canvas;
    this.r = new T.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: !!o.keep,
    });
    const r = this.r;
    r.autoClear = false;
    r.info.autoReset = false;
    r.sortObjects = false;
    r.outputColorSpace = T.LinearSRGBColorSpace;
    r.extensions.init();
    r.extensions.get('EXT_color_buffer_float');
    r.extensions.get('OES_texture_float_linear');
    this.cam = new T.PerspectiveCamera(32, 1, 3, 220);
    this.cam.matrixWorldAutoUpdate = true;
    this.lm = new LightMap(o.lm || 192);
    this.exp = 0.78;
    this.jas = 1; // z nastavení: 1 = beze změny, víc = světlejší tmavá místa
    this.oko = 1; // přizpůsobení oka: v noci o kousek víc, aby jednotky zůstaly čitelné
    this.sh = new ShadowMap(r, o.shadow || 2048);
    this.bloom = 0.3;
    this.aa = 1;
    this.fade = 1;
    this.hurt = 0;
    this.scale = o.scale || 1;
    this.pDown = new Pass(DOWN, { tA: { value: null }, uPx: { value: new T.Vector2() }, uThr: { value: 0 } });
    this.pUp = new Pass(
      UP,
      { tA: { value: null }, uPx: { value: new T.Vector2() }, uK: { value: 1 } },
      { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }
    );
    this.pFin = new Pass(FIN, {
      tA: { value: null },
      tB: { value: null },
      uPx: { value: new T.Vector2() },
      uBloom: { value: 0.5 },
      uAA: { value: 1 },
      uVig: { value: 0.55 },
      uFade: { value: 1 },
      uHurt: { value: 0 },
      uSharp: { value: 0.6 },
      uExp: { value: 1 },
      uJas: { value: 1 },
      uBoure: { value: new T.Vector4() },
    });
    this.W = this.H = 0;
    this.gpuT = [];
    const gl = r.getContext(),
      e = gl.getExtension('WEBGL_debug_renderer_info');
    this.gpu = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'neznámá';
  }
  /** Přeloží shadery scén souběžně a počká na ně, aby se nezasekl první snímek ani první stavba. step(podíl) hlásí průběh. */
  async warm(scenes, step = () => 0) {
    const r = this.r,
      old = r.getRenderTarget(),
      wait = (ms) => new Promise((k) => setTimeout(k, ms)),
      t0 = performance.now();
    r.setRenderTarget(this.main);
    for (const s of scenes) r.compile(s, this.cam);
    r.setRenderTarget(old);
    const P = r.info.programs;
    if (r.getContext().getExtension('KHR_parallel_shader_compile'))
      for (;;) {
        const n = P.filter((p) => p.isReady()).length;
        step(n / P.length);
        if (n === P.length || performance.now() - t0 > 40000) break;
        await wait(30);
      }
    else
      for (let i = 0; i < P.length; i++) {
        P[i].getUniforms();
        step((i + 1) / P.length);
        if (i % 3 === 2) await wait(0);
      }
  }
  /** Skutečný čas grafiky: každý osmý snímek změří časovač, pokud ho prohlížeč nabízí. Výsledky v ms jsou v gpuT. */
  tic() {
    const gl = this.r.getContext(),
      X = (this.tq ??= gl.getExtension('EXT_disjoint_timer_query_webgl2') || false);
    if (!X) return;
    const T_ = (this.tm ||= { n: 0, q: null, on: false, t: 0 });
    if (T_.q) {
      if (!gl.getQueryParameter(T_.q, gl.QUERY_RESULT_AVAILABLE)) {
        if (++T_.t > 240) {
          gl.deleteQuery(T_.q);
          T_.q = null;
        }
        return;
      }
      const ms = gl.getQueryParameter(T_.q, gl.QUERY_RESULT) / 1e6,
        bad = gl.getParameter(X.GPU_DISJOINT_EXT);
      gl.deleteQuery(T_.q);
      T_.q = null;
      if (!bad && ms > 0.05 && ms < 400) this.gpuT.push(ms);
    }
    if (T_.n++ % 8 === 0) {
      T_.q = gl.createQuery();
      T_.t = 0;
      T_.on = true;
      gl.beginQuery(X.TIME_ELAPSED_EXT, T_.q);
    }
  }
  toc() {
    if (this.tm?.on) {
      this.tm.on = false;
      this.r.getContext().endQuery(this.tq.TIME_ELAPSED_EXT);
    }
  }
  /** Povrchy krajiny jednoho druhu (drží se nejvýš dvě v paměti). */
  async ground(b) {
    const G = (this.gnd ||= new Map());
    if (!G.has(b)) {
      while (G.size >= (this.maxGround || 2)) {
        const [k, v] = G.entries().next().value;
        v.A.dispose();
        v.D.dispose();
        G.delete(k);
      }
      const [g, n] = await Promise.all([loadGround(BIOMES[b]), (this.narody ||= loadNarody())]);
      this.zemN = n;
      G.set(b, g);
    }
    return G.get(b);
  }
  get passes() {
    return [this.lm.s, this.pDown.s, this.pUp.s, this.pFin.s];
  }
  size(cssW, cssH, dpr = 1) {
    const W = Math.max(2, Math.round(cssW * dpr * this.scale)),
      H = Math.max(2, Math.round(cssH * dpr * this.scale));
    this.cssW = cssW;
    this.cssH = cssH;
    this.sharp = 0.45 + 0.9 * Math.max(0, 1 - W / (cssW * (window.devicePixelRatio || 1)));
    if (W === this.W && H === this.H) return;
    this.W = W;
    this.H = H;
    this.r.setPixelRatio(1);
    this.r.setSize(W, H, false);
    this.main?.dispose();
    (this.mips || []).forEach((m) => m.dispose());
    this.main = new T.WebGLRenderTarget(W, H, {
      ...HDR,
      depthBuffer: true,
      stencilBuffer: true,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      generateMipmaps: false,
    });
    this.mips = [];
    let w = W >> 1,
      h = H >> 1;
    for (let i = 0; i < 5 && w > 8 && h > 8; i++) {
      this.mips.push(
        new T.WebGLRenderTarget(w, h, {
          ...HDR,
          depthBuffer: false,
          minFilter: T.LinearFilter,
          magFilter: T.LinearFilter,
          generateMipmaps: false,
        })
      );
      w >>= 1;
      h >>= 1;
    }
    this.cam.aspect = W / H;
    this.cam.updateProjectionMatrix();
  }
  start(bg = 0x000000) {
    const r = this.r;
    r.info.reset();
    r.setRenderTarget(this.main);
    r.setClearColor(bg, 1);
    r.clear(true, true, true);
  }
  draw(scene, cam = this.cam) {
    this.r.render(scene, cam);
  }
  finish() {
    const r = this.r;
    let src = this.main;
    if (this.bloom > 0) {
      this.mips.forEach((m, i) => {
        const u = this.pDown.m.uniforms;
        u.tA.value = src.texture;
        u.uPx.value.set(1 / src.width, 1 / src.height);
        u.uThr.value = i === 0 ? 1.9 : 0;
        this.pDown.draw(r, m);
        src = m;
      });
      for (let i = this.mips.length - 1; i > 0; i--) {
        const u = this.pUp.m.uniforms,
          s = this.mips[i];
        u.tA.value = s.texture;
        u.uPx.value.set(1 / s.width, 1 / s.height);
        u.uK.value = 0.85;
        this.pUp.draw(r, this.mips[i - 1]);
      }
    }
    const u = this.pFin.m.uniforms;
    u.tA.value = this.main.texture;
    u.tB.value = this.mips[0].texture;
    u.uPx.value.set(1 / this.W, 1 / this.H);
    u.uBloom.value = this.bloom * (this.glow ?? 1);
    u.uAA.value = this.aa;
    u.uSharp.value = this.sharp;
    u.uFade.value = this.fade;
    u.uExp.value = this.exp;
    u.uJas.value = 1 / (this.jas * this.oko);
    u.uHurt.value = this.hurt;
    u.uBoure.value.fromArray(this.boure || [0, 0, 0, 0]);
    this.pFin.draw(r, null);
  }
}
/** Přenese stav světla ze simulace do uniform. */
export function setLight(L) {
  const v = L.t / L.period + L.phase;
  U.uLA.value.set(L.dx, L.dz, 1 / L.wave, L.cx * L.dx + L.cz * L.dz);
  U.uLB.value.set(v - Math.floor(v), L.share, L.soft, L.lock === null ? -1 : L.lock);
  const n = Math.min(4, L.body.length);
  U.uLC.value.set(L.vypadek?.v ?? 0, L.vypadek?.k ?? 0, n, 0);
  for (let i = 0; i < n; i++) U.uLD.value[i].set(L.body[i].x, L.body[i].z, L.body[i].r);
}

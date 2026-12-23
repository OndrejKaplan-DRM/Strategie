// Portréty a ikony: tentýž model, jiná kamera a pevné světlo.
import * as T from 'three';
import { U, Pass, mat, FSQ, AGX } from './glsl.js';
import { Batch } from './batch.js';
import { models } from './view.js';
import { TEAM_RGB } from './barvy.js';
import { pigment } from '../data/zver.js';
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { FIT } from '../data/fit.js';

const BG = {
  hut: [
    [0.2, 0.1, 0.05],
    [0.012, 0.01, 0.01],
  ],
  priliv: [
    [0.03, 0.12, 0.13],
    [0.004, 0.01, 0.014],
  ],
  chor: [
    [0.13, 0.12, 0.2],
    [0.01, 0.01, 0.02],
  ],
};
const still = (T_, seed = 0.35, o = {}) => ({
  w: 0.6,
  v: 0,
  k: -1,
  T: T_,
  s: seed,
  work: 0,
  carry: 0,
  aim: 0.5,
  set: 0.6,
  hp: 1,
  cast: 0,
  chg: 0,
  prod: 1,
  lock: 0,
  alt: 0,
  ...o,
});
export class Portrait {
  constructor(E) {
    this.E = E;
    this.b = new Batch(models(), { rows: 2, shadows: false });
    this.cam = new T.PerspectiveCamera(24, 1, 0.1, 80);
    this.scene = new T.Scene();
    this.bg = new T.Mesh(
      FSQ,
      mat(
        'in vec3 position; out vec2 p; void main(){ p = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }',
        'in vec2 p; uniform vec3 uA, uB; uniform float uTime, uTalk, uLines; out vec4 o; void main(){ float r = length((p - vec2(-.25, .15)) * vec2(1., .9)); vec3 c = mix(uA, uB, smoothstep(.0, 1.35, r)); c *= .9 + .1 * sin(p.y * 90. + uTime * 4.) * (uTalk - uLines); o = vec4(c * (1. + uTalk * .35), 1.); }',
        { uA: { value: new T.Color() }, uB: { value: new T.Color() }, uTalk: { value: 0 }, uLines: { value: 0 } },
        { depthTest: false, depthWrite: false }
      )
    );
    this.bg.frustumCulled = false;
    this.scene.add(this.bg);
    const px = (d, f, t) => {
      const q = new T.DataTexture(d, 1, 1, f, t);
      q.needsUpdate = true;
      return q;
    };
    this.blank = px(new Uint8Array([0, 0, 0, 255]), T.RGBAFormat, T.UnsignedByteType);
    this.talk = 0;
  }
  /** Připraví jednu postavu. mode: 'face' detail, 'icon' celá, 'full' vitrína. */
  setup(type, color, time, mode, asp, o = {}) {
    const d = UNITS[type] || BUILDINGS[type],
      m = models().get(type),
      bld = !!BUILDINGS[type],
      B = this.b;
    B.begin();
    const y = mode === 'icon' ? 0.62 : mode === 'face' ? 0.42 + Math.sin(time * 0.5) * 0.16 : (o.yaw ?? time * 0.35);
    const talk = this.talk;
    B.add({
      type,
      x: 0,
      y: d?.air ? Math.sin(time * 1.2) * 0.05 * (mode === 'icon' ? 0 : 1) : 0,
      z: 0,
      yaw: bld ? (mode === 'full' ? y : 0.0) : y,
      pitch: talk * 0.05 * Math.sin(time * 14),
      team: d?.zver ? pigment(type) : TEAM_RGB[color] || [0.6, 0.6, 0.6],
      wave: time * 3,
      anim: still(time, 0.35, o.anim),
      glow: 1 + talk * 0.8,
    });
    B.end();
    const F = FIT[type] || [0, m.H / 2, m.H * 3, 0, m.H, m.R],
      H = F[4] - F[3],
      R = F[5],
      fv = Math.tan((this.cam.fov * Math.PI) / 360);
    let tx = 0,
      ty,
      dist,
      pit;
    if (mode === 'icon') {
      [tx, ty, dist] = F;
      pit = bld ? 0.62 : 0.5;
    } else if (d?.air && type !== 'vzducholod') {
      ty = (F[3] + F[4]) / 2;
      dist = (R / fv / Math.min(1, asp)) * (mode === 'face' ? 0.72 : 1.0);
      pit = 0.5;
    } else if (bld) {
      ty = F[3] + H * 0.44;
      dist = Math.max(H * 0.64, (R * 0.92) / Math.min(1.25, asp)) / fv;
      pit = 0.62;
    } else {
      const s = mode === 'face' ? 0.66 : 0.96;
      ty = F[3] + H * (mode === 'face' ? 0.6 : 0.48);
      dist = (Math.max(H * 0.56, (R * 0.86) / asp) * s) / fv;
      pit = mode === 'face' ? 0.24 : 0.5;
    }
    if (o.zoom) dist *= o.zoom;
    const c = this.cam;
    c.aspect = asp;
    c.position.set(tx, ty + Math.sin(pit) * dist, Math.cos(pit) * dist);
    c.lookAt(tx, ty, 0);
    c.near = Math.max(0.05, dist - R * 3 - 3);
    c.far = dist + R * 4 + 4;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    const b = BG[d?.f] || [
      [0.3, 0.24, 0.14],
      [0.03, 0.025, 0.02],
    ];
    this.bg.material.uniforms.uA.value.setRGB(...b[0]);
    this.bg.material.uniforms.uB.value.setRGB(...b[1]);
    this.bg.material.uniforms.uTalk.value = talk;
    this.bg.material.uniforms.uLines.value = mode === 'full' ? 0 : -0.3;
  }
  /** Prázdný rám bez výběru. */
  empty(f) {
    this.b.begin();
    this.b.end();
    const b = BG[f],
      u = this.bg.material.uniforms;
    u.uA.value.setRGB(b[0][0] * 0.4, b[0][1] * 0.4, b[0][2] * 0.4);
    u.uB.value.setRGB(...b[1]);
    u.uTalk.value = 0;
  }
  /** Přepne sdílené světlo na pevné studio, zavolá fn a vrátí ho. */
  studio(fn, day = 0.86) {
    const L = U.uLB.value.w,
      A = U.uLA.value.clone(),
      f = U.uFogOn.value,
      lm = U.uLm.value,
      cam = U.uCam.value.clone(),
      sr = U.uShR.value.clone();
    const lc = U.uLC.value.clone();
    U.uShR.value.set(1e6, 1e6, 1, 1);
    U.uLC.value.set(0, 0, 0, 0);
    U.uLB.value.w = day;
    U.uLA.value.set(0.55, -0.2, 1e-6, 0);
    U.uFogOn.value = 0;
    U.uLm.value = this.blank;
    U.uCam.value.copy(this.cam.position);
    fn();
    U.uLB.value.w = L;
    U.uLC.value.copy(lc);
    U.uLA.value.copy(A);
    U.uFogOn.value = f;
    U.uLm.value = lm;
    U.uCam.value.copy(cam);
    U.uShR.value.copy(sr);
  }
  /** Vykreslí do výřezu hlavního obrazu (px okna, y shora). */
  inset(x, y, w, h) {
    const E = this.E,
      r = E.r,
      t = E.main,
      k = E.W / E.cssW,
      X = Math.round(x * k),
      Y = Math.round(E.H - (y + h) * k),
      W = Math.round(w * k),
      H = Math.round(h * k);
    t.viewport.set(X, Y, W, H);
    t.scissor.set(X, Y, W, H);
    t.scissorTest = true;
    r.setRenderTarget(t);
    r.clear(true, true, true);
    this.studio(() => {
      r.render(this.scene, this.cam);
      r.render(this.b.scene, this.cam);
    });
    t.viewport.set(0, 0, E.W, E.H);
    t.scissor.set(0, 0, E.W, E.H);
    t.scissorTest = false;
    r.setRenderTarget(t);
  }
  /** Cíle a závěrečný průchod pro ikony. */
  prep(S = 112) {
    if (!this.rt) {
      this.rt = new T.WebGLRenderTarget(S * 2, S * 2, {
        type: T.HalfFloatType,
        depthBuffer: true,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      });
      this.out = new T.WebGLRenderTarget(S, S, { depthBuffer: false });
      this.fin = new Pass(
        'in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform float uS; ' +
          AGX +
          'vec3 tm(vec3 x){ return tonuj(x * 1.35); } void main(){ vec2 e = vec2(.25 / uS); vec3 c = (tm(texture(tA, vUv + e).rgb) + tm(texture(tA, vUv - e).rgb) + tm(texture(tA, vUv + vec2(e.x, -e.y)).rgb) + tm(texture(tA, vUv + vec2(-e.x, e.y)).rgb)) * .25; vec3 b = vec3(0.); for (int i = 0; i < 12; i++) { float a = float(i) * .5236; b += clamp(texture(tA, vUv + vec2(cos(a), sin(a)) * .035).rgb - 1.6, 0., 4.); } c += b * .016; o = vec4(c, 1.); }',
        { tA: { value: this.rt.texture }, uS: { value: S } }
      );
      this.cv = document.createElement('canvas');
      this.cv.width = this.cv.height = S;
      this.cx = this.cv.getContext('2d');
    }
  }
  get scenes() {
    this.prep();
    this.b.meshes('nytar');
    return [this.scene, this.b.scene, this.fin.s];
  }
  /** Obrázek typu jako data URL (ikony v tlačítkách). */
  snap(type, color, S = 112) {
    const E = this.E,
      r = E.r;
    this.prep(S);
    this.setup(type, color, 1.35, 'icon', 1);
    r.setRenderTarget(this.rt);
    r.setClearColor(0, 1);
    r.clear(true, true, true);
    this.studio(() => {
      r.render(this.scene, this.cam);
      r.render(this.b.scene, this.cam);
    });
    this.fin.draw(r, this.out);
    const px = new Uint8Array(S * S * 4);
    r.readRenderTargetPixels(this.out, 0, 0, S, S, px);
    const im = this.cx.createImageData(S, S);
    for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
    this.cx.putImageData(im, 0, 0);
    r.setRenderTarget(null);
    return this.cv.toDataURL('image/webp', 0.86);
  }
}

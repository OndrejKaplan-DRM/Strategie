// Mlha nad zahalenými místy: několik průsvitných vrstev nad sebou, každá víří jinak rychle. Po otevření se rozpustí od řídkých míst.
import * as T from 'three';
import { mat, LIGHT } from './glsl.js';

const VRSTEV = 6;
const VS = /* glsl */ `in vec2 position; in vec4 iP; in vec4 iK; uniform mat4 viewMatrix, projectionMatrix; ${LIGHT}
out vec2 p; out vec4 k; out vec3 li, ld; out vec2 w2;
void main(){
  p = position * 1.25; k = iK; vec3 w = iP.xyz + vec3(p.x, 0., p.y) * iP.w; w2 = w.xz;
  float su = sunAt(iP.xz); vec3 sd = sunDir(iP.xz); li = mix(uDarkSky * 2.2, uDaySky, su); ld = mix(uMoon * .55, sunCol(sd.y) * .8, su);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;
const FS = /* glsl */ `in vec2 p; in vec4 k; in vec3 li, ld; in vec2 w2; out vec4 o; uniform float uTime; uniform vec3 uA, uB;
float hs(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
float fb(vec2 q){ return vn(q) * .52 + vn(q * 2.1 + 3.7) * .28 + vn(q * 4.3 + 9.1) * .14 + vn(q * 8.9 + 1.3) * .06; }
void main(){
  float l = k.x, r = length(p); if (r > 1.25 || k.w < .01) discard;
  // víření: blíž ke středu se točí rychleji, horní vrstvy pomaleji
  float a = uTime * (.05 + .05 * (1. - l)) * (1.5 - r) + k.y * 6.; vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
  vec2 g = q * 2.3 + vec2(k.y * 17. + l * 1.7, l * 2.3) + vec2(fb(q * 1.6 + uTime * .06), fb(q * 1.6 + 5. - uTime * .05)) * .9;
  float n = fb(g), n2 = fb(g + vec2(.13, -.16));
  float ob = fb(p * 1.15 + k.y * 9. + uTime * .02) - .5, kraj = 1. - smoothstep(.5, 1.12, r + (n - .5) * 1.05 + ob * .7 + l * .26);
  float d = kraj * smoothstep(.24 + l * .24, .66 + l * .16, n + (1. - r) * .26);
  d *= smoothstep(k.z * 1.5 - .5, k.z * 1.5, n * .7 + (1. - k.z) * .3 + r * .12) * (1. - smoothstep(.75, 1., k.z));   // rozpouštění
  float st = clamp(.5 + (n - n2) * 3.4, 0., 1.);
  vec3 c = mix(uA, uB, smoothstep(.3, .75, n)) * (li * (.55 + .45 * l) + ld * st * (.35 + .65 * l));
  // uvnitř občas něco problikne
  float t = uTime * .37 + k.y * 40., b = pow(max(0., sin(t) * sin(t * 2.7 + 1.)), 6.) + .35 * pow(max(0., sin(t * 1.9 + 2.)), 14.);
  c += vec3(.16, .34, .62) * b * (1. - smoothstep(0., .8, length(p - .3 * vec2(sin(t * .7), cos(t * .9))))) * (1. - l) * 1.6;
  float al = d * k.w * mix(.62, .34, l); o = vec4(c * al, al);
}`;
/** Barvy mlhy podle krajiny: [stín, světlo]. */
const BARVY = {
  prach: [
    [0.17, 0.19, 0.23],
    [0.5, 0.53, 0.58],
  ],
  popel: [
    [0.14, 0.13, 0.17],
    [0.42, 0.39, 0.45],
  ],
};

export class Mlhy {
  constructor(W) {
    this.W = W;
    const n = (this.n = W.mista.length * VRSTEV);
    if (!n) return;
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    this.iP = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.iK = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.iK.setUsage(T.DynamicDrawUsage);
    g.setAttribute('iP', this.iP);
    g.setAttribute('iK', this.iK);
    const [a, b] = BARVY[W.map.biome] || BARVY.prach;
    this.mesh = new T.Mesh(
      g,
      mat(
        VS,
        FS,
        { uA: { value: new T.Vector3(...a) }, uB: { value: new T.Vector3(...b) } },
        {
          transparent: true,
          depthWrite: false,
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
          side: T.DoubleSide,
        }
      )
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.m = W.mista.map((m) => ({ m, znam: 0, v: 0, open: m.open ? 1 : 0 }));
    this.m.forEach((q, i) => {
      for (let l = 0; l < VRSTEV; l++) {
        // spodní vrstvy jdou do bufferu první, takže se kreslí odzadu
        const j = i * VRSTEV + l,
          u = l / (VRSTEV - 1),
          { x, z, r, seed } = q.m;
        this.iP.setXYZW(j, x, W.map.heightAt(x, z) + 0.14 + u * 1.7, z, r * (1.3 - u * 0.34));
        this.iK.setXYZW(j, u, (seed + l * 0.137) % 1, 0, 0);
      }
    });
    this.t = 0;
  }
  /** Mlhu je vidět, jakmile tým prozkoumá její okraj. */
  frame(view, dt) {
    if (!this.n) return;
    const { W } = this,
      E = W.fog.exp[view.team];
    this.t -= dt;
    let zmena = false;
    for (let i = 0; i < this.m.length; i++) {
      const q = this.m[i],
        { x, z, r, open } = q.m;
      if (this.t <= 0 && !q.znam) {
        q.znam = view.all ? 1 : 0;
        for (let a = 0; a < 16 && !q.znam; a++) {
          const X = Math.floor(x + Math.sin(a * 0.3927) * (r + 1.2)),
            Z = Math.floor(z + Math.cos(a * 0.3927) * (r + 1.2));
          if (X >= 0 && Z >= 0 && X < W.map.w && Z < W.map.h && E[Z * W.map.w + X]) q.znam = 1;
        }
      }
      const v = Math.min(1, q.v + (q.znam ? dt * 0.8 : 0)),
        o = open ? Math.min(1, q.open + dt / 2.4) : 0;
      if (v === q.v && o === q.open) continue;
      q.v = v;
      q.open = o;
      zmena = true;
      for (let l = 0; l < VRSTEV; l++) {
        this.iK.setZ(i * VRSTEV + l, o);
        this.iK.setW(i * VRSTEV + l, o >= 1 ? 0 : v);
      }
    }
    if (this.t <= 0) this.t = 0.5;
    if (zmena) this.iK.needsUpdate = true;
  }
}

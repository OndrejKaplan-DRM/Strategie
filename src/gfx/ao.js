// Měkké zastínění pod jednotkami a stavbami: usadí je na zem i tam, kde nesvítí slunce.
import * as T from 'three';
import { mat, FOGF, LIGHT, U } from './glsl.js';

export class Contact {
  constructor(max = 700) {
    const n = 4,
      P = [],
      I = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push((i / n) * 2 - 1, (j / n) * 2 - 1);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        I.push(a, a + n + 1, a + n + 2, a, a + n + 2, a + 1);
      }
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 2));
    g.setIndex(I);
    this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    this.b = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    g.setAttribute('aA', this.a);
    g.setAttribute('aB', this.b);
    this.m = new T.Mesh(
      g,
      mat(
        `in vec2 position; in vec4 aA, aB; uniform mat4 viewMatrix, projectionMatrix; uniform sampler2D uHgt; uniform vec4 uHgtR; out vec2 p; out vec3 k; ${LIGHT}${FOGF}
      void main(){ p = position; k = vec3(aB.y, aB.z, fogAt(aA.xy).r); float c = cos(aB.x), s = sin(aB.x); vec2 q = position * aA.zw; vec2 w = aA.xy + vec2(c * q.x + s * q.y, c * q.y - s * q.x); gl_Position = projectionMatrix * viewMatrix * vec4(w.x, texture(uHgt, (w - uHgtR.xy) * uHgtR.zw).r + .045, w.y, 1.); }`,
        `in vec2 p; in vec3 k; out vec4 o; void main(){ vec2 d = abs(p); float r = mix(length(p), max(max(d.x, d.y), (d.x + d.y) * .74), k.y), a = 1. - smoothstep(.12, 1., r); o = vec4(vec3(1. - a * a * k.x * k.z), 1.); }`,
        { uHgtR: U.uHgtR },
        {
          transparent: true,
          depthWrite: false,
          blending: T.CustomBlending,
          blendSrc: T.ZeroFactor,
          blendDst: T.SrcColorFactor,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -4,
        }
      )
    );
    this.m.frustumCulled = false;
    this.scene = new T.Scene();
    this.scene.add(this.m);
    this.n = 0;
    this.max = max;
  }
  begin() {
    this.n = 0;
  }
  /** x, z, poloosy, natočení, síla, 0 kulaté – 1 hranaté */
  add(x, z, rx, rz, yaw, k, sq = 0) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.a.setXYZW(i, x, z, rx, rz);
    this.b.setXYZW(i, yaw, k, sq, 0);
  }
  end() {
    this.m.geometry.instanceCount = this.n;
    this.m.visible = this.n > 0;
    for (const a of [this.a, this.b]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.n * 4);
      a.needsUpdate = true;
    }
  }
}

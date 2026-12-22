// Společné kusy shaderů a sdílené uniformy.
import * as T from 'three';

export const U = {
  uTime: { value: 0 }, uCam: { value: new T.Vector3() },
  uLA: { value: new T.Vector4(1, 0, 0.005, 0) }, uLB: { value: new T.Vector4(0, 0.46, 0.035, -1) },
  uMap: { value: new T.Vector2(96, 96) }, uFog: { value: null }, uFogOn: { value: 1 },
  uLm: { value: null }, uLmR: { value: new T.Vector4(0, 0, 1 / 64, 1 / 64) },
  uHgt: { value: null }, uHor: { value: null }, uHgtR: { value: new T.Vector4(0, 0, 1, 1) },
  uSunA: { value: new T.Color().setRGB(3.5, 1.5, 0.55) }, uSunB: { value: new T.Color().setRGB(3.7, 3.25, 2.65) },
  uDarkSky: { value: new T.Color().setRGB(0.075, 0.1, 0.165) }, uDarkGnd: { value: new T.Color().setRGB(0.045, 0.045, 0.055) },
  uDaySky: { value: new T.Color().setRGB(0.5, 0.56, 0.68) }, uDayGnd: { value: new T.Color().setRGB(0.24, 0.19, 0.14) },
  uMoon: { value: new T.Color().setRGB(0.5, 0.68, 1.02) }, uDet: { value: null },
};
/** Světlo, tma, mlha války. Používá se ve vertexových i fragmentových shaderech. */
export const LIGHT = /* glsl */`
uniform float uTime; uniform vec4 uLA, uLB; uniform vec2 uMap; uniform vec3 uCam;
uniform sampler2D uFog; uniform float uFogOn; uniform sampler2D uLm; uniform vec4 uLmR;
uniform vec3 uSunA, uSunB, uDarkSky, uDarkGnd, uDaySky, uDayGnd, uMoon;
float lphase(vec2 p){ return fract(uLB.x - (dot(p, uLA.xy) - uLA.w) * uLA.z); }
float sunAt(vec2 p){
  if (uLB.w >= 0.) return uLB.w;
  float q = lphase(p), s = uLB.z;
  return q < .5 * (1. + uLB.y) ? smoothstep(-s, s, q) * (1. - smoothstep(uLB.y - s, uLB.y + s, q)) : smoothstep(1. - s, 1. + s, q);
}
vec3 sunDir(vec2 p){
  float q = uLB.w >= 0. ? uLB.y * .3 : lphase(p);
  float u = clamp(q < .5 * (1. + uLB.y) ? q / uLB.y : (q - 1.) / uLB.y, -.1, 1.1);
  float a = (.12 + .76 * u) * 3.14159265;
  vec3 d = vec3(-cos(a) * uLA.x - uLA.y * .5, max(.16, sin(a)), -cos(a) * uLA.y + uLA.x * .5);
  return normalize(d);
}
vec3 sunCol(float y){ return mix(uSunA, uSunB, smoothstep(.18, .78, y)); }
const vec3 MOON = vec3(-.42, .78, .46);
`;
export const FOGF = /* glsl */`
vec2 fogAt(vec2 p){ return uFogOn > .5 ? texture(uFog, p / uMap).rg : vec2(1.); }
vec3 lmAt(vec2 p){ return texture(uLm, (p - uLmR.xy) * uLmR.zw).rgb; }
`;
export const HEAD = 'precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;\n';
/** Materiál s explicitními atributy; sdílené uniformy se přidají podle jména. */
export function mat(vs, fs, uniforms = {}, o = {}) {
  const u = { ...uniforms }; for (const k in U) if (!u[k] && (vs.includes(k) || fs.includes(k))) u[k] = U[k];
  const m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: HEAD + vs, fragmentShader: HEAD + fs, uniforms: u, ...o });
  return m;
}
/** Celoobrazovkový trojúhelník. */
export const FSQ = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; })();
export const FSV = /* glsl */`in vec3 position; out vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
export class Pass {
  constructor(fs, uniforms, o = {}) { this.m = mat(FSV, fs, uniforms, { depthTest: false, depthWrite: false, ...o }); this.s = new T.Scene(); const q = new T.Mesh(FSQ, this.m); q.frustumCulled = false; this.s.add(q); this.c = new T.Camera(); }
  draw(r, target) { r.setRenderTarget(target); r.render(this.s, this.c); }
}

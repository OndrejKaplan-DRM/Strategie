// Společné kusy shaderů a sdílené uniformy.
import * as T from 'three';

export const U = {
  uTime: { value: 0 },
  uCam: { value: new T.Vector3() },
  uLA: { value: new T.Vector4(1, 0, 0.005, 0) },
  uLB: { value: new T.Vector4(0, 0.46, 0.035, -1) },
  uLC: { value: new T.Vector4(0, 0, 0, 0) }, // výpadek zrcadel: na jaké světlo, jak moc; počet míst s vlastním světlem
  uLD: { value: [0, 1, 2, 3].map(() => new T.Vector3()) },
  uMap: { value: new T.Vector2(96, 96) },
  uFog: { value: null },
  uFogOn: { value: 1 },
  uLm: { value: null },
  uLmR: { value: new T.Vector4(0, 0, 1 / 64, 1 / 64) },
  uHgt: { value: null },
  uStop: { value: null }, // obydlená zem: díl Molotu, Benthosu a Plutonu
  uHgtR: { value: new T.Vector4(0, 0, 1, 1) },
  uSunA: { value: new T.Color().setRGB(3.5, 1.5, 0.55) },
  uSunB: { value: new T.Color().setRGB(3.7, 3.25, 2.65) },
  uDarkSky: { value: new T.Color().setRGB(0.075, 0.1, 0.165) },
  uDarkGnd: { value: new T.Color().setRGB(0.045, 0.045, 0.055) },
  uDaySky: { value: new T.Color().setRGB(0.5, 0.56, 0.68) },
  uDayGnd: { value: new T.Color().setRGB(0.24, 0.19, 0.14) },
  uMoon: { value: new T.Color().setRGB(0.5, 0.68, 1.02) },
  uVyr: { value: new T.Vector4(0.02, 0.55, 0.6, 1) }, // výraznost jednotek a staveb: výplň ve dne, v noci, světlá hrana, nádech barvy hráče
  uObr: { value: new T.Vector4(0, 0, 0.8, 0) }, // obrys: šířka v obraze (x, y), síla
};
/** Světlo, tma, mlha války. Používá se ve vertexových i fragmentových shaderech. */
export const LIGHT = /* glsl */ `
uniform float uTime; uniform vec4 uLA, uLB, uLC; uniform vec3 uLD[4]; uniform vec2 uMap; uniform vec3 uCam;
uniform sampler2D uFog; uniform float uFogOn; uniform sampler2D uLm; uniform vec4 uLmR;
uniform vec3 uSunA, uSunB, uDarkSky, uDarkGnd, uDaySky, uDayGnd, uMoon;
float lphase(vec2 p){ return fract(uLB.x - (dot(p, uLA.xy) - uLA.w) * uLA.z); }
float pasAt(vec2 p){
  if (uLB.w >= 0.) return uLB.w;
  float q = lphase(p), s = uLB.z;
  return q < .5 * (1. + uLB.y) ? smoothstep(-s, s, q) * (1. - smoothstep(uLB.y - s, uLB.y + s, q)) : smoothstep(1. - s, 1. + s, q);
}
float sunAt(vec2 p){
  float v = mix(pasAt(p), uLC.x, uLC.y); for (int i = 0; i < 4; i++) if (float(i) < uLC.z) v = max(v, 1. - smoothstep(uLD[i].z * .8, uLD[i].z, distance(p, uLD[i].xy)));
  return v;
}
vec3 sunDir(vec2 p){
  float q = uLB.w >= 0. ? uLB.y * .3 : lphase(p);
  float u = clamp(q < .5 * (1. + uLB.y) ? q / uLB.y : (q - 1.) / uLB.y, -.1, 1.1);
  float a = (.12 + .76 * u) * ${Math.PI};
  vec3 d = vec3(-cos(a) * uLA.x - uLA.y * .5, max(.16, sin(a)), -cos(a) * uLA.y + uLA.x * .5);
  return normalize(d);
}
vec3 sunCol(float y){ return mix(uSunA, uSunB, smoothstep(.18, .78, y)); }
const vec3 MOON = vec3(-.42, .78, .46);
`;
export const FOGF = /* glsl */ `
vec2 fogAt(vec2 p){ return uFogOn > .5 ? texture(uFog, p / uMap).rg : vec2(1.); }
vec3 lmAt(vec2 p){ return texture(uLm, (p - uLmR.xy) * uLmR.zw).rgb; }
`;
/** Převod jasu scény na obrazovku: filmová křivka, chladné stíny, teplá světla, sRGB. */
export const AGX = /* glsl */ `
// AgX (Troy Sobotka; přepis podle three.js, MIT): filmová křivka, která jasné barvy nepřepaluje do křiklava
const mat3 IN = mat3(.856627153, .137318973, .111898213, .095121241, .761241991, .076799419, .048251606, .101439036, .811302368), OUT = mat3(1.127100582, -.141329763, -.141329763, -.110606643, 1.157823702, -.110606643, -.016493939, -.016493939, 1.251936407);
const mat3 TO = mat3(.6274, .0691, .0164, .3293, .9195, .088, .0433, .0113, .8956), FR = mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187);
vec3 agx(vec3 c){ c = IN * (TO * c); c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232; float l = dot(c, vec3(.2126, .7152, .0722)); c = pow(max(c, 0.), vec3(1.32)); l = dot(c, vec3(.2126, .7152, .0722)); c = l + (c - l) * 1.22; c = OUT * c; c = pow(max(c, 0.), vec3(2.2)); return clamp(FR * c, 0., 1.); }
vec3 tonuj(vec3 c){ c = agx(c); float l = dot(c, vec3(.3, .59, .11)); c *= mix(vec3(.93, .985, 1.075), vec3(1.035, 1., .955), smoothstep(.0, .35, l)); return pow(c, vec3(1. / 2.2)); }
`;
export const HEAD =
  'precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;\n';
/** Materiál s explicitními atributy; sdílené uniformy se přidají podle jména. */
export function mat(vs, fs, uniforms = {}, o = {}) {
  const u = { ...uniforms };
  for (const k in U) if (!u[k] && (vs.includes(k) || fs.includes(k))) u[k] = U[k];
  const m = new T.RawShaderMaterial({
    glslVersion: T.GLSL3,
    vertexShader: HEAD + vs,
    fragmentShader: HEAD + fs,
    uniforms: u,
    ...o,
  });
  return m;
}
/** Celoobrazovkový trojúhelník. */
export const FSQ = (() => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
})();
export const FSV = /* glsl */ `in vec3 position; out vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
export class Pass {
  constructor(fs, uniforms, o = {}) {
    this.m = mat(FSV, fs, uniforms, { depthTest: false, depthWrite: false, ...o });
    this.s = new T.Scene();
    const q = new T.Mesh(FSQ, this.m);
    q.frustumCulled = false;
    this.s.add(q);
    this.c = new T.Camera();
  }
  draw(r, target) {
    r.setRenderTarget(target);
    r.render(this.s, this.c);
  }
}

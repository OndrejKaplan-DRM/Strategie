// Opakovatelné povrchy počítané při startu na grafice: země a materiály jednotek.
import * as T from 'three';
import { Pass } from './glsl.js';

const N = /* glsl */`
in vec2 vUv; out vec4 o; uniform int uL; uniform float uSize;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vn(vec2 p, float P){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(mod(i, P)), h1(mod(i + vec2(1, 0), P)), f.x), mix(h1(mod(i + vec2(0, 1), P)), h1(mod(i + vec2(1, 1), P)), f.x), f.y); }
float fbm(vec2 u, float P, int n){ float v = 0., a = .5, s = 0.; for (int i = 0; i < n; i++){ v += a * vn(u * P + float(i) * 7.3 * 0., P); s += a; a *= .52; P *= 2.; } return v / s; }
vec3 wor(vec2 p, float P){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; float id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), c = mod(i + g, P), r = g + h2(c) * .86 + .07 - f; float d = dot(r, r); if (d < a){ b = a; a = d; id = h1(c + 3.7); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
vec4 worv(vec2 p, float P){ vec2 i = floor(p), f = fract(p), v = vec2(0.); float a = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), c = mod(i + g, P), r = g + h2(c) * .86 + .07 - f; float d = dot(r, r); if (d < a){ a = d; id = h1(c + 3.7); v = r; } } return vec4(v, sqrt(a), id); }
`;
const TER = N + /* glsl */`
// výška, světlost
vec2 S(vec2 u){
  u = fract(u); float w = fbm(u + .31, 6., 3), w2 = fbm(u + .77, 6., 3); vec2 q = u + (vec2(w, w2) - .5) * .06;
  if (uL == 0){                                                   // hlína: nános, oblázky, místy praskliny
    float cm = smoothstep(.5, .74, fbm(u + .13, 3., 3)) * .75; vec3 c = wor(q * 7., 7.); float cr = 1. - (1. - smoothstep(.0, .09, c.y - c.x)) * cm;
    float f = fbm(u, 9., 6), g = fbm(u + .4, 34., 3); vec3 p = wor(u * 30., 30.); float pb = p.z > .74 ? smoothstep(.33, .06, p.x) * (.35 + p.z * .65) : 0.;
    vec3 p2 = wor(u * 76., 76.); float gr = p2.z > .55 ? smoothstep(.42, .1, p2.x) : 0.; float ri = 1. - abs(fbm(u + .55, 5., 4) - .5) * 2.; ri = smoothstep(.82, 1., ri);
    return vec2(f * .5 + cr * .16 + pb * .42 + gr * .13 + g * .14, .16 + f * .5 + (g - .5) * .34 + (cr - 1.) * .22 + pb * (p.z - .55) * 1.1 + gr * (p2.z - .7) * .5 - ri * .08);
  }
  if (uL == 1){                                                   // porost: trsy se stébly do různých stran
    float f = fbm(u, 6., 4); vec4 c = worv(u * 21. + (f - .5) * .8, 21.), e = worv(u * 34., 34.); float a = c.w * 6.28 + f * 3., b = e.w * 6.28; vec2 d = vec2(cos(a), sin(a)), g = vec2(cos(b), sin(b));
    float s1 = vn(vec2(dot(c.xy, d) * 1.6 + c.w * 40., dot(c.xy, vec2(-d.y, d.x)) * 11. + 60.), 997.), s2 = vn(vec2(dot(e.xy, g) * 1.4 + e.w * 40., dot(e.xy, vec2(-g.y, g.x)) * 8. + 60.), 997.);
    float k1 = smoothstep(.95, .1, c.z), k2 = smoothstep(.9, .1, e.z); float s = max(s1 * k1, s2 * k2 * .85);
    return vec2(f * .34 + s * .55 + k1 * .12, .1 + s * .62 + (f - .5) * .42 + (c.w - .5) * .16 + k1 * .08);
  }
  if (uL == 2){                                                   // skála: vrstvy a zlomy
    float wv = (fbm(u, 4., 4) - .5); float y = u.y * 9. + wv * 2.6; float st = abs(fract(y) - .5) * 2.; float l = vn(vec2(floor(y) * 3.1, 1.), 64.);
    vec3 c = wor(vec2(q.x * 7., q.y * 5.) , 35.); vec3 cc = wor(q * 6., 6.); float cr = smoothstep(.0, .14, cc.y - cc.x); float f = fbm(u, 14., 5);
    return vec2(smoothstep(.0, .5, st) * .32 + cr * .4 + f * .4 + l * .1, .3 + f * .36 + (l - .5) * .3 + (cr - 1.) * .3 + (cc.z - .5) * .2 - smoothstep(.25, 0., st) * .16);
  }
  vec3 c = wor(q * 5., 5.); float ri = smoothstep(.13, .0, c.y - c.x); vec3 c2 = wor(q * 15., 15.); float r2 = smoothstep(.09, .0, c2.y - c2.x); float f = fbm(u, 16., 5);   // krusta: hřebeny
  float gg = fbm(u + .2, 40., 3); ri *= .35 + .65 * smoothstep(.4, .6, fbm(u + .6, 4., 3)); return vec2(ri * .26 + r2 * .1 + f * .42 + gg * .16, .5 + ri * .1 + r2 * .05 + (f - .5) * .7 + (c.z - .5) * .08 + (gg - .5) * .34);
}
void main(){ vec2 a = S(vUv); float e = 1.5 / uSize; float dx = S(vUv + vec2(e, 0.)).x - a.x, dy = S(vUv + vec2(0., e)).x - a.x; o = vec4(clamp(a.y, 0., 1.), clamp(a.x, 0., 1.), clamp(.5 - dx * 2.6, 0., 1.), clamp(.5 - dy * 2.6, 0., 1.)); }`;
const DET = N + /* glsl */`
vec3 S(vec2 u){
  u = fract(u);
  if (uL == 0){                                                   // kov: pláty, škrábance, nýty
    vec2 g = u * vec2(4., 4.); g.x += step(1., mod(floor(g.y), 2.)) * .5; vec2 c = floor(g), f = fract(g); float e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); float ln = smoothstep(.0, .035, e); vec2 rv = abs(f - .5) - .4; float rr = smoothstep(.045, .02, length(rv));
    float s = 0.; for (int i = 0; i < 3; i++){ float a = float(i) * 1.1; s = max(s, smoothstep(.9, .99, vn(vec2(u.x * 90. + u.y * 12. * float(i), u.y * 8.), 1024.))); } float n = fbm(u, 8., 5), id = h1(mod(c, vec2(4.)) + 9.);
    return vec3(ln * .5 + rr * .4 + n * .1, .34 + n * .34 + (id - .5) * .16 + (ln - 1.) * .3 + s * .22 + rr * .12, .35 + n * .5 + s * .3 + (id - .5) * .25);
  }
  if (uL == 1){                                                   // kůže a korál: puchýřky a skvrny
    vec3 c = wor(u * 18., 18.), d = wor(u * 7., 7.); float b = smoothstep(.62, .1, c.x), n = fbm(u, 5., 4); return vec3(b * .5 + n * .3, .3 + b * .22 + (n - .5) * .5 + (d.z - .5) * .22 + smoothstep(.3, .0, d.x) * .14, .45 + b * .4);
  }
  if (uL == 3){                                                   // kouř a oheň: nadýchané kupy
    vec2 w = u + (vec2(fbm(u + .17, 4., 3), fbm(u + .61, 4., 3)) - .5) * .1; float b = (1. - wor(w * 4., 4.).x) * .5 + (1. - wor(w * 9., 9.).x) * .31 + (1. - wor(w * 20., 20.).x) * .19; return vec3(b * .5, fbm(u, 5., 5), clamp(b * 1.5 - .38, 0., 1.));
  }
  float w = fbm(u, 4., 4), v = 1. - abs(fract(u.x * 3. + w * 2.2) - .5) * 2.; v = smoothstep(.86, 1., v); vec3 c = wor(u * 9., 9.); float bb = smoothstep(.09, .02, c.x) * step(.6, c.z);   // sklo: žilky a bublinky
  return vec3(w * .15, .46 + v * .22 + bb * .3 + (w - .5) * .2, .8 + (w - .5) * .3);
}
void main(){ vec3 a = S(vUv); float e = 1.5 / uSize; float dx = S(vUv + vec2(e, 0.)).x - a.x, dy = S(vUv + vec2(0., e)).x - a.x; o = vec4(clamp(a.y, 0., 1.), clamp(a.z, 0., 1.), clamp(.5 - dx * 2.2, 0., 1.), clamp(.5 - dy * 2.2, 0., 1.)); }`;

function make(renderer, fs, size, layers, aniso) {
  const rt = new T.WebGLArrayRenderTarget(size, size, layers, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, type: T.UnsignedByteType, format: T.RGBAFormat });
  rt.texture.wrapS = rt.texture.wrapT = T.RepeatWrapping; rt.texture.anisotropy = aniso; rt.texture.generateMipmaps = false;
  const p = new Pass(fs, { uL: { value: 0 }, uSize: { value: size } });
  for (let i = 0; i < layers; i++) { p.m.uniforms.uL.value = i; if (i === layers - 1) rt.texture.generateMipmaps = true; renderer.setRenderTarget(rt, i); renderer.render(p.s, p.c); }
  renderer.setRenderTarget(null); p.m.dispose(); return rt.texture;
}
export const terrainTex = (r, size = 512, aniso = 4) => make(r, TER, size, 4, aniso);
export const detailTex = (r, size = 256) => make(r, DET, size, 4, 2);

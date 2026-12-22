// Fyzikální osvětlení: mikrofasetový odraz, odrazy okolí podle drsnosti, stínová mapa, místní světla.
import * as T from 'three';
import { U } from './glsl.js';
import { data } from '../core/data.js';

const SV = () => ({ value: null });
Object.assign(U, {
  uEnvA: SV(),
  uEnvB: SV(),
  uShT: SV(),
  uShR: { value: new T.Vector4(0, 0, 1, 1) },
  uShY: { value: new T.Vector4(0, -4, 1 / 24, 1 / 2048) },
});

/** Směr stínu na zemi (posun na jednotku výšky). Slunce i Měsíc, podle toho, co v místě svítí víc. */
export const SHK = /* glsl */ `
uniform vec4 uShR, uShY;
vec2 shK(vec2 p){ vec3 d = sunAt(p) > .5 ? sunDir(p) : MOON; return d.xz / max(d.y, .3); }
vec3 shPos(vec3 w, vec3 n){ w += n * .045; return vec3((w.xz - shK(w.xz) * (w.y - uShY.x) - uShR.xy) * uShR.zw, 1. - (w.y - uShY.y) * uShY.z - .0022); }
`;
export const STIN = /* glsl */ `
uniform highp sampler2DShadow uShT;
float stin(vec3 q){
  vec2 b = abs(q.xy - .5); if (max(b.x, b.y) > .496) return 1.; float e = uShY.w;
  return (texture(uShT, q + vec3(-.4 * e, -1.1 * e, 0.)) + texture(uShT, q + vec3(1.1 * e, -.4 * e, 0.)) + texture(uShT, q + vec3(.4 * e, 1.1 * e, 0.)) + texture(uShT, q + vec3(-1.1 * e, .4 * e, 0.))) * .25;
}
`;
export const PBR = /* glsl */ `
uniform sampler2D uEnvA, uEnvB;
vec2 okt(vec3 d){ d /= abs(d.x) + abs(d.y) + abs(d.z); vec2 p = d.y >= 0. ? d.xz : (1. - abs(d.zx)) * vec2(d.x >= 0. ? 1. : -1., d.z >= 0. ? 1. : -1.); return p * .5 + .5; }
vec3 okoli(vec3 R, float r, float day){ vec2 u = okt(R); float l = r * 5.; return mix(textureLod(uEnvB, u, l).rgb, textureLod(uEnvA, u, l).rgb, day); }
vec3 ebrdf(vec3 F0, float r, float nv){ vec4 q = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; vec2 k = vec2(-1.04, 1.04) * a + q.zw; return F0 * k.x + k.y; }
float ggx(float nh, float a2){ float d = (nh * a2 - nh) * nh + 1.; return a2 / (d * d); }
float vid(float nl, float nv, float a){ return .5 / (mix(2. * nl * nv, nl + nv, a) + 1e-3); }
/** S = směr slunce + podíl dne, sc = barva slunce, sh = stín, lm a ld = místní světlo a jeho směr. */
vec3 svit(vec3 N, vec3 V, vec3 alb, float ro, float me, float ao, vec4 S, vec3 sc, float sh, vec3 lm, vec3 ld){
  vec3 F0 = mix(vec3(.04), alb, me), df = alb * (1. - me); float nv = max(dot(N, V), .05), a = max(ro * ro, .012), a2 = a * a, day = S.w;
  bool dn = day > .5; vec3 L = dn ? S.xyz : normalize(MOON), Lc = dn ? sc * smoothstep(.5, 1., day) : uMoon * smoothstep(.5, 0., day);
  float nl = max(dot(N, L), 0.); vec3 H = normalize(L + V); float f = pow(1. - max(dot(V, H), 0.), 5.);
  float od = ggx(max(dot(N, H), 0.), a2) * vid(nl, nv, a); od /= 1. + od * .16; // odlesk měkce shora omezený: plochý plech jinak ve slunci svítí jako bílý flek
  vec3 c = (df + (F0 + (1. - F0) * f) * od) * Lc * nl * sh;
  float up = N.y * .5 + .5; c += df * mix(mix(uDarkGnd, uDarkSky, up), mix(uDayGnd, uDaySky, up), day) * ao;
  float so = clamp(pow(nv + ao, exp2(-16. * ro - 1.)) - 1. + ao, 0., 1.); c += okoli(reflect(-V, N), ro, day) * ebrdf(F0, ro, nv) * so;
  float nd = dot(N, ld); vec3 h2 = normalize(ld + V); c += lm * (df * (.32 + .68 * max(nd, 0.)) * mix(.5, 1., ao) + F0 * min(ggx(max(dot(N, h2), 0.), max(a2, .02)) * .25, 6.) * max(nd, 0.) * ao);
  return c;
}
`;
/** Místní světlo a směr k němu podle spádu mapy světel (pro vrcholy). */
export const LDIR = /* glsl */ `
vec3 ldir(vec2 p, out vec3 l){ l = lmAt(p); const float e = .7; float a = dot(lmAt(p + vec2(e, 0.)), vec3(1.)), b = dot(lmAt(p - vec2(e, 0.)), vec3(1.)), c = dot(lmAt(p + vec2(0., e)), vec3(1.)), d = dot(lmAt(p - vec2(0., e)), vec3(1.)); vec2 g = vec2(a - b, c - d) / (dot(l, vec3(1.)) + .02); return normalize(vec3(g.x, .42, g.y)); }
`;
/** Načte předpočítané odrazy okolí (den, noc). */
export async function loadEnv() {
  const one = async (n) => {
    const b = await data(`env/${n}.bin`),
      m = [];
    let o = 0;
    for (let s = 128; s >= 4; s >>= 1) {
      m.push({ data: new Uint32Array(b, o, s * s), width: s, height: s });
      o += s * s * 4;
    }
    const t = new T.DataTexture(m[0].data, 128, 128, T.RGBFormat, T.UnsignedInt5999Type);
    t.mipmaps = m;
    t.internalFormat = 'RGB9_E5';
    t.generateMipmaps = false;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.colorSpace = T.NoColorSpace;
    t.needsUpdate = true;
    return t;
  };
  [U.uEnvA.value, U.uEnvB.value] = await Promise.all([one('den'), one('noc')]);
}

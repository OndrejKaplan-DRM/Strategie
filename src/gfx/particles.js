// Částice počítané na grafice (procesor jen zapíše narození), paprsky a dráhy střel.
import * as T from 'three';
import { mat, LIGHT, FOGF, U } from './glsl.js';

const PREMUL = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor };
const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
/** Druhy: 0 záře, 1 kouř, 2 jiskra, 3 vlna na zemi, 4 střep, 5 kapka, 6 plamen, 7 vlna v prostoru, 8 ohnivá koule, která chladne v kouř */
export class Particles {
  constructor(max = 5000) {
    this.max = max; this.i = 0; this.lo = 1e9; this.hi = -1; this.time = 0; this.k = 1; const g = quad(); this.a = {};
    for (const n of ['aP', 'aV', 'aS', 'aC', 'aK']) { const b = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); this.a[n] = b; } this.a.aP.array.fill(-999); this.a.aV.array.fill(0.001);
    const VS = `in vec2 position; in vec4 aP, aV, aS, aC, aK; uniform mat4 viewMatrix, projectionMatrix; ${LIGHT}${FOGF} out vec2 p, sp; out vec4 c; out vec3 k; out vec3 li;
    void main(){ float t = uTime - aP.w, a = t / aV.w; if (a < 0. || a > 1.) { gl_Position = vec4(9., 9., 9., 1.); return; }
      float dr = aK.y, e = dr > .01 ? (1. - exp(-dr * t)) / dr : t; vec3 w = aP.xyz + aV.xyz * e + vec3(0., -.5 * aK.x * t * t, 0.); float gy = aP.y - 30.; float s = mix(aS.x, aS.y, 1. - pow(1. - a, 2.)); int ty = int(aK.z + .5);
      p = position; sp = position; vec4 v; if (ty == 3) { v = viewMatrix * vec4(w + vec3(position.x, 0., position.y) * s, 1.); }
      else { v = viewMatrix * vec4(w, 1.); vec2 q = position; if (ty == 2 || ty == 5) { vec3 vel = aV.xyz * exp(-dr * t) + vec3(0., -aK.x * t, 0.); vec2 d = (viewMatrix * vec4(vel, 0.)).xy; float l = length(d) + 1e-4; d /= l; q = vec2(d.x * position.y + d.y * position.x * .22, d.y * position.y - d.x * position.x * .22) * (1. + (ty == 2 ? min(l * .16, 3.) : min(l * .05, .8)) * abs(position.y)); } else if (ty == 6) q = position * vec2(.8, 1.35); else { float r = aS.z + aS.w * t, cs = cos(r), sn = sin(r); q = sp = mat2(cs, sn, -sn, cs) * position; } v.xy += q * s; v.z += s * .5; }
      gl_Position = projectionMatrix * v; k = vec3(float(ty), a, aS.z); c = aC; float su = sunAt(w.xz); li = mix(uDarkSky * 1.3 + uMoon * .35, uDaySky + sunCol(sunDir(w.xz).y) * .62, su) + lmAt(w.xz) * .9; vec2 fg = fogAt(w.xz); c *= smoothstep(.15, .6, fg.r); li *= 1.; }`;
    const FS = `in vec2 p, sp; in vec4 c; in vec3 k, li; out vec4 o; uniform sampler2DArray uDet;
    void main(){ float r = length(p), a = k.y; int t = int(k.x + .5); float f = 1. - a, v = 0., al = 0.; vec3 col = c.rgb;
      if (t == 0) { v = pow(max(0., 1. - r), 2.2) * f; o = vec4(col * v * c.a, 0.); return; }
      if (t == 1) { vec4 n = texture(uDet, vec3(p * .2 + vec2(k.z, k.z * 1.73), 3.)); v = smoothstep(.0, .6, 1. - r + (n.g - .5) * .85 - a * .1) * smoothstep(1.02, .8, r); al = v * c.a * min(1., a * 7.) * f; float sh = clamp(.5 + sp.y * .34 + (n.g - .5) * .85, 0., 1.); o = vec4(col * li * (.42 + .95 * sh) * al, al); return; }
      if (t == 8) { vec4 n = texture(uDet, vec3(p * .2 + vec2(k.z, k.z * 1.73 - a * .05), 3.)); v = smoothstep(.0, .5, 1. - r + (n.g - .5) * 1.05 - a * .16) * smoothstep(1.02, .82, r); float he = clamp(1.25 - a * 2.5 + (n.g - .5) * 1.5 + (n.r - .5) * .7 - r * .35, 0., 1.), sh = clamp(.45 + sp.y * .34 + (n.g - .5) * .8, 0., 1.); al = v * c.a * min(1., .35 + a * 4.) * pow(f, 1.25);
        vec3 h = mix(col * vec3(.5, .1, .03), mix(col * vec3(.92, .46, .2), col * vec3(1.05, 1.15, 1.5), smoothstep(.7, 1., he)), smoothstep(.1, .66, he)); o = vec4(vec3(.05, .045, .044) * (li + .16) * (.4 + 1.1 * sh) * al + h * he * he * v * min(1., f * 4.) * 1.12, al * (1. - he * .35)); return; }
      if (t == 2) { v = smoothstep(1., .0, abs(p.x)) * smoothstep(1., .2, abs(p.y)); o = vec4(col * v * v * c.a * min(1., f * 2.5), 0.); return; }
      if (t == 3 || t == 7) { float w = .1 + .22 * f; v = smoothstep(w, 0., abs(r - (1. - w))) * f; v += (1. - smoothstep(0., 1., r)) * .16 * f * step(r, 1.); o = vec4(col * v * c.a, v * .0); return; }
      if (t == 4) { v = step(abs(p.x) * 1.6 + abs(p.y), .95); if (v < .5) discard; float g = .5 + .5 * sin(k.z * 9. + a * 22.); al = min(1., f * 3.); o = vec4(col * (li * .8 + g * g * 1.7) * c.a * al, al * .8); return; }
      if (t == 5) { v = smoothstep(1., .3, length(p * vec2(1., .8))); al = v * c.a * min(1., f * 3.); o = vec4(col * (li + .35) * al, al * .7); return; }
      float y = p.y * .5 + .5; vec4 n = texture(uDet, vec3(vec2(p.x * .2, p.y * .17 - a * .55) + vec2(k.z, k.z * 1.73), 3.)); float x = p.x + (n.r - .5) * 1.7 * y, w = mix(.78, .16, y * y) * (.75 + .5 * n.g); v = smoothstep(w, w * .12, abs(x)) * smoothstep(.0, .2, y) * smoothstep(1., .5, y + (.5 - n.g) * .8 + a * .3) * min(1., a * 8.) * min(1., f * 2.2); vec3 h = mix(col * vec3(.85, .22, .06), col * vec3(1.35, 1.2, .95), smoothstep(.25, .95, v)); o = vec4(h * v * c.a * 1.5, v * .3 * c.a); }`;
    this.m = mat(VS, FS, {}, PREMUL); this.mesh = new T.Mesh(g, this.m); this.mesh.frustumCulled = false; this.live = 0;
  }
  /** x,y,z, rychlost, život, velikost od–do, barva, síla, druh, {g gravitace, d odpor, rot, spin, wait} */
  add(x, y, z, vx, vy, vz, life, s0, s1, col, a, type, o = {}) {
    if (this.k < 1 && Math.random() > this.k) return; const i = this.i; this.i = (i + 1) % this.max; const A = this.a, t = this.time + (o.wait || 0);
    A.aP.setXYZW(i, x, y, z, t); A.aV.setXYZW(i, vx, vy, vz, life); A.aS.setXYZW(i, s0, s1, o.rot ?? Math.random() * 6.28, o.spin || 0); A.aC.setXYZW(i, col[0], col[1], col[2], a); A.aK.setXYZW(i, o.g || 0, o.d || 0, type, 0);
    if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i; this.until = Math.max(this.until || 0, t + life);
  }
  flush() { if (this.hi < 0) return; for (const n in this.a) { const b = this.a[n]; b.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); b.needsUpdate = true; } this.lo = 1e9; this.hi = -1; }
}

/** Paprsky: stuhy natočené ke kameře. Druhy: 0 paprsek, 1 blesk, 2 zvuková vlna, 3 chapadlo, 4 čára střely */
export class Beams {
  constructor(max = 260, seg = 10) {
    this.max = max; this.list = []; const g = new T.InstancedBufferGeometry(), p = [], ix = []; for (let i = 0; i <= seg; i++) p.push(i / seg, -1, i / seg, 1); for (let i = 0; i < seg; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 2)); g.setIndex(ix); this.a = {};
    for (const n of ['aA', 'aB', 'aC']) { const b = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); this.a[n] = b; }
    this.m = mat(`in vec2 position; in vec4 aA, aB, aC; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform float uTime; out vec2 p; out vec4 c; out float ty; float h(float x){ return fract(sin(x * 91.7) * 4371.3); }
      void main(){ float u = position.x; ty = floor(aB.w); float ph = fract(aB.w) * 100.; vec3 d = aB.xyz - aA.xyz; float L = length(d); vec3 q = aA.xyz + d * u, V = normalize(uCam - q), s = normalize(cross(d, V)); float w = aA.w;
        if (ty == 1.) { float n = h(floor(u * 10. + .5) + floor(uTime * 26.) * 3.1 + ph) - .5; float e = sin(u * 3.1416); q += s * n * e * min(L * .22, .7) + V * (h(floor(u * 10. + .5) * 7. + ph) - .5) * e * .2; }
        if (ty == 3.) { q.y += sin(u * 3.1416) * L * .28; q += s * sin(u * 7. - uTime * 16. + ph) * .14 * sin(u * 3.1416); w *= 1.3 - u; }
        if (ty == 2.) w *= .45 + .75 * u;
        q += s * position.y * w; p = vec2(u, position.y); c = aC; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); if (ty == 2.) p.x = u * L * .9; }`,
      `in vec2 p; in vec4 c; in float ty; uniform float uTime; out vec4 o; void main(){ float a = abs(p.y), k; if (ty == 2.) { float s = fract(p.x - uTime * 5.); k = smoothstep(.0, .5, s) * smoothstep(1., .55, s) * (1. - a * a); o = vec4(c.rgb * k * c.a, 0.); return; } if (ty == 3.) { k = smoothstep(1., .55, a); o = vec4(c.rgb * k * c.a * (.5 + .5 * (1. - a)), k * c.a * .8); return; } if (ty == 4.) { k = (1. - a) * smoothstep(.0, .7, p.x); o = vec4(c.rgb * k * k * c.a, 0.); return; } k = pow(1. - a, 2.2); float core = smoothstep(.34, .05, a); o = vec4((c.rgb * k + vec3(1.) * core * .9 * max(c.r, max(c.g, c.b))) * c.a, 0.); }`, {}, PREMUL);
    this.m.side = T.DoubleSide; this.mesh = new T.Mesh(g, this.m); this.mesh.frustumCulled = false; this.now = [];
  }
  /** Paprsek s dobou života; ax.. můžou být funkce vracející bod. */
  add(a, b, w, col, life, type = 0, al = 1) { if (this.list.length < this.max) this.list.push({ a, b, w, col, life, t: 0, type, al, ph: Math.random() * 0.98 }); }
  /** Jednorázová čára jen pro tento snímek. */
  line(ax, ay, az, bx, by, bz, w, col, al = 1, type = 4) { if (this.now.length < this.max) this.now.push([ax, ay, az, w, bx, by, bz, type, col[0], col[1], col[2], al]); }
  update(dt) {
    let n = 0; const { aA, aB, aC } = this.a; const put = (ax, ay, az, w, bx, by, bz, ty, r, g, b, al) => { if (n >= this.max) return; aA.setXYZW(n, ax, ay, az, w); aB.setXYZW(n, bx, by, bz, ty); aC.setXYZW(n, r, g, b, al); n++; };
    let j = 0; for (const e of this.list) { e.t += dt; if (e.t >= e.life) continue; const f = 1 - e.t / e.life, A = typeof e.a === 'function' ? e.a() : e.a, B = typeof e.b === 'function' ? e.b() : e.b; if (A && B) { e.A = A; e.B = B; } if (e.A) put(e.A.x, e.A.y, e.A.z, e.w * (0.45 + 0.55 * f), e.B.x, e.B.y, e.B.z, e.type + e.ph * 0.01, e.col[0], e.col[1], e.col[2], e.al * f); this.list[j++] = e; } this.list.length = j;
    for (const q of this.now) put(...q); this.now.length = 0; this.mesh.geometry.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const k in this.a) { const b = this.a[k]; b.clearUpdateRanges(); b.addUpdateRange(0, n * 4); b.needsUpdate = true; }
  }
}

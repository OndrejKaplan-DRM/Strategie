// Značky nad scénou: kruhy výběru, ukazatele zdraví, dosahy, značky rozkazů, mřížka pro stavění.
import * as T from 'three';
import { mat, U } from './glsl.js';
import { TAU } from '../core/math.js';

export class Overlay {
  constructor() {
    this.scene = new T.Scene();
    this.top = new T.Scene();
    this.r = [];
    this.b = [];
    this.c = [];
    // kruhy přichycené k terénu
    const g = new T.InstancedBufferGeometry(),
      p = [],
      ix = [],
      N = 32;
    for (let i = 0; i <= N; i++) p.push(i / N, 0, i / N, 1);
    for (let i = 0; i < N; i++) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 2));
    g.setIndex(ix);
    this.ra = this.attr(g, 'aA', 300);
    this.rb = this.attr(g, 'aB', 300);
    this.rings = new T.Mesh(
      g,
      mat(
        `in vec2 position; in vec4 aA, aB; uniform mat4 viewMatrix, projectionMatrix; uniform sampler2D uHgt; uniform vec4 uHgtR; out vec2 p; out vec4 c; out float k; void main(){ float a = position.x * ${TAU}, w = mod(aA.w, 10.), r = aA.z + (position.y - .5) * w; vec2 q = aA.xy + vec2(sin(a), cos(a)) * r; float y = texture(uHgt, (q - uHgtR.xy) * uHgtR.zw).r; p = position; c = aB; k = floor(aA.w / 10.); gl_Position = projectionMatrix * viewMatrix * vec4(q.x, y + .07, q.y, 1.); }`,
        `in vec2 p; in vec4 c; in float k; uniform float uTime; out vec4 o; void main(){ float a = 1. - abs(p.y - .5) * 2.; a = smoothstep(0., .55, a); if (k > 2.5) { float f = fract(uTime * .3 - p.x); a = pow(1. - f, 5.) * .5 + smoothstep(.02, .0, f) * .5; } else if (k > .5) a *= step(.42, fract(p.x * (k > 1.5 ? 60. : 14.) + uTime * (k > 1.5 ? .4 : .25))); o = vec4(c.rgb * c.a * a, c.a * a * .55); }`,
        {},
        {
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
        }
      )
    );
    this.rings.frustumCulled = false;
    this.scene.add(this.rings);
    // ukazatele
    const h = new T.InstancedBufferGeometry();
    h.setAttribute('position', new T.BufferAttribute(new Float32Array([-0.5, 0, 0.5, 0, 0.5, 1, -0.5, 1]), 2));
    h.setIndex([0, 1, 2, 0, 2, 3]);
    this.ba = this.attr(h, 'aA', 320);
    this.bb = this.attr(h, 'aB', 320);
    this.uPx = { value: new T.Vector4(1, 1, 1, 1) };
    this.bars = new T.Mesh(
      h,
      mat(
        `in vec2 position; in vec4 aA, aB; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uPx; out vec2 p; flat out vec4 b; flat out vec2 sz; void main(){ vec4 q = projectionMatrix * viewMatrix * vec4(aA.xyz, 1.); q /= q.w; sz = vec2(aA.w, (aB.y >= 0. ? 9. : 6.) + (aB.z >= 0. ? 3. : 0.)) * uPx.z; q.xy = (floor(q.xy * uPx.xy * .5) + .5) / (uPx.xy * .5); q.xy += position * sz * 2. / uPx.xy; p = vec2(position.x + .5, position.y) * sz; b = aB; gl_Position = vec4(q.xy, 0., 1.); }`,
        `in vec2 p; flat in vec4 b; flat in vec2 sz; uniform vec4 uPx; out vec4 o; void main(){ float u = uPx.z; vec2 q = p / u, s = sz / u; float e = min(min(q.x, s.x - q.x), min(q.y, s.y - q.y)); if (e < 1.) { o = vec4(.015, .015, .025, .82); return; } float x = (q.x - 1.) / (s.x - 2.), y = q.y - 1.; vec3 bg = vec3(.05, .05, .07), c = bg; float en = b.z >= 0. ? 3. : 0.; if (en > 0. && y < 2.) { c = x < b.z ? vec3(.72, .42, 1.) : bg; } else if (en > 0. && y < 3.) c = vec3(.015); else { y -= en; if (y < 4.) { vec3 h = mix(vec3(.95, .2, .1), vec3(.96, .74, .15), smoothstep(.15, .5, b.x)); h = mix(h, vec3(.32, .86, .32), smoothstep(.5, .75, b.x)); c = x < b.x ? h * (y > 2. ? 1.15 : .85) : bg; if (b.w > 0. && fract(x * b.w) > 1. - 1.6 * b.w / (s.x - 2.) && x < .97) c *= .35; } else if (y < 5.) c = vec3(.015); else c = x < b.y ? vec3(.78, .93, 1.) : bg; } o = vec4(c * c * 1.6, 1.); }`,
        { uPx: this.uPx },
        { transparent: true, depthTest: false, depthWrite: false }
      )
    );
    this.bars.frustumCulled = false;
    this.top.add(this.bars);
    // políčka pro stavění
    const q = new T.InstancedBufferGeometry();
    q.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    q.setIndex([0, 2, 1, 0, 3, 2]);
    this.ca = this.attr(q, 'aA', 900);
    this.cells = new T.Mesh(
      q,
      mat(
        `in vec2 position; in vec4 aA; uniform mat4 viewMatrix, projectionMatrix; uniform sampler2D uHgt; uniform vec4 uHgtR; out vec2 p; flat out vec2 k; void main(){ vec2 w = aA.xy + position; p = position; k = aA.zw; float y = texture(uHgt, (w - uHgtR.xy) * uHgtR.zw).r; gl_Position = projectionMatrix * viewMatrix * vec4(w.x, y + .06, w.y, 1.); }`,
        // pole pro stavění: 0 nejde (křížek), 1 jde, 3 jde, ale škodí (šrafy), 4 vlastní stavba
        `in vec2 p; flat in vec2 k; uniform float uTime; out vec4 o; void main(){ vec2 e = min(p, 1. - p); float b = smoothstep(.085, .03, min(e.x, e.y)), a = .3 + b * .5; vec3 c = vec3(.18, 1.35, .42);
          if (k.x < .5) { c = vec3(1.9, .16, .07); a += smoothstep(.09, .03, min(abs(p.x - p.y), abs(p.x + p.y - 1.)) * .75) * .3 * step(.16, min(e.x, e.y)); }
          else if (k.x > 3.5) { c = vec3(.5, .85, 1.3); a = .12 + b * .3; }
          else if (k.x > 2.5) { c = vec3(1.8, .95, .08); a = .2 + b * .5 + .22 * step(.5, fract((p.x + p.y) * 2.)); }
          a *= k.y * (k.y > .9 ? .85 + .15 * sin(uTime * 5.) : 1.); o = vec4(c * a, a * .55); }`,
        {},
        {
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
        }
      )
    );
    this.cells.frustumCulled = false;
    this.scene.add(this.cells);
  }
  attr(g, n, m) {
    const a = new T.InstancedBufferAttribute(new Float32Array(m * 4), 4);
    a.setUsage(T.DynamicDrawUsage);
    g.setAttribute(n, a);
    a.max = m;
    return a;
  }
  begin() {
    this.nr = this.nb = this.nc = 0;
  }
  /** style: 0 plný, 1 čárkovaný, 2 jemně tečkovaný, 3 výseč radaru, která obíhá dokola */
  dispose() {
    for (const m of [this.rings, this.bars, this.cells]) m.geometry.dispose();
  }
  ring(x, z, r, w, col, a, style = 0) {
    if (this.nr >= this.ra.max) return;
    const i = this.nr++;
    this.ra.setXYZW(i, x, z, r, w + style * 10);
    this.rb.setXYZW(i, col[0], col[1], col[2], a);
  }
  bar(x, y, z, w, hp, lesk = -1, en = -1, seg = 0) {
    if (this.nb >= this.ba.max) return;
    const i = this.nb++;
    this.ba.setXYZW(i, x, y, z, w);
    this.bb.setXYZW(i, hp, lesk, en, seg);
  }
  cell(x, z, k, a = 1) {
    if (this.nc >= this.ca.max) return;
    this.ca.setXYZW(this.nc++, x, z, k, a);
  }
  end(W, H, px) {
    this.uPx.value.set(W, H, px, 0);
    for (const [m, n, ...as] of [
      [this.rings, this.nr, this.ra, this.rb],
      [this.bars, this.nb, this.ba, this.bb],
      [this.cells, this.nc, this.ca],
    ]) {
      m.visible = n > 0;
      m.geometry.instanceCount = n;
      if (n)
        for (const a of as) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, n * 4);
          a.needsUpdate = true;
        }
    }
  }
}
void U;

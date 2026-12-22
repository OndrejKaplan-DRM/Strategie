import { surfaces } from '../../src/gfx/textures.js';
import * as T from 'three';
import { Engine, setLight } from '../../src/gfx/engine.js';
import { Models, Batch } from '../../src/gfx/batch.js';
import { MODELS } from '../../src/gfx/models/index.js';
import { U, mat } from '../../src/gfx/glsl.js';
const cv = document.createElement('canvas');
document.body.append(cv);
document.body.style.margin = 0;
const E = new Engine(cv, { keep: true, tex: await surfaces() });
const M = new Models(MODELS),
  B = new Batch(M);
const tx = (d, f, t) => {
  const q = new T.DataTexture(d, 1, 1, f, t);
  q.needsUpdate = true;
  return q;
};
U.uFog.value = tx(new Uint8Array([255, 255]), T.RGFormat, T.UnsignedByteType);
U.uHor.value = tx(new Uint8Array([0, 0]), T.RGFormat, T.UnsignedByteType);
U.uHgt.value = tx(new Float32Array([0]), T.RedFormat, T.FloatType);
U.uHgtR.value.set(0, 0, 1, 1);
U.uMap.value.set(9999, 9999);
const gs = new T.Scene(),
  g = new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2);
gs.add(
  new T.Mesh(
    g,
    mat(
      'in vec3 position; uniform mat4 viewMatrix, projectionMatrix; out vec3 w; void main(){ w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      'in vec3 w; out vec4 o; uniform sampler2DArray uTer; uniform float uK; void main(){ vec4 t = texture(uTer, vec3(w.xz * .125, 0.)); o = vec4(mix(vec3(.028, .04, .075), vec3(.36, .27, .19), uK) * (.5 + t.r), 1.); }',
      { uTer: { value: E.ter }, uK: { value: 1 } }
    )
  )
);
const col = { r: [0.8, 0.075, 0.035], b: [0.035, 0.27, 1], y: [0.91, 0.48, 0.02], g: [0.16, 0.64, 0.05] };
window.ANIM = (o = {}) => ({
  w: 0,
  v: 0,
  k: -1,
  T: 1.3,
  s: 0.3,
  work: 0,
  carry: 0,
  aim: 0,
  set: 0,
  hp: 1,
  cast: 0,
  chg: 0,
  up: 1,
  prod: 1,
  ...o,
});
// list: [{t: typ, a: anim, y, yaw, c: barva}], cols, rozestup
window.grid = (list, cols, gap, o = {}) => {
  const w = o.w || 1200,
    h = o.h || 700;
  E.size(w, h);
  setLight({
    t: 0,
    period: 1,
    phase: 0,
    dx: 1,
    dz: 0.0,
    wave: 200,
    cx: 0,
    cz: 0,
    share: 0.46,
    soft: 0.03,
    lock: o.L ?? 1,
  });
  const rows = Math.ceil(list.length / cols);
  B.begin();
  list.forEach((q, i) => {
    const x = ((i % cols) - (cols - 1) / 2) * gap,
      z = (Math.floor(i / cols) - (rows - 1) / 2) * gap * (o.gz || 1.15);
    B.add({
      type: q.t,
      x,
      y: q.y || 0,
      gy: 0,
      z,
      yaw: q.yaw ?? 0.5,
      team: col[q.c || 'r'],
      wave: q.wave ?? 1,
      anim: ANIM(q.a),
      cut: q.cut || 0,
      prog: q.prog ?? 1,
      glow: 1,
    });
  });
  B.end();
  const d = o.d || 16,
    p = o.p ?? 0.8,
    ty = o.ty ?? 0.5;
  E.cam.position.set(0, ty + Math.sin(p) * d, Math.cos(p) * d);
  E.cam.lookAt(0, ty, 0);
  E.cam.updateMatrixWorld();
  U.uCam.value.copy(E.cam.position);
  gs.children[0].material.uniforms.uK.value = o.L ?? 1;
  E.lm.begin(0, 0, 64);
  E.lm.draw(E.r);
  E.start(0x05060a);
  E.draw(B.scene);
  E.draw(gs);
  E.draw(B.shadow);
  E.finish();
  return cv.toDataURL('image/png');
};
window.info = () =>
  Object.keys(MODELS)
    .map((k) => {
      const m = M.get(k);
      return k + ':' + m.tris + '/' + m.bones;
    })
    .join(' ');
window.READY = true;

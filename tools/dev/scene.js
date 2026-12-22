import { surfaces } from '../../src/gfx/textures.js';
// Ladicí scéna: skutečná partie soupeř proti soupeři, kamera na vojsku.
import { Engine } from '../../src/gfx/engine.js';
import { View } from '../../src/gfx/view.js';
import { buildMap } from '../../src/sim/mapgen.js';
import { MAPS } from '../../src/data/maps.js';
import { World, DT } from '../../src/sim/world.js';
import { AI } from '../../src/sim/ai.js';
const cv = document.createElement('canvas');
document.body.append(cv);
document.body.style.margin = 0;
const E = new Engine(cv, { keep: true, tex: await surfaces() });
window.E = E;
window.start = (o = {}) => {
  const m = buildMap(structuredClone(MAPS[o.map || 'hraz']));
  const W = new World(
    m,
    (o.fs || ['hut', 'priliv']).map((f, i) => ({ faction: f, start: i, color: i })),
    { seed: o.seed || 1, reveal: o.reveal ?? true, light: o.light }
  );
  W.ai = W.players.map((p) => new AI(W, p, o.diff ?? 2));
  window.W = W;
  E.size(o.w || 1280, o.h || 720);
  window.V = new View(E, W, { team: 0, me: 0 });
  return m.w;
};
window.run = (sec, draw = 0) => {
  const n = Math.round(sec / DT);
  for (let i = 0; i < n; i++) {
    W.step();
    if (draw && i >= n - draw) {
      V.frame(DT, 1);
      if (i === n - 1) V.render();
    } else W.events.length = 0;
    if (draw && i >= n - draw) W.events.length = 0;
  }
  return W.t;
};
window.look = (x, z, d) => {
  Object.assign(V.cam, { x, z, d, td: d, gy: undefined });
};
window.png = () => cv.toDataURL('image/png');
window.shot = () => {
  V.frame(DT, 1);
  V.render();
  return png();
};
window.hot = () => {
  let b = null,
    n = -1;
  for (const u of W.units) {
    if (W.t - u.atkT > 1.5) continue;
    let c = 0;
    for (const q of W.units)
      if (Math.hypot(q.x - u.x, q.z - u.z) < 9 && W.t - q.atkT < 1.5) c += 1 + (q.owner !== u.owner ? 1 : 0);
    if (c > n) {
      n = c;
      b = u;
    }
  }
  return b ? [b.x, b.z, n] : null;
};
window.READY = true;

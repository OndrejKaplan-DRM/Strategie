import { surfaces } from '../../src/gfx/textures.js';
import * as T from 'three';
import { Engine, setLight } from '../../src/gfx/engine.js';
import { Terrain } from '../../src/gfx/terrain.js';
import { buildMap } from '../../src/sim/mapgen.js';
import { MAPS } from '../../src/data/maps.js';
import { Light } from '../../src/sim/light.js';
import { U } from '../../src/gfx/glsl.js';
const cv = document.createElement('canvas');
document.body.append(cv);
document.body.style.margin = 0;
const E = new Engine(cv, { keep: true, tex: await surfaces() });
window.E = E;
window.shot = (id, x, z, dist, t, w = 1000, h = 620, pitch = 0.95) => {
  if (!window.maps) window.maps = {};
  if (!maps[id]) {
    const m = buildMap(structuredClone(MAPS[id]));
    maps[id] = { m, t: new Terrain(E.r, m, E.ter), l: new Light(m) };
    maps[id].t.revealAll();
  }
  const q = maps[id];
  U.uFog.value = q.t.fog;
  U.uHor.value = q.t.hor;
  U.uHgt.value = q.t.hgt;
  U.uMap.value.set(q.m.w, q.m.h);
  U.uHgtR.value.set(-0.25, -0.25, 2 / q.m.FW, 2 / q.m.FH);
  E.size(w, h);
  q.l.lock = window.LOCK ?? null;
  q.l.t = t;
  setLight(q.l);
  U.uTime.value = t;
  const y = q.m.heightAt(x, z);
  E.cam.position.set(x, y + Math.sin(pitch) * dist, z + Math.cos(pitch) * dist);
  E.cam.lookAt(x, y, z);
  E.cam.updateMatrixWorld();
  U.uCam.value.copy(E.cam.position);
  E.lm.begin(x, z, 72);
  E.lm.draw(E.r);
  if (window.dec) {
    dec(q.t);
    q.t.flush(1);
  }
  E.start(0x05060a);
  E.draw(q.t.scene);
  E.draw(q.t.water);
  E.finish();
  return cv.toDataURL('image/png');
};
window.READY = true;

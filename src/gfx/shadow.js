// Stíny: mapa výšek promítnutá podél místního směru světla na rovinu země. Funguje i tam, kde se směr slunce mění podle místa.
import * as T from 'three';
import { U } from './glsl.js';

export class ShadowMap {
  constructor(r, size = 2048) {
    this.r = r;
    this.size = 0;
    this.on = true;
    this.resize(size);
    this.cam = new T.Camera();
  }
  resize(s) {
    if (s === this.size) return;
    this.size = s;
    this.rt?.dispose();
    const d = new T.DepthTexture(s, s, T.UnsignedIntType);
    d.compareFunction = T.LessEqualCompare;
    d.magFilter = d.minFilter = T.LinearFilter;
    this.rt = new T.WebGLRenderTarget(s, s, {
      depthBuffer: true,
      depthTexture: d,
      format: T.RedFormat,
      type: T.UnsignedByteType,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
      generateMipmaps: false,
    });
    U.uShT.value = d;
    U.uShY.value.w = 1 / s;
    this.clear();
  }
  clear() {
    const r = this.r,
      t = r.getRenderTarget();
    r.setRenderTarget(this.rt);
    r.setClearColor(0, 1);
    r.clear(true, true, false);
    r.setRenderTarget(t);
  }
  /** Oblast podle toho, co je v záběru; okraje na mřížce bodů, aby se stíny nechvěly. */
  region(b, y, m = 3) {
    const g = (a, c) => {
        const w = Math.ceil((c - a + 2 * m) / 4) * 4,
          t = w / this.size;
        return [Math.floor((a - m) / t) * t, w];
      },
      [x0, w] = g(b.x0, b.x1),
      [z0, h] = g(b.z0, b.z1);
    U.uShR.value.set(x0, z0, 1 / w, 1 / h);
    U.uShY.value.x = y;
  }
  /** Bez stínů: oblast mimo mapu, shader ji bere jako osvětlenou. */
  off() {
    U.uShR.value.set(1e6, 1e6, 1, 1);
  }
  draw(scenes) {
    const r = this.r;
    r.setRenderTarget(this.rt);
    r.setClearColor(0, 1);
    r.clear(true, true, false);
    if (this.on) for (const s of scenes) r.render(s, this.cam);
  }
}

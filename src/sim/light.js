// Pohyb světla: zrcadla nad planetou táhnou přes mapu pás světla.
// L = 1 plné světlo, 0 tma. Fáze závisí na poloze podél směru dir a na čase.
import { hyp, smooth } from '../core/math.js';

export class Light {
  constructor(map, opt = {}) {
    const o = { period: 210, share: 0.46, wave: 2.1, dir: 0.35, phase: 0.0, soft: 0.035, ...(map.light || {}), ...opt };
    this.period = o.period; // s mezi dvěma východy na jednom místě
    this.share = o.share; // podíl světla
    this.dx = Math.cos(o.dir);
    this.dz = Math.sin(o.dir);
    this.wave = o.wave * Math.max(map.w, map.h); // vlnová délka v polích
    this.phase = o.phase;
    this.soft = o.soft;
    this.lock = o.lock ?? null; // pevné světlo pro misi: 0..1
    this.t = 0;
    this.body = []; // místa s vlastním světlem: { x, z, r }
    this.vypadek = null; // výpadek zrcadel: { v: na jaké světlo, k: jak moc }
    this.cx = map.w / 2;
    this.cz = map.h / 2;
  }
  /** Fáze místa 0..1; světlo svítí v intervalu 0..share. */
  ph(x, z, t = this.t) {
    const s = ((x - this.cx) * this.dx + (z - this.cz) * this.dz) / this.wave;
    const p = t / this.period - s + this.phase;
    return p - Math.floor(p);
  }
  at(x, z, t = this.t) {
    let v = this.pas(x, z, t);
    if (this.vypadek) v += (this.vypadek.v - v) * this.vypadek.k;
    for (const b of this.body) {
      const d = hyp(x - b.x, z - b.z);
      if (d < b.r) v = Math.max(v, 1 - smooth(b.r * 0.8, b.r, d));
    }
    return v;
  }
  /** Světlo samotného pásu, bez výpadků a místních zdrojů. */
  pas(x, z, t = this.t) {
    if (this.lock !== null) return this.lock;
    const p = this.ph(x, z, t),
      s = this.soft;
    if (p < 0.5 * (1 + this.share)) return smooth(-s, s, p) * (1 - smooth(this.share - s, this.share + s, p));
    return smooth(1 - s, 1 + s, p);
  }
  /** Za kolik sekund se místo rozsvítí / zhasne. */
  untilLight(x, z) {
    if (this.lock !== null) return this.lock > 0.5 ? 0 : 9999;
    const p = this.ph(x, z);
    return p < this.share ? 0 : (1 - p) * this.period;
  }
  untilDark(x, z) {
    if (this.lock !== null) return this.lock > 0.5 ? 9999 : 0;
    const p = this.ph(x, z);
    return p < this.share ? (this.share - p) * this.period : 0;
  }
  /** Směr slunce: během průchodu pásu se zdroj zvedne od obzoru a zase klesne. */
  sun(x, z, out) {
    const p = this.lock !== null ? this.share * 0.35 : this.ph(x, z);
    const u = p < 0.5 * (1 + this.share) ? p / this.share : (p - 1) / this.share; // 0 východ, 1 západ
    const a = (0.12 + 0.76 * Math.min(1.1, Math.max(-0.1, u))) * Math.PI; // výška po oblouku
    const c = Math.cos(a),
      s = Math.sin(a);
    out.x = -c * this.dx;
    out.y = Math.max(0.16, s);
    out.z = -c * this.dz;
    out.x -= this.dz * 0.5;
    out.z += this.dx * 0.5;
    const l = Math.sqrt(out.x * out.x + out.y * out.y + out.z * out.z);
    out.x /= l;
    out.y /= l;
    out.z /= l;
    return out;
  }
}

// Střely v letu: svítící stopy, granáty, láva, vodní bubliny, zvukové vlny.
import { PAL } from './fx.js';
import { clamp, hyp, lerp } from '../core/math.js';

/** Metody třídy View (this = pohled). */
export const KresliStrely = {
  drawShots(t) {
    const W = this.W;
    for (const s of W.shots) {
      const k = clamp((s.t + (t - W.t)) / s.dur, 0, 1),
        g = s.g || { x: s.x0, y: 1, z: s.z0 };
      const tg = s.tid && W.get(s.tid),
        tp = tg ? this.pos(tg) : null,
        tx = tp ? tp.x : s.tx,
        tz = tp ? tp.z : s.tz,
        ty = tp
          ? tp.y + tp.h * 0.5
          : W.map.heightAt(clamp(s.tx, 0, W.map.w), clamp(s.tz, 0, W.map.h)) + (s.tAir ? 3.3 : 0.15),
        x = lerp(g.x, tx, k),
        z = lerp(g.z, tz, k);
      let y = lerp(g.y, ty, k);
      if (
        !this.near(x, z, 4) ||
        (!this.all && !W.fog.seesCell(this.team, clamp(x, 0, W.map.w - 1), clamp(z, 0, W.map.h - 1)))
      )
        continue;
      const L = this.E.lm;
      const back = (d) => {
        const q = Math.max(0, k - d / Math.max(1, hyp(tx - g.x, tz - g.z)));
        return [lerp(g.x, tx, q), lerp(g.y, ty, q), lerp(g.z, tz, q)];
      };
      switch (s.proj) {
        case 'nyt':
        case 'nyt2': {
          const b = back(s.proj === 'nyt' ? 0.8 : 1.1);
          this.B.line(b[0], b[1], b[2], x, y, z, s.proj === 'nyt' ? 0.026 : 0.042, [10, 5, 1.5]);
          break;
        }
        case 'osten': {
          const b = back(0.7);
          this.B.line(b[0], b[1], b[2], x, y, z, 0.05, [0.5, 0.45, 0.36]);
          this.B.line(b[0], b[1], b[2], x, y, z, 0.018, [1.4, 1.3, 1]);
          break;
        }
        case 'granat':
          y += Math.sin(k * Math.PI) * hyp(tx - g.x, tz - g.z) * 0.3;
          {
            const b = back(0.35);
            this.B.line(b[0], b[1], b[2], x, y, z, 0.06, [2.4, 1.1, 0.4]);
          }
          this.P.add(x, y, z, 0, 0, 0, 0.05, 0.1, 0.1, PAL.PLECH, 1, 10);
          if (Math.random() < 0.7) this.P.add(x, y, z, 0.05, 0.12, 0, 1, 0.1, 0.34, PAL.STEAM, 0.35, 1);
          L.add(x, z, 1.4, 0.4, 0.2, 0.05);
          break;
        case 'lava':
          y += Math.sin(k * Math.PI) * 1.7;
          this.P.add(x, y, z, 0, 0, 0, 0.12, 0.3, 0.2, [8, 2.6, 0.35], 1, 0);
          this.P.add(x, y, z, 0, 0.2, 0, 0.5, 0.24, 0.5, PAL.FIRE, 0.8, 8, { d: 1 });
          L.add(x, z, 3.6, 1.1, 0.42, 0.08);
          break;
        case 'bomba': {
          const h0 = g.y;
          y = h0 + (ty - h0) * k * k;
          this.P.add(x, y, z, 0, 0, 0, 0.05, 0.17, 0.17, PAL.PLECH, 1, 10);
          this.B.line(x, y + 0.6, z, x, y, z, 0.05, [0.9, 0.45, 0.2], 0.6);
          break;
        }
        case 'bublina':
          y += Math.sin(k * Math.PI) * 0.5;
          this.P.add(x, y, z, 0, 0, 0, 0.05, 0.3 * (1.2 - k * 0.5), 0.3 * (1.2 - k * 0.5), [0.3, 0.5, 0.6], 0.55, 5);
          this.P.add(x, y, z, 0, 0, 0, 0.06, 0.4, 0.4, [0.25, 0.8, 1.1], 0.6, 0);
          if (Math.random() < 0.7) this.P.add(x, y, z, 0, 0.2, 0, 0.6, 0.1, 0.3, [0.4, 0.45, 0.48], 0.3, 9);
          L.add(x, z, 2, 0.12, 0.42, 0.52);
          break;
        case 'kapka':
          this.P.add(x, y, z, 0, 0, 0, 0.05, 0.11, 0.11, PAL.VODA, 1, 5);
          {
            const b = back(0.7);
            this.B.line(b[0], b[1], b[2], x, y, z, 0.055, [0.24, 0.62, 0.8]);
          }
          L.add(x, z, 1.5, 0.08, 0.3, 0.42);
          break;
        case 'zpev':
          y += Math.sin(k * Math.PI) * 0.4;
          this.P.add(x, y, z, 0, 0, 0, 0.26, 0.4 + k * 0.5, 1.1 + k * 0.7, PAL.TEAL, 0.4, 7);
          L.add(x, z, 3.2, 0.08, 0.6, 0.5);
          break;
      }
    }
  },
};

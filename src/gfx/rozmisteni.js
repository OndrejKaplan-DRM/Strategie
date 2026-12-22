// Rozmístění skal, vraků a kamenů podle mapy. Kreslí se jen to, co je v záběru.
import { clamp, hyp, rng } from '../core/math.js';

/** Metody třídy View (this = pohled). */
export const Rozmisteni = {
  /** Skály, vraky a kosti: jejich barvu určuje krajina. Kreslí se jen to, co je v záběru. */
  props() {
    const { W } = this,
      m = W.map,
      R = rng(m.seed * 19 + 3),
      H = (x, z) => m.heightAt(clamp(x, 0, m.w), clamp(z, 0, m.h)),
      tint = this.terrain.bio.skala.map((c) => c * 1.12),
      L = (this.rocks = []),
      put = (type, x, z, dy, s, yaw = R() * 6.28, r = 1, tilt = 0) =>
        L.push({
          type,
          x,
          y: H(x, z) + dy,
          z,
          gy: H(x, z),
          yaw,
          pitch: (R() - 0.5) * tilt,
          roll: (R() - 0.5) * tilt,
          s,
          team: tint,
          anim: null,
          r,
        });
    for (const p of m.props) {
      const v = R(),
        t = p.t === 'skala' ? (v < 0.3 ? 'skala' : v < 0.55 ? 'skala2' : v < 0.8 ? 'skala3' : 'vrak') : p.t;
      put(
        t,
        p.x,
        p.z,
        t === 'vrak' ? 0 : -0.08,
        p.s *
          (p.t === 'skala'
            ? p.r * (t === 'vrak' ? 0.95 : 0.92)
            : p.t === 'kost'
              ? p.r * 0.95
              : p.t === 'fulgurit'
                ? 0.95
                : 1),
        p.rot + p.x,
        3
      );
      if (p.t === 'skala')
        for (let i = 0; i < 4; i++) {
          const a = R() * 6.28,
            d = p.r * (0.9 + R() * 0.7);
          put(
            'kamen' + (1 + ((R() * 4) | 0)),
            p.x + Math.sin(a) * d,
            p.z + Math.cos(a) * d,
            -0.12,
            0.25 + R() * 0.4,
            undefined,
            1,
            0.5
          );
        }
    }
    // drobné kameny po planině, místy v hloučcích
    for (const f of m.flora) {
      if (f.k < 0.4 || f.k >= 0.82) continue;
      const n = R() < 0.25 ? 3 : 1;
      for (let i = 0; i < n; i++)
        if (R() < 0.7)
          put(
            'kamen' + (1 + ((R() * 4) | 0)),
            f.x + (i ? R() - 0.5 : 0) * 1.1,
            f.z + (i ? R() - 0.5 : 0) * 1.1,
            -0.02,
            0.05 + R() * R() * R() * 0.24,
            undefined,
            0.3,
            1.2
          );
    }
    // balvany a římsy podél útesů, suť u jejich paty
    const G = (x, z) => [H(x + 0.6, z) - H(x - 0.6, z), H(x, z + 0.6) - H(x, z - 0.6)];
    for (let z = 1; z < m.h - 1; z++)
      for (let x = 1; x < m.w - 1; x++) {
        const X = x + R(),
          Z = z + R(),
          [hx, hz] = G(X, Z),
          sl = hyp(hx, hz);
        if (sl < 0.85) continue;
        const k = R(),
          dn = Math.atan2(-hx, -hz);
        if (m.lev[z * m.w + x] === 0 && H(X, Z) < -0.9) continue;
        if (k < 0.07 && sl > 1.5)
          put(
            k < 0.025 ? 'utes1' : k < 0.05 ? 'utes2' : 'utes3',
            X,
            Z,
            -0.75,
            0.62 + R() * 0.4,
            dn + (R() - 0.5) * 0.5,
            2.5,
            0.15
          );
        else if (k < 0.34)
          put(
            'kamen' + (1 + ((R() * 4) | 0)),
            X - Math.sin(dn) * -0.4,
            Z + Math.cos(dn) * 0.4,
            -0.2,
            0.45 + R() * 0.75,
            undefined,
            1.2,
            0.7
          );
      }
    for (const w of W.wells)
      for (let i = 0; i < 5; i++) {
        const a = R() * 6.28,
          d = 1.9 + R() * 0.6;
        put(
          'kamen' + (1 + ((R() * 4) | 0)),
          w.x + Math.sin(a) * d,
          w.z + Math.cos(a) * d,
          -0.12,
          0.2 + R() * 0.35,
          undefined,
          1,
          0.5
        );
      }
  },
};

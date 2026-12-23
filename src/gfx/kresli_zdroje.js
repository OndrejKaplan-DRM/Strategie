// Zdroje na mapě: krystaly iridia a heliové průduchy. Svítí ve dne i v noci; když je zajímavé, odkud se bere, jemně zapulzují.
import { TAU, clamp } from '../core/math.js';

/** Barvy zdrojů: světlo na zemi a kroužek kolem. Stejné odstíny má ikona, malá mapa i náklad dělníků. */
export const ZDROJ = {
  iridium: { svetlo: [0.05, 0.3, 0.52], kruh: [0.25, 1.15, 1.7], hex: '#5fd4ff' },
  helium: { svetlo: [0.42, 0.12, 0.56], kruh: [1.25, 0.45, 1.7], hex: '#d98bff' },
};

/** Metody třídy View (this = pohled). */
export const KresliZdroje = {
  /** Na co hráč právě myslí: vybraný dělník ukáže iridium i průduchy, stavba na průduch jen průduchy, vybraný zdroj sám sebe. */
  zajemZdroju(dt) {
    const Z = (this.zj ||= { iridium: 0, helium: 0 });
    let i = 0,
      h = 0;
    for (const id of this.sel) {
      const e = this.W.get(id);
      if (e?.owner === this.me && e.def?.worker) {
        i = h = 1;
        break;
      }
    }
    if (this.place) {
      i = this.place.hq ? 1 : 0;
      h = this.place.well ? 1.6 : 0;
    }
    const k = Math.min(1, dt * 7);
    Z.iridium += (i - Z.iridium) * k;
    Z.helium += (h - Z.helium) * k;
    return Z;
  },
  zdroje(dt) {
    const { W, E, batch: B } = this,
      Z = this.zajemZdroju(dt),
      t = this.time;
    for (const r of W.trees) {
      if (!this.near(r.x, r.z, 2)) continue;
      const vyb = this.selRes === r.id || this.hover === r.id ? 1 : 0,
        q = Math.max(Z.iridium, vyb),
        tep = q * (0.5 + 0.5 * Math.sin(t * 3.4 - r.seed * 2)),
        z = clamp(r.amt / 1100, 0, 1.15),
        kde = W.fog.seesCell?.(this.team, r.x, r.z) || this.all;
      B.add({
        type: 'ruda',
        x: r.x,
        y: W.map.heightAt(r.x, r.z) - 0.04,
        z: r.z,
        yaw: r.seed * TAU,
        s: 0.98 + r.seed * 0.24,
        team: [1, 1, 1],
        anim: { hp: z },
        glow: 0.82 + 0.18 * Math.sin(t * 0.9 + r.seed * 9) + tep * 0.9,
      });
      this.ao.add(r.x, r.z, 1.3, 1.3, 0, 0.62);
      const c = ZDROJ.iridium,
        s = (0.75 + tep * 0.8) * Math.min(1, 0.3 + z);
      E.lm.add(r.x, r.z, 2.1 + tep * 0.5, c.svetlo[0] * s, c.svetlo[1] * s, c.svetlo[2] * s);
      if (vyb) this.O.ring(r.x, r.z, 0.98, 0.09, c.kruh, 0.85);
      else if (q > 0.03) this.O.ring(r.x, r.z, 0.98, 0.07, c.kruh, 0.34 * q, 2);
      if (kde && Math.random() < dt * 0.35) this.jiskraZdroje(r, 0.75, c.kruh);
    }
    for (const w of W.wells) {
      if (w.taken && W.ents.get(w.taken)?.ready) continue;
      if (!this.near(w.x, w.z, 3)) continue;
      const vyb = this.selRes === w.id || this.hover === w.id ? 1 : 0,
        q = Math.max(Z.helium, vyb),
        tep = q * (0.5 + 0.5 * Math.sin(t * 3.4)),
        y = W.map.heightAt(w.x, w.z),
        c = ZDROJ.helium,
        s = 0.8 + 0.2 * Math.sin(t * 1.7 + w.seed * 5) + tep * 0.7;
      B.add({
        type: 'pramen',
        x: w.x,
        y: y - 0.05,
        z: w.z,
        yaw: w.seed * 6,
        team: [1, 1, 1],
        anim: null,
        glow: s,
      });
      this.ao.add(w.x, w.z, 2, 2, 0, 0.5);
      E.lm.add(w.x, w.z, 2.9, c.svetlo[0] * s, c.svetlo[1] * s, c.svetlo[2] * s);
      this.O.ring(
        w.x,
        w.z,
        1.72,
        vyb ? 0.1 : 0.08,
        c.kruh,
        vyb ? 0.85 : 0.6 * Math.min(1, q),
        vyb || Z.helium > 1.2 ? 0 : 1
      );
      this.plyn(w.x, y + 0.42, w.z, dt, 1 + tep * 0.4);
    }
  },
  /** Třpyt na krystalu. */
  jiskraZdroje(e, r, c) {
    const a = Math.random() * TAU,
      d = Math.random() * r * 0.7;
    this.P.add(
      e.x + Math.sin(a) * d,
      W_Y(this, e) + 0.35 + Math.random() * 0.75,
      e.z + Math.cos(a) * d,
      0,
      0.06,
      0,
      0.7,
      0.02,
      0.16,
      [c[0] * 2.2 + 0.6, c[1] * 1.8 + 0.5, c[2] * 1.6],
      0.9,
      0
    );
  },
  /** Ionizované helium: svítí růžovofialově, stoupá rychleji než pára a nahoře vyhasne. S ním jde trocha obyčejné páry. */
  plyn(x, y, z, dt, k = 1, r = 1) {
    const l = 1 - this.W.light.at(x, z),
      n = () => (Math.random() - 0.5) * 0.4 * r;
    if (Math.random() < dt * 11 * k)
      this.P.add(
        x + n(),
        y,
        z + n(),
        0.22,
        1.5 + Math.random() * 0.8,
        0.08,
        1.9,
        0.34 * r,
        0.95 * r,
        [1.05, 0.3, 1.5],
        0.34 + 0.16 * l,
        0,
        {
          d: 0.5,
        }
      );
    if (Math.random() < dt * 5 * k)
      this.P.add(x + n(), y + 0.1, z + n(), 0.3, 1.35, 0.13, 2.9, 0.26 * r, 1.15 * r, PLYN, 0.2 + 0.08 * l, 1, {
        d: 0.4,
        spin: (Math.random() - 0.5) * 0.8,
      });
    if (Math.random() < dt * 3 * k)
      this.P.add(x + n(), y, z + n(), 0.2 + n(), 2.1, n(), 1.4, 0.05, 0.02, [2.6, 0.9, 3.6], 1, 0, { d: 0.6 });
  },
};
const PLYN = [0.62, 0.42, 0.74],
  W_Y = (V, e) => V.W.map.heightAt(e.x, e.z);

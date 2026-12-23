// Převod událostí simulace na efekty: výstřely, výbuchy, zaklínadla, smrt, stavění.
import { clamp } from '../core/math.js';
import { BIOMES } from '../data/biomes.js';
import { R, rr, TAU, FIRE, HOT, WHITE, VIOLET, SMOKE, HEMO, SKLO, PLECH, DUST, dim } from './fx_barvy.js';
import { FxBoj } from './fx_boj.js';
import { FxDilo } from './fx_dilo.js';
import { FxSvet } from './fx_svet.js';

export { PAL } from './fx_barvy.js';
export class FX {
  constructor(view) {
    this.v = view;
    this.P = view.P;
    this.B = view.B;
    this.lights = [];
    const p = BIOMES[view.W?.map?.biome]?.prach;
    if (p) for (let i = 0; i < 3; i++) DUST[i] = p[i];
  }
  snd(n, x, z, vol = 1, rate = 1) {
    this.v.audio?.at(n, x, z, vol, rate);
  }
  h(x, z) {
    const m = this.v.W.map;
    return m.heightAt(clamp(x, 0, m.w), clamp(z, 0, m.h));
  }
  light(x, z, r, c, life, k = 1) {
    this.lights.push({ x, z, r, c, life, t: 0, k });
  }

  // ---- stavební kameny -------------------------------------------------------------------------------------------
  sparks(x, y, z, n, sp, c = HOT, life = 0.5) {
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        s = sp * rr(0.35, 1.15);
      this.P.add(
        x,
        y,
        z,
        Math.sin(a) * s,
        rr(0.15, 1) * s * 0.95,
        Math.cos(a) * s,
        life * rr(0.45, 1.3),
        0.045,
        0.012,
        c,
        1,
        2,
        { g: 9.8, d: 0.9 }
      );
    }
  }
  smoke(x, y, z, n, s, c = SMOKE, life = 1.6, up = 1, a = 0.55) {
    const m = Math.max(1, Math.round(n * 0.6));
    for (let i = 0; i < m; i++)
      this.P.add(
        x + rr(-s, s) * 0.35,
        y + R() * s * 0.35,
        z + rr(-s, s) * 0.35,
        rr(-0.35, 0.35) * s + 0.12,
        up * rr(0.6, 1.15),
        rr(-0.35, 0.35) * s,
        life * rr(0.8, 1.25),
        s * 0.5,
        s * rr(1.15, 1.65),
        c,
        a,
        1,
        { d: 0.9, spin: rr(-0.7, 0.7), wait: i * 0.03 }
      );
  }
  shards(x, y, z, n, sp, c = SKLO, s = 0.12) {
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        q = sp * rr(0.25, 1);
      this.P.add(
        x,
        y,
        z,
        Math.sin(a) * q,
        rr(0.4, 1.3) * sp * 0.8,
        Math.cos(a) * q,
        rr(0.6, 1.4),
        s * rr(0.35, 1.25),
        s * 0.5,
        c,
        0.95,
        4,
        { g: 9.8, d: 0.35, spin: rr(-11, 11) }
      );
    }
  }
  splash(x, y, z, n, sp, c = HEMO, s = 0.1) {
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        q = sp * rr(0.15, 0.95);
      this.P.add(
        x,
        y,
        z,
        Math.sin(a) * q,
        rr(0.35, 1.35) * sp,
        Math.cos(a) * q,
        rr(0.4, 0.95),
        s * rr(0.3, 1.1),
        s * 0.35,
        c,
        0.95,
        5,
        { g: 10, d: 0.5 }
      );
    }
  }
  /** Jemná mlžina z kapaliny. */
  spray(x, y, z, s, c = HEMO, a = 0.5) {
    for (let i = 0; i < 2; i++)
      this.P.add(
        x,
        y,
        z,
        rr(-0.8, 0.8) * s,
        rr(0.4, 1),
        rr(-0.8, 0.8) * s,
        rr(0.35, 0.6),
        s * 0.4,
        s * 1.2,
        [c[0] + 0.05, c[1] + 0.05, c[2] + 0.05],
        a,
        9,
        { d: 2.5, g: 2 }
      );
  }
  wave(x, y, z, r, c, life = 0.55, a = 1) {
    this.P.add(x, y + 0.12, z, 0, 0, 0, life, r * 0.15, r, dim(c, 0.55), a, 3);
  }
  flash(x, y, z, s, c, life = 0.16) {
    this.P.add(x, y, z, 0, 0, 0, life, s, s * 1.15, c, 1, 0);
  }
  /** Plamen z hlavně: míří ve směru (dx, dz). */
  muzzle(x, y, z, dx, dz, s, c = HOT, up = 0.05) {
    const l = Math.hypot(dx, dz) || 1;
    this.P.add(x, y, z, dx / l, up, dz / l, rr(0.05, 0.08), s, s * 1.25, c, 1, 11);
    this.P.add(x, y, z, 0, 0, 0, 0.06, s * 0.9, s, dim(c, 0.3), 1, 0);
  }
  flames(x, y, z, n, s, c = FIRE, up = 0.35) {
    for (let i = 0; i < n; i++)
      this.P.add(
        x + rr(-s, s) * 0.45,
        y - 0.04,
        z + rr(-s, s) * 0.45,
        rr(-0.12, 0.12),
        up * rr(0.6, 1.2),
        rr(-0.12, 0.12),
        rr(0.5, 0.95),
        s * 0.55,
        s * 0.95,
        c,
        0.62,
        6
      );
  }
  /** Kupy ohně, které se rozlétnou, zchladnou a odnesou se jako kouř. */
  fireball(x, y, z, n, s, c = FIRE, up = 1.2, life = 1.3) {
    const m = Math.max(1, Math.round(n * 0.42));
    for (let i = 0; i < m; i++) {
      const a = R() * TAU,
        u = i ? Math.sqrt(R()) : 0,
        q = u * s * 1.7;
      this.P.add(
        x + Math.sin(a) * u * s * 0.35,
        y + 0.1 + R() * s * 0.22,
        z + Math.cos(a) * u * s * 0.35,
        Math.sin(a) * q,
        up * rr(0.55, 1.2),
        Math.cos(a) * q,
        life * rr(0.8, 1.35),
        s * rr(0.75, 0.95),
        s * rr(1.35, 1.75) * (1 - u * 0.35),
        c,
        0.95,
        8,
        { d: 2.8, spin: rr(-0.5, 0.5), wait: u * 0.05 }
      );
    }
  }
  /** Odlétající úlomek a za ním kouřová stopa (dráha se spočítá předem, částice jen čekají). */
  trail(x, y, z, sp, s, c = SMOKE) {
    const a = R() * TAU,
      q = sp * rr(0.5, 1),
      vx = Math.sin(a) * q,
      vy = rr(0.7, 1.25) * sp,
      vz = Math.cos(a) * q,
      g = 9.8,
      T = Math.min(1.1, (2 * vy) / g);
    this.P.add(x, y, z, vx, vy, vz, T, s * 0.4, s * 0.3, PLECH, 1, 10, { g, spin: rr(-9, 9) });
    this.P.add(x, y, z, vx, vy, vz, T * 0.8, s * 0.55, 0.05, dim(FIRE, 0.8), 0.8, 0, { g });
    for (let i = 1; i < 7; i++) {
      const t = (T * i) / 7;
      this.P.add(
        x + vx * t,
        y + vy * t - 0.5 * g * t * t,
        z + vz * t,
        vx * 0.06,
        0.35,
        vz * 0.06,
        rr(0.5, 0.9),
        s * 0.35,
        s * (1.15 - i * 0.08),
        c,
        0.36 - i * 0.035,
        1,
        { wait: t, d: 1 }
      );
    }
  }
  boom(x, y, z, s, o = {}) {
    const c = o.c || FIRE,
      P = this.P;
    this.flash(x, y + 0.25, z, s * 1.9, dim(c, 2), 0.08);
    this.light(x, z, s * 5, c, 0.55, 1.5);
    this.fireball(x, y, z, Math.round(5 + s * 4), s, c, 1.1 + s * 0.45, 1.05 + s * 0.3);
    this.sparks(x, y + 0.2, z, Math.round(7 + s * 9), 6 + s * 3, HOT, 0.6);
    for (let i = 0, n = Math.round(0.4 + s * 0.8); i < n; i++)
      P.add(
        x + rr(-0.3, 0.3) * s,
        y + s * 0.55,
        z + rr(-0.3, 0.3) * s,
        rr(-0.2, 0.3),
        rr(0.9, 1.5) + s * 0.25,
        rr(-0.2, 0.2),
        1.5 + s * rr(0.3, 0.7),
        s * 0.7,
        s * rr(1.3, 1.8),
        SMOKE,
        0.44,
        1,
        { d: 0.55, spin: rr(-0.4, 0.4), wait: 0.22 + i * 0.09 }
      );
    if (s > 0.9)
      for (let i = 0, n = Math.round(s * 1.4); i < n; i++) this.trail(x, y + 0.2, z, 3.6 + s * 1.7, 0.2 + s * 0.07);
    if (!o.air) {
      if (s > 0.55) this.ring(x, z, Math.round(4 + s * 4), s);
      this.dirt(x, y, z, Math.round(4 + s * 6), 3.2 + s);
      this.v.terrain.decal(x, z, s * 1.25, [1, 0, 0, o.hot ? 0.9 : 0.24]);
    }
    if (s > 1.2) this.v.shakeAt(x, z, s * 0.11);
  }
  /** Prach hnaný tlakovou vlnou po zemi. */
  ring(x, z, n, s) {
    const y = this.h(x, z),
      a0 = R() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU + rr(-0.2, 0.2),
        q = s * rr(4, 6);
      this.P.add(
        x + Math.sin(a) * s * 0.4,
        y + 0.08,
        z + Math.cos(a) * s * 0.4,
        Math.sin(a) * q,
        rr(0.1, 0.4),
        Math.cos(a) * q,
        rr(0.8, 1.4),
        s * 0.35,
        s * rr(0.8, 1.15),
        DUST,
        0.42,
        9,
        { d: 3.6, spin: rr(-0.5, 0.5) }
      );
    }
  }
  dirt(x, y, z, n, sp) {
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        q = sp * rr(0.2, 0.9);
      this.P.add(
        x,
        y + 0.1,
        z,
        Math.sin(a) * q,
        rr(0.6, 1.4) * sp,
        Math.cos(a) * q,
        rr(0.55, 1.05),
        rr(0.035, 0.1),
        0.04,
        dim(DUST, 0.55),
        1,
        10,
        { g: 11, spin: rr(-8, 8) }
      );
    }
  }
  dust(x, z, n, s) {
    const y = this.h(x, z),
      m = Math.max(1, Math.round(n * 0.55));
    for (let i = 0; i < m; i++) {
      const a = R() * TAU,
        q = Math.sqrt(R());
      this.P.add(
        x + Math.sin(a) * s * q,
        y + 0.08,
        z + Math.cos(a) * s * q,
        Math.sin(a) * s * 0.8,
        rr(0.15, 0.45),
        Math.cos(a) * s * 0.8,
        rr(1, 1.9),
        s * 0.42,
        s * rr(0.85, 1.25),
        DUST,
        0.38,
        9,
        { d: 1.5, spin: rr(-0.5, 0.5) }
      );
    }
  }
  /** Zásah podle toho, z čeho cíl je. */
  impact(t, x, y, z, k = 1) {
    const f = t?.def?.f;
    if (t && t.lesk > 1) {
      this.flash(x, y, z, 0.35 * k, [0.8, 1.2, 1.7], 0.1);
      this.shards(x, y, z, 2, 2, SKLO, 0.06);
      if (R() < 0.4) this.snd('zasah_stit', x, z, 0.22 * k, rr(0.9, 1.2));
      return;
    }
    if (f === 'priliv') {
      this.splash(x, y, z, Math.round(5 * k), 2.2, HEMO, 0.075);
      if (k > 0.9) this.spray(x, y, z, 0.3 * k, HEMO, 0.4);
    } else if (f === 'chor') {
      this.shards(x, y, z, Math.round(4 * k), 2.6, SKLO, 0.08);
      this.flash(x, y, z, 0.16 * k, WHITE, 0.06);
    } else {
      this.sparks(x, y, z, Math.round(5 * k), 4.2, HOT, 0.3);
      this.flash(x, y, z, 0.2 * k, dim(HOT, 0.4), 0.05);
      if (R() < 0.3 * k) this.shards(x, y, z, 1, 2.4, PLECH, 0.07);
    }
  }

  // ---- události simulace -----------------------------------------------------------------------------------------
  on(e) {
    const { v, B } = this,
      W = v.W,
      fn = this['e_' + e.e];
    if (!fn) return;
    if (
      e.x !== undefined &&
      e.e !== 'death' &&
      !W.fog.seesCell(v.team, clamp(e.x, 0, W.map.w - 1), clamp(e.z, 0, W.map.h - 1)) &&
      !v.all
    )
      return;
    fn.call(this, e, W, B);
  }
  ent(id) {
    return this.v.W.ents.get(id);
  }
  /** Bod uprostřed entity ve světě (pohyblivý). */
  mid(id) {
    const e = this.ent(id);
    if (!e) return null;
    const p = this.v.pos(e);
    return { x: p.x, y: p.y + p.h * 0.55, z: p.z };
  }
  gun(id, i) {
    const e = this.ent(id);
    return e ? this.v.muzzle(e, i) : null;
  }

  /** Ovzduší: vítr žene nízko nad zemí závoje prachu, na sopečné krajině stoupají žhavé vločky popela. */
  vitr(dt) {
    const { v, P } = this,
      b = v.box,
      w = b.x1 - b.x0,
      d = b.z1 - b.z0;
    if (!(w > 0) || v.W.t < 1) return;
    if (R() < dt * 2.2) {
      const x = b.x0 - w * 0.12 + R() * w,
        z = b.z0 + R() * d,
        s = rr(1.6, 3.4);
      P.add(x, this.h(x, z) + 0.35, z, rr(1.1, 2), 0.04, rr(0.1, 0.5), rr(4.5, 7.5), s, s * 1.9, DUST, 0.085, 9, {
        d: 0.05,
        spin: rr(-0.12, 0.12),
      });
    }
    if (v.W.map.biome === 'popel' && R() < dt * 7) {
      const x = b.x0 + R() * w,
        z = b.z0 + R() * d;
      P.add(
        x,
        this.h(x, z) + 0.2,
        z,
        rr(0.3, 1),
        rr(0.4, 1.1),
        rr(-0.2, 0.4),
        rr(2, 4.5),
        0.035,
        0.012,
        [3.2, 0.9, 0.16],
        0.9,
        0,
        {
          d: 0.1,
          g: -0.05,
        }
      );
    }
  }
  /** Trvalé jevy: ovzduší, hořící zem, ticho, finále, mlha. */
  update(dt) {
    this.vitr(dt);
    this.svet(dt);
    const { v, P } = this,
      W = v.W,
      L = v.E.lm;
    let j = 0;
    for (const l of this.lights) {
      l.t += dt;
      if (l.t < l.life) this.lights[j++] = l;
    }
    this.lights.length = j;
    for (const l of this.lights) {
      const f = 1 - l.t / l.life,
        k = f * f * l.k;
      L.add(l.x, l.z, l.r * (0.8 + 0.2 * f), l.c[0] * k * 0.5, l.c[1] * k * 0.5, l.c[2] * k * 0.5);
    }
    for (const z of W.zones) {
      if (
        !v.near(z.x, z.z, z.r + 24) ||
        (!v.all && !W.fog.seesCell(v.team, clamp(z.x, 0, W.map.w - 1), clamp(z.z, 0, W.map.h - 1)))
      )
        continue;
      const y = this.h(z.x, z.z);
      if (z.t === 'fire') {
        const n = z.r * z.r * dt * 5;
        for (let i = 0; i < n || R() < n - i; i++) {
          const a = R() * TAU,
            r = Math.sqrt(R()) * z.r;
          this.flames(z.x + Math.sin(a) * r, y, z.z + Math.cos(a) * r, 1, 0.72);
          if (i > 6) break;
        }
        const q = Math.min(1, z.time);
        if (R() < dt * 3) this.smoke(z.x, y + 0.6, z.z, 1, 0.9, SMOKE, 2.2, 1.5, 0.4);
        L.add(z.x, z.z, z.r * 2.4, 1.1 * q * (0.88 + 0.12 * Math.sin(v.time * 23 + z.id)), 0.4 * q, 0.07);
      } else if (z.t === 'silence') {
        v.O.ring(z.x, z.z, z.r, 0.2, [0.6, 0.7, 1.5], 0.55, 1);
        v.O.ring(z.x, z.z, z.r * (0.25 + 0.75 * ((v.time * 0.7) % 1)), 0.1, [0.5, 0.5, 1.2], 0.3);
        L.add(z.x, z.z, z.r * 1.4, 0.1, 0.1, 0.3);
        if (R() < dt * 16) {
          const a = R() * TAU,
            r = Math.sqrt(R()) * z.r;
          P.add(z.x + Math.sin(a) * r, y + 1.6, z.z + Math.cos(a) * r, 0, -1.2, 0, 1.1, 0.04, 0.02, VIOLET, 0.8, 0);
        }
      } else if (z.t === 'finale') {
        const g = this.gun(z.src) || { x: z.x0, y: y + 4, z: z.z0 };
        this.B.line(g.x, g.y, g.z, z.x, y, z.z, 0.34 + 0.1 * Math.sin(v.time * 60), [3, 2.7, 3.6], 1, 0);
        this.B.line(g.x, g.y, g.z, z.x, y, z.z, 1, [0.4, 0.3, 0.6], 0.6, 2);
        this.flash(z.x, y + 0.3, z.z, 1.6, WHITE, 0.08);
        this.sparks(z.x, y + 0.2, z.z, 4, 8, HOT, 0.6);
        this.flames(z.x, y, z.z, 1, 0.9);
        L.add(z.x, z.z, 7, 1.7, 1.4, 1.8);
        if (R() < dt * 14) v.terrain.decal(z.x, z.z, 1.2, [0.5, 0, 0, 0.9]);
        if (R() < dt * 6) this.smoke(z.x, y + 0.5, z.z, 1, 1, SMOKE, 1.8, 1.6, 0.5);
        v.shakeAt(z.x, z.z, 0.02);
      } else if (z.sken) {
        const al = Math.min(1, (z.total - z.time) * 2.5, z.time * 1.5),
          C = [1.7, 0.85, 0.22],
          f = (v.time * 0.6) % 1;
        v.O.ring(z.x, z.z, z.r, 0.13, C, 0.8 * al);
        v.O.ring(z.x, z.z, z.r * f, 0.09, C, 0.35 * al * (1 - f));
        // výseč po prstencích, aby ležela na nerovné zemi
        for (let i = 0; i < 6; i++) v.O.ring(z.x, z.z, ((i + 0.5) * z.r) / 6, z.r / 6, C, 0.6 * al, 3);
        L.add(z.x, z.z, z.r * 1.3, 0.22 * al, 0.11 * al, 0.03 * al);
      } else if (z.t === 'mist') v.O.ring(z.x, z.z, z.r, 0.08, [0.3, 0.6, 0.6], 0.25, 2);
    }
  }
}
Object.assign(FX.prototype, FxBoj, FxDilo, FxSvet);

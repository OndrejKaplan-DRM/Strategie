// Převod událostí simulace na efekty: výstřely, výbuchy, zaklínadla, smrt, stavění.
import { clamp } from '../core/math.js';
import { BIOMES } from '../data/biomes.js';

const R = Math.random,
  rr = (a, b) => a + (b - a) * R(),
  TAU = Math.PI * 2;
// Svítící barvy (jas nad 1 září) …
const FIRE = [3.6, 1.35, 0.26],
  HOT = [9, 4.4, 1.5],
  WHITE = [3.4, 3.2, 3.1],
  TEAL = [0.16, 1.05, 0.92],
  AQUA = [0.34, 1.15, 1.6],
  ARC = [2.3, 1.9, 3.2],
  VIOLET = [1.2, 0.85, 2.7],
  AMBER = [3, 1.5, 0.3];
// … a barvy hmoty, na kterou teprve dopadá světlo.
const SMOKE = [0.09, 0.082, 0.078],
  STEAM = [0.74, 0.75, 0.77],
  HEMO = [0.018, 0.1, 0.135],
  VODA = [0.12, 0.19, 0.23],
  SKLO = [0.3, 0.3, 0.36],
  PLECH = [0.12, 0.115, 0.11],
  RUDA = [0.2, 0.075, 0.035];
const DUST = [0.34, 0.27, 0.19];
export const PAL = {
  FIRE,
  HOT,
  SMOKE,
  DUST,
  TEAL,
  AQUA,
  ARC,
  WHITE,
  VIOLET,
  AMBER,
  STEAM,
  HEMO,
  VODA,
  SKLO,
  PLECH,
  RUDA,
};
const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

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

  e_shot({ s }) {
    const g = this.v.muzzle(s.ent) || { x: s.x0, y: 1, z: s.z0 },
      x = g.x,
      y = g.y,
      z = g.z,
      dx = s.tx - s.x0,
      dz = s.tz - s.z0;
    s.g = g;
    switch (s.proj) {
      case 'nyt':
      case 'nyt2': {
        const b = s.proj === 'nyt2';
        this.muzzle(x, y, z, dx, dz, b ? 0.42 : 0.26);
        this.light(x, z, b ? 2.6 : 1.8, FIRE, 0.08, 0.5);
        if (R() < 0.18) this.P.add(x, y, z, rr(-0.2, 0.2), 0.5, rr(-0.2, 0.2), 0.7, 0.06, 0.2, STEAM, 0.2, 1, { d: 1 });
        if (R() < 0.6) {
          const a = Math.atan2(dx, dz) + 1.6;
          this.P.add(x, y, z, Math.sin(a) * 1.3, 1.6, Math.cos(a) * 1.3, 0.6, 0.03, 0.03, [0.5, 0.33, 0.12], 1, 4, {
            g: 9.8,
            spin: 14,
          });
        }
        this.snd(b ? 'nyt2' : 'nyt', x, z, 0.5, rr(0.93, 1.07));
        break;
      }
      case 'granat':
        this.muzzle(x, y, z, dx, dz, 1.25, HOT, 0.7);
        this.light(x, z, 6, FIRE, 0.22, 1.2);
        this.smoke(
          x + (dx / (Math.hypot(dx, dz) || 1)) * 0.5,
          y,
          z + (dz / (Math.hypot(dx, dz) || 1)) * 0.5,
          3,
          0.45,
          [0.4, 0.38, 0.36],
          1,
          0.6,
          0.36
        );
        this.ring(s.x0, s.z0, 6, 0.6);
        this.snd('houfnice', x, z, 1);
        this.v.shakeAt(x, z, 0.06);
        break;
      case 'lava':
        this.flames(x, y, z, 3, 0.5);
        this.snd('lava', x, z, 0.8);
        break;
      case 'bomba':
        this.snd('svist', x, z, 0.5);
        break;
      case 'osten':
        this.P.add(x, y, z, 0, 0.3, 0, 0.4, 0.06, 0.22, VODA, 0.4, 9);
        this.snd('osten', x, z, 0.45, rr(0.92, 1.1));
        break;
      case 'bublina':
        this.flash(x, y, z, 0.7, dim(AQUA, 1.6), 0.08);
        this.spray(x, y, z, 0.5, [0.4, 0.45, 0.48], 0.5);
        this.splash(x, y, z, 6, 2.2, VODA, 0.08);
        this.light(x, z, 3, AQUA, 0.14, 0.6);
        this.snd('cvak', x, z, 0.85, rr(0.95, 1.05));
        break;
      case 'kapka':
        this.splash(x, y, z, 3, 1.2, VODA, 0.07);
        this.snd('kapka', x, z, 0.5, rr(0.9, 1.1));
        break;
      case 'zpev':
        this.wave(x, y, z, 1.4, TEAL, 0.4);
        this.snd('velryba', x, z, 0.8, rr(0.95, 1.05));
        break;
    }
  }
  e_land(e) {
    const y = this.h(e.x, e.z) + (e.air ? 3.4 : 0),
      t = e.tid && this.ent(e.tid),
      m = t ? this.mid(e.tid) : { x: e.x, y: y + 0.4, z: e.z };
    if (!m) return;
    switch (e.proj) {
      case 'nyt':
      case 'nyt2':
        this.impact(t, m.x + rr(-0.1, 0.1), m.y + rr(-0.15, 0.15), m.z, e.proj === 'nyt' ? 0.7 : 1.2);
        if (R() < 0.4) this.snd('cink', m.x, m.z, 0.25, rr(0.85, 1.25));
        break;
      case 'granat':
        this.boom(e.x, y, e.z, 1.35);
        this.snd('vybuch', e.x, e.z, 0.95, rr(0.92, 1.06));
        break;
      case 'bomba':
        this.boom(e.x, y, e.z, 1.25);
        this.snd('vybuch', e.x, e.z, 0.8, rr(1, 1.15));
        break;
      case 'lava': {
        this.boom(e.x, y, e.z, 1.35, { hot: 1 });
        for (let i = 0; i < 12; i++) {
          const a = R() * TAU;
          this.P.add(
            e.x,
            y + 0.2,
            e.z,
            Math.sin(a) * 3,
            rr(2, 5),
            Math.cos(a) * 3,
            rr(0.6, 1),
            0.1,
            0.06,
            [6, 1.8, 0.22],
            1,
            0,
            { g: 10 }
          );
        }
        this.v.terrain.decal(e.x, e.z, 1.7, [0.7, 0, 0, 1]);
        this.snd('lavadopad', e.x, e.z, 0.85);
        break;
      }
      case 'osten':
        this.impact(t, m.x, m.y, m.z, 0.8);
        break;
      case 'bublina':
        this.flash(e.x, y + 0.3, e.z, 1.2, dim(AQUA, 2), 0.09);
        this.light(e.x, e.z, 4.5, AQUA, 0.22, 0.9);
        this.wave(e.x, y, e.z, 2.2, AQUA, 0.3, 0.6);
        this.splash(e.x, y + 0.2, e.z, 18, 5, VODA, 0.12);
        this.spray(e.x, y + 0.2, e.z, 1.1, [0.42, 0.46, 0.48], 0.6);
        this.dirt(e.x, y, e.z, 7, 3.4);
        this.ring(e.x, e.z, 5, 0.7);
        this.snd('bublina', e.x, e.z, 0.8, rr(0.92, 1.08));
        break;
      case 'kapka':
        this.splash(m.x, m.y, m.z, 9, 3, VODA, 0.09);
        this.spray(m.x, m.y, m.z, 0.4, [0.3, 0.34, 0.36], 0.4);
        this.light(m.x, m.z, 1.8, AQUA, 0.12, 0.4);
        break;
      case 'zpev':
        this.wave(e.x, y, e.z, 3.2, TEAL, 0.55, 0.8);
        this.light(e.x, e.z, 5.5, TEAL, 0.4, 0.8);
        this.ring(e.x, e.z, 10, 1.3);
        this.dirt(e.x, y, e.z, 10, 4);
        this.splash(e.x, y + 0.2, e.z, 10, 4, VODA, 0.09);
        this.snd('zpevdopad', e.x, e.z, 0.8);
        this.v.shakeAt(e.x, e.z, 0.07);
        break;
    }
  }
  e_atk({ type: t, x, z }) {
    if (t === 'pistolnice') this.snd('natah', x, z, 0.3);
    else if (t === 'kanon') this.snd('kanonnab', x, z, 0.6);
    else if (t === 'tenor') this.snd('cepel', x, z, 0.4, rr(0.92, 1.12));
    else if (t === 'zelva') this.snd('chnap', x, z, 0.5);
    else if (t === 'beran') this.snd('pist', x, z, 0.5);
  }
  e_hit(e) {
    const t = this.ent(e.tid),
      y = this.h(e.x, e.z) + (t?.def?.air ? 3.4 : 0.45),
      big = e.type === 'zelva' || e.type === 'beran';
    this.impact(t, e.x, y, e.z, big ? 2.2 : 1);
    if (e.type === 'tenor') {
      this.flash(e.x, y, e.z, 0.4, ARC, 0.09);
      this.snd('sklo', e.x, e.z, 0.35, rr(0.9, 1.2));
    } else if (e.type === 'hejno') this.snd('kous', e.x, e.z, 0.28, rr(0.9, 1.2));
    else if (big) {
      this.dust(e.x, e.z, 5, 0.7);
      this.snd('uder', e.x, e.z, 0.7, rr(0.9, 1.1));
    }
  }
  e_charge(e) {
    this.dust(e.x, e.z, 10, 0.9);
    this.snd('rozbeh', e.x, e.z, 0.8);
    const u = this.ent(e.id);
    if (u) this.v.st(u).chgT = this.v.W.t;
  }
  e_ram(e) {
    const y = this.h(e.x, e.z);
    this.sparks(e.x, y + 0.5, e.z, 26, 8);
    this.flash(e.x, y + 0.5, e.z, 0.8, HOT, 0.07);
    this.ring(e.x, e.z, 8, 0.9);
    this.dirt(e.x, y, e.z, 8, 3);
    this.light(e.x, e.z, 3, FIRE, 0.15, 0.6);
    this.snd('naraz', e.x, e.z, 1, rr(0.95, 1.05));
    this.v.shakeAt(e.x, e.z, 0.09);
  }
  e_flame(e) {
    for (let g = 0; g < 2; g++) {
      const m = this.gun(e.id, g);
      if (!m) continue;
      for (let i = 0; i < 7; i++) {
        const a = e.a + rr(-0.24, 0.24),
          s = rr(5, 8);
        this.P.add(
          m.x,
          m.y,
          m.z,
          Math.sin(a) * s,
          rr(-0.5, 0.6),
          Math.cos(a) * s,
          rr(0.34, 0.56),
          0.13,
          rr(0.5, 0.78),
          [9, 3, 0.5],
          0.85,
          8,
          { d: 2.2, wait: i * 0.035, g: -1.2, spin: rr(-1.5, 1.5) }
        );
      }
      this.muzzle(m.x, m.y, m.z, Math.sin(e.a), Math.cos(e.a), 0.6, dim(FIRE, 1.6), 0);
    }
    const x = e.x + Math.sin(e.a) * 1.9,
      z = e.z + Math.cos(e.a) * 1.9;
    this.light(x, z, 4.4, FIRE, 0.4, 1);
    if (R() < 0.5) this.v.terrain.decal(x + rr(-0.4, 0.4), z + rr(-0.4, 0.4), 0.8, [0.18, 0, 0, 0.12]);
    this.snd('plamen', e.x, e.z, 0.5, rr(0.92, 1.08));
  }
  e_slash(e) {
    const y = this.h(e.x, e.z) + 0.55,
      c = Math.cos(e.a),
      s = Math.sin(e.a);
    for (let i = 0; i < 3; i++) {
      const o = (i - 1) * 0.16;
      this.B.add(
        { x: e.x + c * o, y: y + o * 0.4, z: e.z - s * o },
        { x: e.x + s * e.len + c * o, y: y + 0.1, z: e.z + c * e.len - s * o },
        0.06,
        i === 1 ? ARC : VIOLET,
        0.18,
        0,
        0.9
      );
    }
    this.light(e.x + s * 1.6, e.z + c * 1.6, 2.6, ARC, 0.16, 0.4);
    this.snd('fuga', e.x, e.z, 0.45, rr(0.92, 1.12));
  }
  e_beam(e) {
    const a = this.gun(e.id),
      t = this.mid(e.tid);
    if (!a || !t) return;
    const s = e.type === 'sopran',
      id = e.id,
      tid = e.tid;
    this.B.add(
      () => this.gun(id),
      () => this.mid(tid),
      s ? 0.06 : 0.045,
      s ? ARC : [1.5, 2.1, 2.7],
      0.2
    );
    this.impact(this.ent(tid), t.x, t.y, t.z, 0.8);
    this.flash(t.x, t.y, t.z, 0.42, s ? ARC : AQUA, 0.12);
    this.sparks(t.x, t.y, t.z, 3, 3, dim(ARC, 1.5), 0.25);
    this.light(t.x, t.z, 2.4, ARC, 0.16, 0.45);
    if (e.rid) {
      const r = this.mid(e.rid);
      if (r) {
        this.B.add(t, r, 0.045, VIOLET, 0.22);
        this.flash(r.x, r.y, r.z, 0.28, VIOLET, 0.12);
      }
    }
    this.snd(s ? 'sopran' : 'flazolet', a.x, a.z, 0.42, [1, 1.122, 1.26, 1.498][Math.floor(R() * 4)]);
  }
  e_multi(e) {
    const u = this.ent(e.id),
      eid = e.id;
    if (e.type === 'sasanka') {
      for (const id of e.ids) {
        const a = this.gun(eid),
          t = this.mid(id);
        if (!a || !t) continue;
        this.B.add(a, () => this.mid(id), 0.1, [0.16, 0.07, 0.09], 0.26, 3);
        this.impact(this.ent(id), t.x, t.y, t.z, 1);
        this.flash(t.x, t.y, t.z, 0.3, TEAL, 0.1);
      }
      if (u) this.snd('chapadlo', u.x, u.z, 0.5, rr(0.92, 1.1));
      return;
    }
    e.ids.forEach((id, i) => {
      const a = this.gun(eid, i),
        t = this.mid(id);
      if (!a || !t) return;
      this.B.add(
        () => this.gun(eid, i),
        () => this.mid(id),
        0.09,
        i % 2 ? ARC : [2.3, 1.9, 2.6],
        0.3
      );
      this.impact(this.ent(id), t.x, t.y, t.z, 1.3);
      this.flash(t.x, t.y, t.z, 0.6, ARC, 0.14);
      this.light(t.x, t.z, 3.4, ARC, 0.22, 0.6);
    });
    if (u) this.snd('requiem', u.x, u.z, 0.75, [1, 1.189, 0.891, 1.335][Math.floor(R() * 4)]);
  }
  e_ramp(e) {
    const u = this.ent(e.id),
      id = e.id,
      tid = e.tid,
      t = this.mid(tid);
    if (!u) return;
    this.B.add(
      () => this.gun(id),
      () => this.mid(tid),
      0.04 + e.k * 0.1,
      [2.4 + e.k * 1.8, 1.9 + e.k * 1.2, 2.6],
      0.42,
      0,
      0.55 + e.k * 0.45
    );
    if (t) {
      this.impact(this.ent(tid), t.x, t.y, t.z, 0.4 + e.k);
      this.light(t.x, t.z, 2 + e.k * 2, ARC, 0.4, 0.3 + e.k * 0.5);
    }
    this.snd('cocka', u.x, u.z, 0.2 + e.k * 0.25, 0.8 + e.k * 0.6);
  }
  e_canon(e) {
    const m = this.gun(e.id) || { x: e.x, y: this.h(e.x, e.z) + 0.9, z: e.z },
      b = { x: e.x + e.sx * e.len, y: this.h(e.x + e.sx * e.len, e.z + e.sz * e.len) + 0.7, z: e.z + e.sz * e.len },
      k = 1 + e.n * 0.55;
    this.B.add(m, b, 0.12 * k, [ARC, VIOLET, WHITE][e.n], 0.34 + e.n * 0.08);
    this.B.add(m, b, 0.36 * k, [0.3, 0.24, 0.5], 0.3, 2, 0.8);
    for (let i = 1; i < 6; i++) {
      const q = i / 5,
        x = m.x + (b.x - m.x) * q,
        z = m.z + (b.z - m.z) * q;
      this.light(x, z, 2.6 * k, ARC, 0.26, 0.5);
      this.P.add(x, m.y, z, rr(-1, 1), rr(0, 1.5), rr(-1, 1), 0.6, 0.05, 0.02, ARC, 1, 2, { d: 1 });
      if (i > 1) this.dust(x, z, 2, 0.5);
    }
    this.flash(m.x, m.y, m.z, 0.8 * k, ARC, 0.12);
    this.snd('kanon', e.x, e.z, 0.6 + e.n * 0.15, [1, 1.26, 1.5][e.n]);
  }
  /** Úder do ložiska: odštěpky rudy, prach a jiskra od krumpáče. */
  e_chip(e) {
    const y = this.h(e.x, e.z) + 0.5;
    for (let i = 0; i < 5; i++) {
      const a = R() * TAU,
        q = rr(0.6, 2);
      this.P.add(
        e.x,
        y,
        e.z,
        Math.sin(a) * q,
        rr(1, 2.4),
        Math.cos(a) * q,
        rr(0.5, 0.9),
        rr(0.03, 0.08),
        0.04,
        RUDA,
        1,
        10,
        { g: 10, spin: rr(-9, 9) }
      );
    }
    this.P.add(e.x, y - 0.1, e.z, 0, 0.3, 0, 1, 0.16, 0.5, dim(DUST, 0.8), 0.3, 9, { d: 1 });
    if (R() < 0.6) this.sparks(e.x, y, e.z, 3, 2.6, HOT, 0.25);
    if (this.v.near(e.x, e.z, 22)) this.snd('krumpac', e.x, e.z, 0.22, rr(0.9, 1.15));
  }
  e_scrap(e) {
    const u = this.gun(e.id),
      y = this.h(e.x, e.z);
    if (u)
      for (let i = 0; i < 4; i++) {
        const l = 0.55;
        this.P.add(
          e.x + rr(-0.4, 0.4),
          y + 0.1,
          e.z + rr(-0.4, 0.4),
          (u.x - e.x) / l,
          (u.y - y) / l + 2,
          (u.z - e.z) / l,
          l,
          0.09,
          0.05,
          PLECH,
          1,
          4,
          { g: 7, spin: 12 }
        );
      }
    this.snd('srot', e.x, e.z, 0.3, rr(0.9, 1.1));
  }
  e_placed(e) {
    this.v.flora.clear(Math.floor(e.x - 2.5), Math.floor(e.z - 2.5), 5, 5);
    this.dust(e.x, e.z, 14, 1.6);
    const f = this.ent(e.id)?.def.f,
      y = this.h(e.x, e.z);
    this.snd(f === 'priliv' ? 'zasad' : f === 'chor' ? 'zaloz' : 'polozit', e.x, e.z, 0.7);
    if (f === 'priliv') this.splash(e.x, y, e.z, 14, 3, VODA);
    if (f === 'chor') this.shards(e.x, y + 0.2, e.z, 14, 3);
  }
  e_built(e) {
    const b = this.ent(e.id),
      y = this.h(e.x, e.z),
      f = b?.def.f,
      c = f === 'hut' ? FIRE : f === 'priliv' ? TEAL : ARC;
    if (!b) return;
    this.light(e.x, e.z, b.def.size * 1.8, c, 0.8, 0.8);
    this.ring(e.x, e.z, 10, b.def.size * 0.42);
    if (f === 'hut') {
      this.smoke(e.x, y + 1, e.z, 9, 1.3, STEAM, 2.2, 1.2, 0.45);
      this.sparks(e.x, y + 1, e.z, 28, 6);
    } else if (f === 'priliv') {
      this.splash(e.x, y + 1, e.z, 26, 5, VODA);
      this.spray(e.x, y + 0.8, e.z, 1.6, [0.35, 0.4, 0.42], 0.6);
    } else this.shards(e.x, y + 1.5, e.z, 26, 4);
    this.snd('hotovo_' + f, e.x, e.z, 0.8);
  }
  e_unit(e) {
    const y = this.h(e.x, e.z),
      f = this.ent(e.id)?.def.f;
    if (f === 'hut') this.smoke(e.x, y + 0.3, e.z, 4, 0.5, STEAM, 1.1, 0.9, 0.45);
    else if (f === 'priliv') {
      this.splash(e.x, y + 0.2, e.z, 9, 2.6, VODA);
      this.spray(e.x, y + 0.2, e.z, 0.6, [0.3, 0.34, 0.36], 0.5);
    } else {
      this.shards(e.x, y + 0.3, e.z, 8, 2.2, SKLO, 0.08);
      this.flash(e.x, y + 0.4, e.z, 0.8, ARC, 0.16);
    }
  }
  e_research(e) {
    const y = this.h(e.x, e.z) + 2;
    this.light(e.x, e.z, 5, AMBER, 0.9, 0.8);
    this.sparks(e.x, y, e.z, 30, 4.5, HOT, 0.9);
    this.smoke(e.x, y, e.z, 5, 0.8, STEAM, 1.6, 1.2, 0.4);
  }
  e_cancel(e) {
    this.dust(e.x, e.z, 16, 1.8);
    this.dirt(e.x, this.h(e.x, e.z), e.z, 10, 3);
    this.snd('zrusit', e.x, e.z, 0.6);
  }
  e_cast(e) {
    const y = this.h(e.x, e.z),
      P = this.P,
      id = e.id,
      tid = e.tid;
    switch (e.a) {
      case 'pritahnout':
        for (let i = 0; i < 3; i++)
          this.B.add(
            () => this.gun(id),
            () => this.mid(tid),
            0.07,
            [0.7, 1.4, 3.2],
            0.5,
            1
          );
        this.light(e.x, e.z, 3, [0.4, 1, 2.6], 0.4, 0.8);
        this.snd('magnet', e.ux, e.uz, 0.95);
        break;
      case 'vabeni':
        this.B.add(
          () => this.gun(id),
          () => this.mid(tid),
          0.32,
          [0.9, 0.7, 1.4],
          1.6,
          2,
          0.8
        );
        this.snd('vabeni', e.ux, e.uz, 0.95);
        break;
      case 'mlha':
        for (let i = 0; i < 26; i++) {
          const a = R() * TAU,
            r = Math.sqrt(R()) * 3.4;
          P.add(
            e.x + Math.sin(a) * r,
            y + rr(0.15, 0.7),
            e.z + Math.cos(a) * r,
            rr(-0.15, 0.15),
            0.03,
            rr(-0.15, 0.15),
            rr(8, 10.5),
            1.2,
            rr(1.9, 2.7),
            [0.5, 0.56, 0.58],
            0.42,
            i % 2 ? 1 : 9,
            { d: 0.6, spin: rr(-0.15, 0.15) }
          );
        }
        this.snd('mlha', e.x, e.z, 0.9);
        break;
      case 'ticho':
        this.wave(e.x, y, e.z, 3.3, [0.7, 0.8, 1.6], 0.7);
        this.ring(e.x, e.z, 12, 1);
        this.light(e.x, e.z, 5, VIOLET, 0.7, 0.6);
        this.snd('ticho', e.x, e.z, 0.95);
        break;
      case 'souzvuk':
        this.wave(e.x, y, e.z, 4.6, ARC, 0.8, 0.7);
        for (let i = 0; i < 34; i++) {
          const a = R() * TAU,
            r = Math.sqrt(R()) * 4.4;
          P.add(
            e.x + Math.sin(a) * r,
            y + 0.1,
            e.z + Math.cos(a) * r,
            0,
            rr(1.4, 2.8),
            0,
            rr(0.7, 1.3),
            0.05,
            0.02,
            i % 2 ? ARC : WHITE,
            1,
            0
          );
        }
        this.light(e.x, e.z, 7, ARC, 0.9, 0.9);
        this.snd('souzvuk', e.x, e.z, 1);
        break;
      case 'zpev':
        for (let i = 0; i < 3; i++)
          P.add(e.x, y + 0.2, e.z, 0, 0, 0, 1.1, 0.8, 7, dim(TEAL, 0.6), 0.7, 3, { wait: i * 0.18 });
        this.ring(e.x, e.z, 16, 1.8);
        this.dirt(e.x, y, e.z, 22, 5);
        this.light(e.x, e.z, 11, TEAL, 1.2, 1);
        this.snd('zpevhlubin', e.x, e.z, 0.85);
        this.v.shakeAt(e.x, e.z, 0.22);
        break;
      case 'odpich': {
        const a = Math.atan2(e.x - e.ux, e.z - e.uz),
          sx = Math.sin(a),
          sz = Math.cos(a),
          gy = this.h(e.ux, e.uz) + 1.6;
        for (let i = 0; i < 60; i++) {
          const s = rr(4, 11),
            q = a + rr(-0.2, 0.2);
          P.add(
            e.ux + sx * 1.6,
            gy,
            e.uz + sz * 1.6,
            Math.sin(q) * s,
            rr(0, 1.5),
            Math.cos(q) * s,
            rr(0.5, 1),
            0.16,
            0.28,
            [7, 2.1, 0.28],
            1,
            0,
            { g: 6, wait: i * 0.008 }
          );
        }
        for (let i = 1; i < 7; i++) {
          const x = e.ux + sx * (0.6 + i * 1.1),
            z = e.uz + sz * (0.6 + i * 1.1);
          this.v.terrain.decal(x, z, 1.5, [0.8, 0, 0.3, 1]);
          this.flames(x, this.h(x, z), z, 2, 0.7);
          this.smoke(x, this.h(x, z) + 0.4, z, 1, 0.8, SMOKE, 2, 1.4, 0.5);
        }
        this.light(e.ux + sx * 4, e.uz + sz * 4, 8, FIRE, 1.4, 1.3);
        this.snd('odpich', e.ux, e.uz, 1.2);
        this.v.shakeAt(e.ux, e.uz, 0.14);
        break;
      }
      case 'finale':
        this.snd('finale', e.ux, e.uz, 0.75);
        this.light(e.ux, e.uz, 8, WHITE, 1, 0.8);
        break;
    }
  }
  e_death(e) {
    this.v.die(e);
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
      } else if (z.t === 'mist') v.O.ring(z.x, z.z, z.r, 0.08, [0.3, 0.6, 0.6], 0.25, 2);
    }
  }
}

// Efekty boje: výstřely, dopady, zásahy, plameny, paprsky. Události chodí ze simulace.
import { R, rr, TAU, FIRE, HOT, WHITE, TEAL, AQUA, ARC, VIOLET, STEAM, VODA, dim } from './fx_barvy.js';
import { ZVIRATA } from '../data/zver.js';

/** Metody třídy FX (this = efekty). */
export const FxBoj = {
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
  },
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
  },
  e_atk({ type: t, x, z }) {
    if (t === 'pistolnice') this.snd('natah', x, z, 0.3);
    else if (t === 'kanon') this.snd('kanonnab', x, z, 0.6);
    else if (t === 'tenor') this.snd('cepel', x, z, 0.4, rr(0.92, 1.12));
    else if (t === 'zelva') this.snd('chnap', x, z, 0.5);
    else if (t === 'beran') this.snd('pist', x, z, 0.5);
    else if (t === 'eunice') {
      // vyrazí z nory a rozhází hlínu
      this.snd('nora', x, z, 0.8, rr(0.92, 1.08));
      this.dirt(x, this.h(x, z), z, 9, 3.2);
      this.dust(x, z, 5, 0.7);
    }
  },
  e_hit(e) {
    const t = this.ent(e.tid),
      y = this.h(e.x, e.z) + (t?.def?.air ? 3.4 : 0.45),
      dravec = !!ZVIRATA[e.type],
      big = e.type === 'zelva' || e.type === 'beran' || dravec;
    this.impact(t, e.x, y, e.z, big ? 2.2 : 1);
    if (e.type === 'tenor') {
      this.flash(e.x, y, e.z, 0.4, ARC, 0.09);
      this.snd('sklo', e.x, e.z, 0.35, rr(0.9, 1.2));
    } else if (e.type === 'hejno') this.snd('kous', e.x, e.z, 0.28, rr(0.9, 1.2));
    else if (e.type === 'strazce') {
      this.dust(e.x, e.z, 12, 1.4);
      this.dirt(e.x, y, e.z, 12, 4);
      this.v.shakeAt(e.x, e.z, 0.08);
      this.snd('strazce_utok', e.x, e.z, 0.9, rr(0.92, 1.08));
    } else if (big) {
      this.dust(e.x, e.z, 5, 0.7);
      if (dravec) this.snd('dravec_utok', e.x, e.z, 0.7, rr(0.9, 1.1));
      else this.snd('uder', e.x, e.z, 0.7, rr(0.9, 1.1));
    }
  },
  e_charge(e) {
    this.dust(e.x, e.z, 10, 0.9);
    this.snd('rozbeh', e.x, e.z, 0.8);
    const u = this.ent(e.id);
    if (u) this.v.st(u).chgT = this.v.W.t;
  },
  e_ram(e) {
    const y = this.h(e.x, e.z);
    this.sparks(e.x, y + 0.5, e.z, 26, 8);
    this.flash(e.x, y + 0.5, e.z, 0.8, HOT, 0.07);
    this.ring(e.x, e.z, 8, 0.9);
    this.dirt(e.x, y, e.z, 8, 3);
    this.light(e.x, e.z, 3, FIRE, 0.15, 0.6);
    this.snd('naraz', e.x, e.z, 1, rr(0.95, 1.05));
    this.v.shakeAt(e.x, e.z, 0.09);
  },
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
  },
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
  },
  /** Solenoid: elektrický oblouk, který sráží letouny. */
  oblouk(e, a, t) {
    for (let i = 0; i < 3; i++)
      this.B.add(
        () => this.gun(e.id),
        () => this.mid(e.tid),
        0.05 + i * 0.02,
        [0.8, 1.5, 3.4],
        0.16 + i * 0.05,
        1
      );
    this.flash(a.x, a.y, a.z, 0.7, [1, 1.9, 4], 0.12);
    this.flash(t.x, t.y, t.z, 0.9, [1, 1.9, 4], 0.14);
    this.sparks(t.x, t.y, t.z, 9, 4, [1.6, 2.6, 5], 0.4);
    this.light(a.x, a.z, 4, [0.6, 1.2, 2.8], 0.2, 0.8);
    this.snd('oblouk', a.x, a.z, 0.6, rr(0.9, 1.15));
  },
  e_beam(e) {
    const a = this.gun(e.id),
      t = this.mid(e.tid);
    if (!a || !t) return;
    if (e.type === 'magnet') return this.oblouk(e, a, t);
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
  },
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
  },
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
  },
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
  },
};

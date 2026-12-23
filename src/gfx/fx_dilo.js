// Efekty práce a schopností: těžba, stavba, výcvik, kouzla, smrt. Události chodí ze simulace.
import {
  R,
  rr,
  TAU,
  FIRE,
  HOT,
  WHITE,
  TEAL,
  ARC,
  VIOLET,
  AMBER,
  SMOKE,
  STEAM,
  VODA,
  SKLO,
  PLECH,
  RUDA,
  IRID,
  DUST,
  dim,
} from './fx_barvy.js';

/** Metody třídy FX (this = efekty). */
export const FxDilo = {
  /** Úder do ložiska: úlomky krystalů, prach a jiskra od krumpáče. */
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
        4,
        { g: 10, spin: rr(-9, 9) }
      );
    }
    this.P.add(e.x, y, e.z, 0, 0, 0, 0.3, 0.3, 0.75, IRID, 0.5, 0);
    this.P.add(e.x, y - 0.1, e.z, 0, 0.3, 0, 1, 0.16, 0.5, dim(DUST, 0.8), 0.3, 9, { d: 1 });
    if (R() < 0.6) this.sparks(e.x, y, e.z, 3, 2.6, IRID, 0.25);
    if (this.v.near(e.x, e.z, 22)) this.snd('krumpac', e.x, e.z, 0.22, rr(0.9, 1.15));
  },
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
  },
  e_placed(e) {
    this.v.flora.clear(Math.floor(e.x - 2.5), Math.floor(e.z - 2.5), 5, 5);
    this.dust(e.x, e.z, 14, 1.6);
    const f = this.ent(e.id)?.def.f,
      y = this.h(e.x, e.z);
    this.snd(f === 'priliv' ? 'zasad' : f === 'chor' ? 'zaloz' : 'polozit', e.x, e.z, 0.7);
    if (f === 'priliv') this.splash(e.x, y, e.z, 14, 3, VODA);
    if (f === 'chor') this.shards(e.x, y + 0.2, e.z, 14, 3);
  },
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
  },
  /** Nástup a výsadek: Molot rampou, Benthos vzduchem z kápě, Pluton sloupem pole pod krychlí. */
  paluba(e, c, dolu) {
    const y = this.h(e.x, e.z),
      f = c.def.f;
    if (f === 'hut') {
      this.dust(e.x, e.z, dolu ? 7 : 4, 1.1);
      this.snd(dolu ? 'cvak' : 'servo', e.x, e.z, 0.5, dolu ? 0.7 : 0.9);
    } else if (f === 'priliv') {
      this.spray(e.x, y + 0.7, e.z, 0.9, [0.3, 0.36, 0.38], 0.45);
      this.dust(e.x, e.z, 4, 0.9);
      this.snd('bublina', e.x, e.z, 0.5, rr(0.9, 1.1));
    } else {
      const H = this.mid(c.id) || { x: c.x, y: y + 1.6, z: c.z };
      this.B.add({ x: e.x, y: y + 0.05, z: e.z }, { x: e.x, y: H.y, z: e.z }, dolu ? 0.24 : 0.16, ARC, 0.32);
      this.wave(e.x, y + 0.08, e.z, 1.1, ARC, 0.4, 0.5);
      this.light(e.x, e.z, 2.6, ARC, 0.35, 0.5);
      this.snd(dolu ? 'pole_dolu' : 'pole_nahoru', e.x, e.z, 0.45, rr(0.95, 1.05));
    }
  },
  /** Pěší stroj zmizí ve vratech bunkru, nebo z nich vyjde. */
  e_nastup(e) {
    const c = this.v.W.get(e.b);
    if (c?.def.naklad) return this.paluba(e, c, false);
    this.dust(e.x, e.z, 5, 1.7);
    this.snd('servo', e.x, e.z, 0.5, rr(0.85, 0.95));
    this.snd('cvak', e.x, e.z, 0.6, 0.8);
  },
  e_vystup(e) {
    const c = this.v.W.ents.get(e.b);
    if (c?.def.naklad) return this.paluba(e, c, true);
    this.dust(e.x, e.z, 6, 0.7);
    this.snd('servo', e.x, e.z, 0.4, rr(1, 1.1));
  },
  /** Radar: pípnutí slyší i soupeř, který na místo vidí. Majiteli ho pustí sešna, ať je kamera kdekoli. */
  e_sken(e, W) {
    if (W.players[e.owner].team !== this.v.team) this.snd('ui_radar', e.x, e.z, 0.7);
    this.light(e.x, e.z, e.r, AMBER, 0.8, 0.7);
    const b = this.ent(e.id);
    if (b) this.flash(b.x + 1.02, this.h(b.x, b.z) + 2.1, b.z - 1.02, 1.1, AMBER, 0.5);
  },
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
  },
  e_research(e, W) {
    const y = this.h(e.x, e.z) + 2;
    // vlna vylepšení projde od stavby přes všechny vlastní jednotky
    if (W.players[e.owner].team === this.v.team || this.v.all)
      for (const u of W.units) {
        if (u.owner !== e.owner || u.dead || !this.v.near(u.x, u.z, 2)) continue;
        const wait = Math.min(1.6, Math.hypot(u.x - e.x, u.z - e.z) * 0.045),
          p = this.v.pos(u),
          c = { hut: AMBER, priliv: TEAL, chor: ARC }[u.def.f];
        this.P.add(p.x, p.y + 0.12, p.z, 0, 0, 0, 0.7, u.r * 0.6, u.r * 2.6, c, 0.8, 3, { wait });
        this.P.add(p.x, p.y + p.h * 0.5, p.z, 0, 0.6, 0, 0.5, u.r * 1.6, u.r * 0.6, c, 0.5, 0, { wait });
      }
    this.light(e.x, e.z, 5, AMBER, 0.9, 0.8);
    this.sparks(e.x, y, e.z, 30, 4.5, HOT, 0.9);
    this.smoke(e.x, y, e.z, 5, 0.8, STEAM, 1.6, 1.2, 0.4);
  },
  e_cancel(e) {
    this.dust(e.x, e.z, 16, 1.8);
    this.dirt(e.x, this.h(e.x, e.z), e.z, 10, 3);
    this.snd('zrusit', e.x, e.z, 0.6);
  },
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
  },
  e_death(e) {
    this.v.die(e);
  },
};

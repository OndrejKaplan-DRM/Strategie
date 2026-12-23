// Kreslení jedné stavby: růst podle národa, komíny, pára, světla, poškození a ukazatele.
import { MODELS } from './models/index.js';
import { PAL } from './fx.js';
import { TEAM_RGB } from './barvy.js';
import { TAU, clamp, sat, smooth } from '../core/math.js';
import { weaponRange } from '../sim/combat.js';

/** Metody třídy View (this = pohled). */
export const KresliStavbu = {
  drawBuilding(b, dt, t) {
    if (b.dead) return;
    const W = this.W,
      mine = W.players[b.owner].team === this.team,
      sees = mine || this.all || W.fog.sees(this.team, b);
    if (sees && !mine) this.ghosts.set(b.id, { type: b.type });
    if (!sees && !this.ghosts.has(b.id)) return;
    const s = this.st(b),
      d = b.def;
    if (!this.near(b.x, b.z, d.size)) return;
    if (s.gy === undefined || !s.init) {
      s.gy = W.map.heightAt(b.x, b.z);
      s.init = true;
      if (!b.ready) this.ground(b);
    }
    s.frame = this.fr;
    s.x = b.x;
    s.z = b.z;
    s.alt = 0;
    s.H = d.h * 0.8;
    const a = s.anim,
      live = sees;
    s.T += dt * (live && b.ready && b.mute <= 0 ? 1 : 0.15);
    a.T = s.T + b.seed * 20;
    const pr = b.queue.length > 0 && !b.block && live ? 1 : 0;
    a.prod = b.ready ? pr : 0;
    a.aim = b.aim;
    a.lock = b.tgt ? 1 : 0;
    const dur = d.w ? clamp(d.w.cd * 0.92, 0.3, 1) : 1,
      k = (t - b.atkT) / dur;
    a.k = k >= 0 && k < 1 ? k : -1;
    if (k >= 0 && k < 0.05 && !s.sw) {
      s.alt2 = !s.alt2;
      s.sw = true;
    } else if (k > 0.2) s.sw = false;
    a.alt = s.alt2 ? 1 : 0;
    b.alt = s.alt2;
    // kontrolky posádky vidí jen vlastní tým, soupeř počet nepozná
    a.uv = b.uv && mine ? b.uv.length : 0;
    const V = {
      type: b.type,
      strana: this.strana(b),
      x: b.x,
      y: s.gy,
      z: b.z,
      yaw: 0,
      team: TEAM_RGB[W.players[b.owner].color],
      // při umisťování nové stavby se vlastní stavby jemně rozsvítí, ať je vidět, co kde stojí
      flash:
        Math.max(0, 1 - (t - b.hurtT) * 8) * 0.16 +
        (this.place && b.owner === this.me ? 0.13 + 0.07 * Math.sin(this.time * 4) : 0),
      wave: this.time * 1.7 + b.seed * 9,
      anim: a,
      glow: b.mute > 0 ? 0.1 : b.uv && !(mine && b.uv.length) ? 0.32 : 1,
      post: (P, o) => {
        s.off = o;
      },
    };
    if (!b.ready) this.rozestavena(b, s, V, live && Math.random() < dt * 5, t);
    this.batch.add(V);
    this.ao.add(b.x, b.z, d.size * 0.66, d.size * 0.66, 0, 0.7 * (b.ready ? 1 : 0.3 + 0.7 * b.prog), 1);
    if (b.ready && live) {
      this.svetlaStavby(b, mine);
      if (this.near(b.x, b.z, 1)) this.ovzdusiStavby(b, s, a, dt);
      this.poskozeniStavby(b, s, dt);
    }
    this.znackyStavby(b, s, t, live, mine);
  },
  /** Lešení, růst a krystalizace podle národa; jiskra = přidat teď částici. */
  rozestavena(b, s, V, jiskra, t) {
    const d = b.def,
      p = b.prog;
    if (d.f === 'hut') {
      V.cut = 1;
      V.prog = 0.15 + p * (d.h + 0.6);
    } else if (d.f === 'priliv') {
      V.s = 0.3 + 0.7 * smooth(0, 1, p) + Math.sin(this.time * 3) * 0.012;
      V.cut = p < 0.25 ? 2 : 0;
      V.prog = 0.35 + p * 2.8;
      V.glow = 0.4 + p * 0.6;
    } else {
      V.cut = 3;
      V.prog = 0.05 + p * 0.97;
      V.glow = 0.5 + p * 0.5;
    }
    if (jiskra) {
      const q = Math.random() * TAU,
        r = d.size * 0.42,
        y = s.gy + p * d.h;
      if (d.f === 'hut') {
        if (b.builders || t - b.hurtT > 0)
          this.fx.sparks(b.x + Math.sin(q) * r, y, b.z + Math.cos(q) * r, 2, 2.4, PAL.HOT, 0.4);
      } else
        this.P.add(
          b.x + Math.sin(q) * r,
          s.gy + Math.random() * d.h,
          b.z + Math.cos(q) * r,
          0,
          0.8,
          0,
          1.1,
          0.04,
          0.015,
          d.f === 'chor' ? PAL.ARC : PAL.TEAL,
          1,
          0
        );
    }
  },
  /** Lampy na stavbě a světlo Daystaru. */
  svetlaStavby(b, mine) {
    const d = b.def,
      E = this.E;
    const lp = MODELS[b.type].lamp;
    if (lp) {
      const c = lp.length > 3 ? [lp[3], lp[4], lp[5]] : [1, 0.46, 0.13],
        f =
          b.mute > 0
            ? 0.1
            : d.f === 'hut'
              ? 0.86 + 0.14 * Math.sin(this.time * 11 + b.seed * 9) * Math.sin(this.time * 7.3)
              : 0.9 + 0.1 * Math.sin(this.time * 1.6 + b.seed * 9),
        q = 0.62 * f;
      E.lm.add(b.x + lp[0], b.z + 0.6, lp[2], c[0] * q, c[1] * q, c[2] * q);
    }
    if (d.light) {
      const q = this.time * 1.1,
        r = d.light;
      E.lm.add(b.x, b.z, r * 1.12, 0.42, 0.34, 0.26);
      for (const o of [0, Math.PI])
        for (let i = 1; i < 4; i++)
          E.lm.add(b.x + Math.sin(q + o) * i * 1.9, b.z + Math.cos(q + o) * i * 1.9, 1.2 + i * 0.75, 0.42, 0.36, 0.24);
      if (mine && !this.sel.has(b.id)) {
        const nt = 1 - this.W.light.at(b.x, b.z),
          al = this.place ? 0.4 : 0.13 * nt;
        if (al > 0.02) this.O.ring(b.x, b.z, r, 0.09, [1.3, 1, 0.7], al, 2);
      }
    }
  },
  /** Kouř z komínů, pára, víry, bubliny a jiskření hotové stavby. */
  ovzdusiStavby(b, s, a, dt) {
    const d = b.def;
    const sm = MODELS[b.type].smoke;
    if (sm)
      for (const [x, y, z, r] of sm)
        if (Math.random() < dt * (a.prod ? 10 : 6) * r) {
          // souvislá vlečka: hodně řídkých obláčků, které vítr rozfoukává
          const q = Math.random();
          this.P.add(
            b.x + x + (q - 0.5) * 0.12 * r,
            s.gy + y,
            b.z + z,
            0.42 + q * 0.2,
            1.25 + q * 0.5,
            0.12 + (q - 0.5) * 0.24,
            3 + q * 1.6,
            0.2 * r,
            (1.35 + q * 0.6) * r,
            PAL.SMOKE,
            a.prod ? 0.34 : 0.24,
            1,
            { d: 0.32, spin: (q - 0.5) * 0.9 }
          );
        }
    const pr = MODELS[b.type].para;
    if (pr) this.vent(b.x + pr[0], s.gy + pr[1], b.z + pr[2], dt, 0.55);
    const vi = MODELS[b.type].vir;
    if (vi && Math.random() < dt * 9) {
      const q = Math.random() * TAU,
        r = 0.35 + Math.random() * 0.5;
      this.P.add(
        b.x + vi[0] + Math.sin(q) * r,
        s.gy + vi[1],
        b.z + vi[2] + Math.cos(q) * r,
        Math.cos(q) * 1.6,
        0.7 + Math.random(),
        -Math.sin(q) * 1.6,
        0.6,
        0.05,
        0.03,
        PAL.VODA,
        0.9,
        5,
        { g: 7 }
      );
    }
    if (d.f === 'priliv' && Math.random() < dt * 1.2)
      this.P.add(
        b.x + (Math.random() - 0.5) * d.size * 0.7,
        s.gy + 0.6 + Math.random(),
        b.z + (Math.random() - 0.5) * d.size * 0.7,
        0.1,
        0.45,
        0,
        2.6,
        0.02,
        0.035,
        PAL.TEAL,
        0.8,
        0,
        { d: 0.1 }
      );
    if (d.f === 'chor' && Math.random() < dt * 1.4)
      this.P.add(
        b.x + (Math.random() - 0.5) * d.size * 0.8,
        s.gy + Math.random() * d.h,
        b.z + (Math.random() - 0.5) * d.size * 0.8,
        0,
        0.05,
        0,
        0.5,
        0.015,
        0.06,
        PAL.WHITE,
        0.7,
        0
      );
    if (d.well && a) {
      const l = 1 - this.W.light.at(b.x, b.z);
      if (Math.random() < dt * 4 * l)
        this.P.add(
          b.x + (Math.random() - 0.5) * 2.6,
          s.gy + 2.6,
          b.z + (Math.random() - 0.5) * 2.6,
          0,
          -0.6,
          0,
          1,
          0.035,
          0.025,
          PAL.VODA,
          0.9,
          5,
          { g: 3 }
        );
    }
  },
  /** Těžce poškozená stavba hoří, krvácí nebo jiskří. */
  poskozeniStavby(b, s, dt) {
    const d = b.def,
      hp = b.hp / b.hpMax;
    if (hp >= 0.62) return;
    const n = dt * (hp < 0.3 ? 26 : 8);
    if (Math.random() < n) {
      const i = Math.floor(Math.random() * (hp < 0.3 ? 4 : 2)),
        q = b.seed * 9 + i * 2.1,
        r = d.size * 0.27;
      const x = b.x + Math.sin(q) * r,
        z = b.z + Math.cos(q) * r,
        y = s.gy + d.h * 0.42;
      if (d.f === 'priliv') this.fx.splash(x, y, z, 2, 1.8, PAL.HEMO, 0.08);
      else if (d.f === 'chor') {
        if (Math.random() < 0.4) this.fx.sparks(x, y, z, 3, 3, PAL.ARC, 0.4);
      } else if (Math.random() < 0.55) this.fx.flames(x, y, z, 1, hp < 0.3 ? 1.25 : 0.9);
      if (Math.random() < (d.f === 'hut' ? 0.32 : 0.12))
        this.fx.smoke(x, y + 0.7, z, 1, 0.9, d.f === 'hut' ? PAL.SMOKE : PAL.DUST, 3, 1.7, 0.5);
    }
    this.E.lm.add(b.x, b.z, d.size, 0.4 * (1 - hp), 0.13 * (1 - hp), 0.03);
  },
  /** Kruh výběru, dostřel, světlo, místo srazu a ukazatel zdraví. */
  znackyStavby(b, s, t, live, mine) {
    const W = this.W,
      d = b.def,
      hp = b.hp / b.hpMax;
    const sel = this.sel.has(b.id),
      hv = this.hover === b.id;
    if (sel || hv) {
      const c = b.owner === this.me ? [0.35, 1.5, 0.45] : mine ? [0.4, 1, 1.5] : [1.7, 0.25, 0.12];
      this.O.ring(b.x, b.z, d.size * 0.62, 0.1, c, sel ? 0.85 : 0.35);
      if (sel && d.w) this.O.ring(b.x, b.z, weaponRange(W, b) + b.r, 0.08, [1.4, 0.7, 0.3], 0.4, 1);
      if (sel && d.light) this.O.ring(b.x, b.z, d.light, 0.12, [1.6, 1.2, 0.7], 0.5, 1);
      if (sel && b.rally && b.owner === this.me) {
        const r = b.rally,
          y = W.map.heightAt(r.x, r.z);
        this.O.ring(r.x, r.z, 0.45 + 0.08 * Math.sin(this.time * 5), 0.12, [0.35, 1.5, 0.45], 0.8);
        this.B.line(b.x, s.gy + 0.4, b.z, r.x, y + 0.15, r.z, 0.05, [0.3, 1.3, 0.4], 0.5, 0);
      }
    }
    if (
      this.barsAll !== 'none' &&
      live &&
      (sel ||
        hv ||
        !b.ready ||
        this.tech.k > 0.5 ||
        (hp < 0.999 && t - b.hurtT < 8) ||
        (b.leskMax && b.lesk < b.leskMax * 0.98 && t - b.hurtT < 8))
    )
      this.O.bar(
        b.x,
        s.gy + d.h + 0.5,
        b.z,
        34 + d.size * 13,
        sat(hp),
        b.leskMax ? sat(b.lesk / b.leskMax) : -1,
        b.ready ? -1 : b.prog,
        6
      );
  },
  /** Sloup páry; v chladu tmy sráží víc a je hustší. */
  vent(x, y, z, dt, k = 1) {
    const l = 1 - this.W.light.at(x, z);
    if (Math.random() < dt * (4.6 + l * 3))
      this.P.add(
        x + (Math.random() - 0.5) * 0.35 * k,
        y,
        z + (Math.random() - 0.5) * 0.35 * k,
        0.3,
        1.35,
        0.13,
        3.2,
        0.26 * k,
        1.25 * k,
        PAL.STEAM,
        0.17 + 0.07 * l,
        1,
        { d: 0.4, spin: (Math.random() - 0.5) * 0.8 }
      );
  },
};

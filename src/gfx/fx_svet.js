// Efekty zahalených míst a událostí: rozpad mlhy, výbuch pasti, let a dopad meteoritu, písečná bouře, nové schopnosti národů.
import { PAL, R, rr, TAU } from './fx_barvy.js';

const { FIRE, HOT, WHITE, TEAL, AQUA, ARC, VIOLET, AMBER, SMOKE, STEAM, DUST } = PAL;
const ZELEN = [0.5, 1.7, 0.5],
  JED = [0.34, 0.5, 0.05],
  KREV = [0.9, 0.12, 0.08];
/** Směr, odkud meteorit přilétá, a doba, po kterou je ho vidět. */
const LET = { x: -19, y: 30, z: -15, t: 1.9 };

/** Metody třídy FX (this = efekty). */
export const FxSvet = {
  e_misto(e) {
    const y = this.h(e.x, e.z),
      n = Math.round(e.r * 5);
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        r = Math.sqrt(R()) * e.r * 0.8,
        s = Math.sin(a),
        c = Math.cos(a);
      this.P.add(
        e.x + s * r,
        y + rr(0.2, 1.2),
        e.z + c * r,
        s * rr(1.2, 3.2),
        rr(0.1, 0.7),
        c * rr(1.2, 3.2),
        rr(1.4, 2.8),
        1.1,
        rr(2.2, 3.4),
        [0.5, 0.54, 0.6],
        0.3,
        i % 2 ? 1 : 9,
        { d: 1.1, spin: rr(-0.4, 0.4) }
      );
    }
    this.wave(e.x, y, e.z, e.r * 1.2, [0.5, 0.7, 1.1], 0.9, 0.5);
    this.light(e.x, e.z, e.r * 1.6, AQUA, 1.4, 0.6);
    this.snd('misto', e.x, e.z, 1);
    if (e.k === 'hnizdo') this.snd('strazce', e.x, e.z, 1.2);
  },
  /** Zvěř: houf se dal na útěk, zvíře přivyklo, vyvrhlo krystaly, dravec varuje. */
  e_splaseno(e) {
    this.dust(e.x, e.z, 7, 0.8);
    this.snd('houf', e.x, e.z, 0.75, rr(0.92, 1.12));
  },
  e_privyklo(e) {
    this.snd('krotke', e.x, e.z, 0.8, rr(0.92, 1.08));
  },
  e_dar(e, W) {
    if (W.players[e.owner]?.team !== this.v.team && !this.v.all) return;
    const y = this.h(e.x, e.z);
    this.sparks(e.x, y + 0.35, e.z, e.lov ? 12 : 6, 2.2, [3.2, 0.5, 0.25], 0.6);
    this.light(e.x, e.z, 2.2, [1, 0.2, 0.1], 0.5, 0.5);
    this.snd('dar', e.x, e.z, e.lov ? 0.6 : 0.4, rr(0.94, 1.08));
  },
  e_dravec(e) {
    this.snd('dravec', e.x, e.z, 1, e.t === 'macrocheira' ? 0.82 : rr(0.92, 1.05));
  },
  e_nalez(e, W) {
    if (W.players[e.owner]?.team !== this.v.team && !this.v.all) return;
    const y = this.h(e.x, e.z);
    this.light(e.x, e.z, 5, AMBER, 1.1, 0.9);
    this.sparks(e.x, y + 0.6, e.z, 26, 4, HOT, 0.9);
    this.snd('nalez', e.x, e.z, 1);
  },
  e_vybuch(e) {
    this.boom(e.x, this.h(e.x, e.z), e.z, e.r * 0.62, { shake: 0.4 });
    this.krater(e.x, e.z, e.r * 0.6);
    this.snd('vybuch_velky', e.x, e.z, 1);
  },
  /** Jizva po výbuchu: spálená zem a kameny vyházené dokola. */
  krater(x, z, r) {
    const { v } = this,
      m = v.W.map;
    v.terrain.decal(x, z, r * 1.7, [0.7, 0, 0.2, 0.2]);
    v.terrain.decal(x, z, r, [1, 0, 0.35, 1]);
    for (let i = 0; i < 12 + r * 5; i++) {
      const a = R() * TAU,
        d = r * rr(0.7, 1.7),
        X = x + Math.sin(a) * d,
        Z = z + Math.cos(a) * d;
      if (X < 1 || Z < 1 || X > m.w - 1 || Z > m.h - 1) continue;
      v.rocks.push({
        type: 'kamen' + (1 + ((R() * 4) | 0)),
        x: X,
        y: m.heightAt(X, Z) - 0.05,
        z: Z,
        yaw: R() * TAU,
        pitch: rr(-0.5, 0.5),
        roll: rr(-0.5, 0.5),
        s: 0.08 + R() * R() * 0.34,
        team: v.terrain.bio.skala.map((c) => c * 0.75),
        anim: null,
        r: 0.4,
      });
    }
  },
  e_dopad(e) {
    const y = this.h(e.x, e.z);
    this.boom(e.x, y, e.z, 3.1, { shake: 0.6 });
    this.fireball(e.x, y + 0.6, e.z, 14, 2.6, FIRE, 2.4, 2.2);
    this.dirt(e.x, y, e.z, 60, 12);
    this.dust(e.x, e.z, 34, 4.2);
    this.krater(e.x, e.z, 2.6);
    this.wave(e.x, y, e.z, 12, [1.6, 1.1, 0.7], 1.1);
    this.light(e.x, e.z, 22, HOT, 1.6, 2);
    for (let i = 0; i < 16; i++)
      this.smoke(e.x + rr(-1.6, 1.6), y + 0.4, e.z + rr(-1.6, 1.6), 1, 1.7, SMOKE, rr(4, 8), rr(1.4, 2.6), 0.5);
    this.v.shakeAt(e.x, e.z, 0.5);
    this.snd('dopad', e.x, e.z, 1.2);
  },
  e_lozisko(e, W) {
    const t = W.ents.get(e.id);
    if (!t) return;
    const y = this.h(t.x, t.z);
    this.flames(t.x, y + 0.2, t.z, 3, 0.5);
    this.smoke(t.x, y + 0.5, t.z, 3, 0.6, SMOKE, 5, 0.9, 0.4);
  },
  // ---- nové schopnosti národů ---------------------------------------------------------------------------------------
  /** Pluton: vše se nejdřív stáhne do středu, pak teprve přijde rána. */
  e_imploze(e) {
    const y = this.h(e.x, e.z) + 0.35;
    for (let i = 0; i < 30; i++) {
      const a = R() * TAU,
        d = e.r * rr(0.8, 1.35),
        s = Math.sin(a) * d,
        c = Math.cos(a) * d,
        t = rr(0.16, 0.3);
      this.P.add(e.x + s, y + rr(0, 0.9), e.z + c, -s / t, 0, -c / t, t, 0.09, 0.02, i % 3 ? ARC : WHITE, 1, 2);
    }
    this.P.add(e.x, y, e.z, 0, 0, 0, 0.34, e.r * 1.3, 0.2, VIOLET, 0.9, 7);
    this.flash(e.x, y, e.z, 1.7, WHITE, 0.2);
    this.dust(e.x, e.z, 7, e.r * 0.7);
    this.light(e.x, e.z, e.r * 3, ARC, 0.4, 1.3);
    this.snd('imploze', e.x, e.z, 0.8);
  },
  /** Benthos: tělo přešlo na život bez kyslíku a ještě chvíli bojuje. */
  e_anaer(e) {
    const y = this.h(e.x, e.z);
    this.splash(e.x, y + 0.4, e.z, 10, 2.8);
    this.wave(e.x, y, e.z, 1.5, KREV, 0.5, 0.8);
    this.light(e.x, e.z, 2.4, KREV, 0.6, 0.8);
    this.snd('anaer', e.x, e.z, 0.5, rr(0.9, 1.15));
  },
  /** Benthos: enzymy rozloží padlého a živiny si vezmou nejbližší těla. */
  e_enzym(e) {
    const y = this.h(e.x, e.z);
    for (let i = 0; i < 14; i++) {
      const a = R() * TAU,
        s = rr(0.6, 2.2);
      this.P.add(
        e.x,
        y + 0.3,
        e.z,
        Math.sin(a) * s,
        rr(0.6, 1.6),
        Math.cos(a) * s,
        rr(0.6, 1.2),
        0.07,
        0.02,
        i % 2 ? ZELEN : TEAL,
        0.9,
        0,
        { d: 1.2 }
      );
    }
    this.spray(e.x, y + 0.3, e.z, 0.8, [0.2, 0.34, 0.12], 0.45);
    this.light(e.x, e.z, 2.6, ZELEN, 0.5, 0.35);
    this.snd('enzym', e.x, e.z, 0.4, rr(0.9, 1.15));
  },
  /** Trvalé stopy na jednotce: jed kape, tělo bez kyslíku žhne, dílna jiskří. */
  naJednotce(u, p, dt) {
    if (u.jed > 0 && R() < dt * 7)
      this.P.add(
        p.x + rr(-1, 1) * u.r,
        p.y + p.h * rr(0.3, 0.9),
        p.z + rr(-1, 1) * u.r,
        0,
        0.1,
        0,
        0.8,
        0.07,
        0.04,
        JED,
        0.95,
        5,
        {
          g: 3.4,
        }
      );
    if (u.jed > 0 && R() < dt * 5)
      this.P.add(
        p.x,
        p.y + p.h * 0.55,
        p.z,
        rr(-0.2, 0.2),
        0.45,
        rr(-0.2, 0.2),
        1,
        u.r * 0.7,
        u.r * 1.5,
        [0.3, 0.46, 0.09],
        0.34,
        1,
        {
          d: 0.8,
          spin: rr(-0.6, 0.6),
        }
      );
    if (u.posledni && R() < dt * 14)
      this.P.add(
        p.x + rr(-1, 1) * u.r,
        p.y + rr(0.1, 0.8) * p.h,
        p.z + rr(-1, 1) * u.r,
        0,
        1,
        0,
        0.7,
        0.1,
        0.02,
        KREV,
        0.9,
        0
      );
  },
  // ---- události -----------------------------------------------------------------------------------------------------
  /** Každý snímek: letící meteorit, prachová bouře, světla nalezených míst. */
  svet(dt) {
    const { v, P } = this,
      W = v.W,
      a = W.ud?.akt;
    if (a?.k === 'meteor') this.meteor(a, dt);
    v.boure = (v.boure || 0) + ((W.boure ? 1 : 0) - (v.boure || 0)) * Math.min(1, dt * 0.45);
    const k = v.boure > 0.01 ? v.boure : 0,
      b = v.box,
      w = b.x1 - b.x0,
      d = b.z1 - b.z0,
      // v noci je závoj světlejší než okolí, ale řidší: jednotky musí zůstat vidět
      sv = 1 - v.night * 0.72,
      n = v.night;
    v.E.boure = k
      ? [DUST[0] * (0.95 - 0.25 * n) * sv, DUST[1] * 0.9 * sv, DUST[2] * (0.85 + 0.55 * n) * sv, k * (1 - 0.45 * n)]
      : null;
    if (!k || !(w > 0)) return;
    for (let i = 0, n = dt * 26 * k; i < n || R() < n - i; i++) {
      const x = b.x0 - w * 0.25 + R() * w * 1.1,
        z = b.z0 + R() * d,
        s = rr(1.8, 4.2);
      P.add(
        x,
        this.h(x, z) + rr(0.3, 1.6),
        z,
        rr(7, 13),
        rr(-0.1, 0.4),
        rr(0.6, 2.4),
        rr(1.4, 2.6),
        s,
        s * 1.7,
        DUST,
        0.17 * k,
        9,
        {
          d: 0.05,
          spin: rr(-0.5, 0.5),
          vzdy: 1,
        }
      );
      if (i > 5) break;
    }
    for (let i = 0, n = dt * 60 * k; i < n || R() < n - i; i++) {
      const x = b.x0 + R() * w,
        z = b.z0 + R() * d;
      P.add(
        x,
        this.h(x, z) + rr(0.1, 1.4),
        z,
        rr(12, 19),
        rr(-0.4, 0.8),
        rr(1, 3.4),
        rr(0.3, 0.7),
        0.028,
        0.02,
        [0.55, 0.42, 0.28],
        0.8,
        2,
        {
          g: 1,
          vzdy: 1,
        }
      );
      if (i > 9) break;
    }
  },
  meteor(a, dt) {
    const { v, P } = this,
      W = v.W,
      za = a.t1 - W.t,
      y = this.h(a.x, a.z),
      tik = 0.5 + 0.5 * Math.sin(v.time * (za < 5 ? 13 : 6));
    v.O.ring(a.x, a.z, 3.4, 0.16, [2.4, 0.75, 0.2], 0.35 + 0.45 * tik, 1);
    v.O.ring(a.x, a.z, 3.4 * Math.max(0.04, Math.min(1, za / 14)), 0.09, [2.6, 1.2, 0.4], 0.8, 0);
    if (za > LET.t) return;
    const k = za / LET.t,
      x = a.x + LET.x * k,
      z = a.z + LET.z * k,
      Y = y + LET.y * k;
    v.batch.add({
      type: 'kamen2',
      x,
      y: Y - 0.5,
      z,
      yaw: v.time * 3,
      pitch: v.time * 5,
      s: 1.25,
      team: [0.1, 0.07, 0.06],
      anim: null,
    });
    this.flash(x, Y, z, 2.6, HOT, 0.07);
    this.v.E.lm.add(a.x + LET.x * k * 0.4, a.z + LET.z * k * 0.4, 20, 2.4 * (1 - k), 1.1 * (1 - k), 0.35 * (1 - k));
    const vx = -LET.x / LET.t,
      vy = -LET.y / LET.t,
      vz = -LET.z / LET.t;
    for (let i = 0; i < 5; i++) {
      const q = i * 0.2 * dt;
      P.add(
        x - vx * q,
        Y - vy * q,
        z - vz * q,
        vx * 0.15,
        vy * 0.1,
        vz * 0.15,
        rr(0.35, 0.8),
        0.9,
        1.9,
        FIRE,
        0.95,
        8,
        {
          d: 1,
          vzdy: 1,
        }
      );
      P.add(
        x - vx * q,
        Y - vy * q,
        z - vz * q,
        rr(-0.5, 0.5),
        rr(-0.2, 0.6),
        rr(-0.5, 0.5),
        rr(2.4, 4.5),
        0.8,
        2.6,
        SMOKE,
        0.42,
        1,
        {
          d: 1,
          vzdy: 1,
        }
      );
    }
    if (!a.hvizd) {
      a.hvizd = 1;
      this.snd('meteor', a.x, a.z, 1.1);
    }
  },
  /** Co na otevřeném místě zůstalo: maják skladu, žhavé hnízdo, světlo zrcadla, odpočet pasti. */
  misto(m, dt) {
    const { v, P } = this,
      L = v.E.lm,
      y = this.h(m.x, m.z),
      t = v.time + m.seed * 9;
    if (m.k === 'sklad') {
      const b = Math.max(0, Math.sin(t * 2.6)) ** 8;
      if (b > 0.1) this.flash(m.x + m.sx, y + 1.72, m.z + m.sz, 0.5 * b, AQUA, 0.05);
      L.add(m.x + m.sx, m.z + m.sz, 3, 0.05 * b, 0.35 * b, 0.5 * b);
    } else if (m.k === 'hnizdo') {
      const b = m.hlida ? 0.8 + 0.2 * Math.sin(t * 3) : 0.12;
      L.add(m.x, m.z, 3.4, 0.9 * b, 0.32 * b, 0.05 * b);
      if (m.hlida && R() < dt * 3)
        P.add(
          m.x + rr(-0.6, 0.6),
          y + 0.5,
          m.z + rr(-0.6, 0.6),
          0,
          rr(0.3, 0.7),
          0,
          rr(1, 2),
          0.03,
          0.01,
          [3, 1, 0.2],
          0.9,
          0
        );
    } else if (m.k === 'vysilac') {
      const b = (t % 2.2) / 2.2;
      // signál: kruhy, které se šíří z antény
      v.O.ring(m.x, m.z, 1 + b * 5, 0.07, [0.4, 1.3, 1.6], 0.6 * (1 - b), 0);
      L.add(m.x, m.z, 3, 0.05, 0.4 * (1 - b), 0.55 * (1 - b));
    } else if (m.k === 'zrcadlo') {
      if (R() < dt * 9) {
        const a = R() * TAU,
          r = Math.sqrt(R()) * 5;
        P.add(
          m.x + Math.sin(a) * r,
          y + rr(0.3, 3),
          m.z + Math.cos(a) * r,
          0.1,
          -0.1,
          0.05,
          rr(2, 4),
          0.022,
          0.016,
          [2.2, 1.9, 1.4],
          0.6,
          0
        );
      }
    } else if (m.k === 'past' && m.bum) {
      const z = m.bum - v.W.t,
        b = Math.sin(v.time * (26 - z * 6)) > 0 ? 1 : 0;
      v.O.ring(m.x, m.z, m.r * 0.95, 0.16, [2.8, 0.3, 0.15], 0.3 + 0.6 * b, 1);
      if (b) this.flash(m.x, y + 0.4, m.z, 0.9, [6, 0.5, 0.2], 0.05);
      L.add(m.x, m.z, 5, 1.6 * b, 0.12 * b, 0.05 * b);
      if (R() < dt * 9) this.smoke(m.x, y + 0.2, m.z, 1, 0.5, STEAM, 0.9, 1.8, 0.4);
    }
  },
};

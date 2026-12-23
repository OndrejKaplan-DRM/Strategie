// Padlí a trosky: pád těl, rozlet dílů, zřícení staveb a suť po nich. Čistě obrazové, simulace o nich neví.
import { clamp } from '../core/math.js';
import { PAL } from './fx.js';

const TAU = Math.PI * 2,
  R = Math.random,
  rr = (a, b) => a + (b - a) * R();
/** Jak kdo padne: pad = skácí se, prevrat = na záda, sesuv = klesne na břicho, zrut = spadne z výšky, ostatní se rozletí na díly. */
const JAK = {
  nytar: 'pad',
  topic: 'pad',
  sirena: 'pad',
  pistolnice: 'pad',
  poustevnik: 'prevrat',
  zelva: 'sesuv',
  jezovka: 'sesuv',
  manta: 'zrut',
  leviatan: 'zrut',
  vzducholod: 'zrut',
  dural: 'zrut',
  nautilus: 'zrut',
};
const SUT = { hut: [0.045, 0.042, 0.04], priliv: [0.1, 0.085, 0.065], chor: [0.06, 0.06, 0.085] };

/** Otočí matici kosti o kolem vlastního počátku. */
export function rot(B, o, ax, ay, az, an) {
  const l = Math.hypot(ax, ay, az) || 1;
  ax /= l;
  ay /= l;
  az /= l;
  const c = Math.cos(an),
    s = Math.sin(an),
    t = 1 - c;
  const m = [
    t * ax * ax + c,
    t * ax * ay - s * az,
    t * ax * az + s * ay,
    t * ax * ay + s * az,
    t * ay * ay + c,
    t * ay * az - s * ax,
    t * ax * az - s * ay,
    t * ay * az + s * ax,
    t * az * az + c,
  ];
  for (let k = 0; k < 3; k++) {
    const a = B[o + k],
      b = B[o + 4 + k],
      d = B[o + 8 + k];
    B[o + k] = m[0] * a + m[1] * b + m[2] * d;
    B[o + 4 + k] = m[3] * a + m[4] * b + m[5] * d;
    B[o + 8 + k] = m[6] * a + m[7] * b + m[8] * d;
  }
  return m;
}
/** Otočí celé tělo kolem bodu (px, py, pz). */
function kolem(c, ax, ay, az, an, px, py, pz) {
  const B = c.B;
  for (let i = 0; i < c.n; i++) {
    const o = i * 12,
      m = rot(B, o, ax, ay, az, an),
      x = B[o + 3] - px,
      y = B[o + 7] - py,
      z = B[o + 11] - pz;
    B[o + 3] = px + m[0] * x + m[1] * y + m[2] * z;
    B[o + 7] = py + m[3] * x + m[4] * y + m[5] * z;
    B[o + 11] = pz + m[6] * x + m[7] * y + m[8] * z;
  }
}
const posun = (c, dx, dy, dz) => {
  for (let i = 0; i < c.n; i++) {
    const o = i * 12;
    c.B[o + 3] += dx;
    c.B[o + 7] += dy;
    c.B[o + 11] += dz;
  }
};

export class Trosky {
  constructor(view, teams) {
    this.v = view;
    this.teams = teams;
    this.list = [];
    this.sut = [];
    this.fronta = [];
  }
  later(t, fn) {
    this.fronta.push({ t, fn });
  }

  /** Zřícení stavby: výbuchy po celé ploše, propad a hromada suti. */
  stavba(e, f, y0, s) {
    const v = this.v,
      X = v.fx,
      n = e.ent.def.size,
      W = v.W;
    for (let i = 0; i < n + 2; i++)
      this.later(i * 0.13, () => {
        const a = R() * TAU,
          r = R() * n * 0.38,
          x = e.x + Math.sin(a) * r,
          z = e.z + Math.cos(a) * r;
        if (f === 'priliv') {
          X.splash(x, y0 + 1, z, 30, 6, PAL.HEMO, 0.16);
          X.spray(x, y0 + 0.8, z, 1.6, PAL.HEMO, 0.7);
          X.light(x, z, 5, PAL.TEAL, 0.4, 0.5);
          X.smoke(x, y0 + 0.6, z, 5, 1.2, [0.16, 0.2, 0.2], 2.2, 1);
        } else if (f === 'chor') {
          X.shards(x, y0 + 1.6, z, 34, 6.5, PAL.SKLO, 0.2);
          X.flash(x, y0 + 1.2, z, 2.4, PAL.ARC, 0.12);
          X.sparks(x, y0 + 1.2, z, 12, 6, PAL.ARC, 0.5);
          X.light(x, z, 6, PAL.ARC, 0.5, 1);
          X.ring(x, z, 6, 1.1);
          X.smoke(x, y0 + 0.8, z, 2, 1.2, [0.42, 0.42, 0.45], 2, 0.8, 0.5);
        } else X.boom(x, y0 + 0.5, z, 1.5 + R() * 0.7);
      });
    X.dust(e.x, e.z, 30, n * 0.55);
    X.ring(e.x, e.z, 14, n * 0.5);
    X.snd('zboreni_' + f, e.x, e.z, 1.1);
    v.shakeAt(e.x, e.z, 0.22);
    v.terrain.decal(
      e.x,
      e.z,
      n * (f === 'hut' ? 0.72 : 0.8),
      f === 'hut' ? [1.1, 0, 0.2, 0.42] : f === 'priliv' ? [0.7, 0.3, 0, 0] : [0.75, 0, 0.12, 0]
    );
    for (let i = 0; i < 5 + n * 3; i++) {
      const a = R() * TAU,
        r = Math.sqrt(R()) * n * 0.46,
        x = e.x + Math.sin(a) * r,
        z = e.z + Math.cos(a) * r,
        s_ = rr(0.22, 0.62) * (1 - (r / n) * 0.5);
      this.sut.push({
        type: 'kamen' + (1 + ((R() * 4) | 0)),
        x,
        z,
        y: X.h(x, z) - s_ * 0.18,
        s: s_,
        yaw: R() * TAU,
        pitch: rr(-0.7, 0.7),
        roll: rr(-0.7, 0.7),
        team: SUT[f],
        anim: null,
        t: -0.5,
        life: rr(26, 34),
        hori: f === 'hut' && i < 3 ? 14 : 0,
      });
    }
    if (s && s.off >= 0 && v.fr - s.frame <= 1) {
      const m = v.models.get(e.type);
      this.list.push({
        type: e.type,
        B: v.batch.data.slice(s.off, s.off + m.bones * 12),
        n: m.bones,
        t: 0,
        life: 1.7,
        f,
        bld: n,
        team: this.teams[W.players[e.owner].color],
        x: e.x,
        z: e.z,
        gy: y0,
        kx: rr(-1, 1),
        kz: rr(-1, 1),
      });
    }
  }

  jednotka(e, f, y0, alt, s) {
    const v = this.v,
      X = v.fx,
      W = v.W,
      u = e.ent,
      big = u.r,
      y = y0 + alt,
      sz = clamp(big * 1.5, 0.5, 2.6),
      jak = JAK[e.type] || 'rozpad';
    if (f === 'hut') {
      if (jak === 'pad') {
        X.sparks(e.x, y + 0.7, e.z, 10, 4);
        X.flash(e.x, y + 0.7, e.z, 0.6, PAL.HOT, 0.06);
        X.smoke(e.x, y + 0.6, e.z, 2, 0.45, PAL.SMOKE, 1.4);
        if (e.type === 'topic') X.boom(e.x, y + 0.6, e.z, 0.9, { air: true });
        X.light(e.x, e.z, 2.5, PAL.FIRE, 0.25, 0.7);
      } else {
        X.boom(e.x, y + 0.25, e.z, sz, { air: alt > 0 });
        X.smoke(e.x, y + 0.4, e.z, 4, sz * 0.8);
      }
      X.snd(big > 0.6 ? 'vybuch2' : 'vybuch1', e.x, e.z, 0.6 + big * 0.35, 0.95 + R() * 0.12);
    } else if (f === 'priliv') {
      X.splash(e.x, y + 0.35, e.z, Math.round(14 + big * 24), 3 + big * 2, PAL.HEMO, 0.09 + big * 0.05);
      X.spray(e.x, y + 0.3, e.z, 0.4 + big * 0.7, PAL.HEMO, 0.75);
      X.light(e.x, e.z, 2 + big * 2, PAL.TEAL, 0.25, 0.3);
      X.snd(big > 0.8 ? 'smrt_tvor2' : 'smrt_tvor', e.x, e.z, 0.5 + big * 0.3, 0.9 + R() * 0.25);
      if (!alt) v.terrain.decal(e.x, e.z, 0.6 + big * 0.6, [0.35, 0.12, 0, 0]);
      if (e.type === 'jezovka')
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU;
          v.B.add(
            { x: e.x, y: y + 0.4, z: e.z },
            { x: e.x + Math.sin(a) * 1.6, y: y + 0.2, z: e.z + Math.cos(a) * 1.6 },
            0.035,
            [0.8, 0.72, 0.58],
            0.22,
            4
          );
        }
    } else {
      X.shards(e.x, y + 0.5, e.z, Math.round(14 + big * 26), 3.5 + big * 2, PAL.SKLO, 0.1 + big * 0.05);
      X.sparks(e.x, y + 0.5, e.z, Math.round(5 + big * 9), 3.4, PAL.ARC, 0.4);
      X.flash(e.x, y + 0.4, e.z, 0.7 + big, PAL.ARC, 0.1);
      X.smoke(e.x, y + 0.3, e.z, 1, 0.3 + big * 0.5, [0.42, 0.42, 0.45], 1.1, 0.4, 0.4);
      X.light(e.x, e.z, 2 + big * 3, PAL.ARC, 0.3, 0.7);
      X.snd(big > 0.7 ? 'smrt_sklo2' : 'smrt_sklo', e.x, e.z, 0.55 + big * 0.3, 0.9 + R() * 0.25);
    }
    if (big > 1.2) {
      v.shakeAt(e.x, e.z, 0.24);
      if (f !== 'priliv')
        for (let i = 1; i < 5; i++)
          this.later(i * 0.16, () =>
            X.boom(e.x + rr(-1, 1), y * 0.5 + y0 * 0.5 + 0.3, e.z + rr(-1, 1), 1.2, { air: true })
          );
    }
    if (!s || s.off < 0 || v.fr - s.frame > 1) return;
    const m = v.models.get(e.type),
      n = m.bones,
      D = v.batch.data,
      a = R() * TAU,
      c = {
        type: e.type,
        B: D.slice(s.off, s.off + n * 12),
        n,
        t: 0,
        life: f === 'chor' ? 3 : 7,
        f,
        jak,
        team: this.teams[W.players[e.owner].color],
        x: e.x,
        z: e.z,
        gy: y0,
        air: alt,
        R: big,
        H: m.H,
        ax: Math.cos(a),
        az: Math.sin(a),
        an: 0,
        w: 1.4,
        vx: (u.vx || 0) * 0.6,
        vz: (u.vz || 0) * 0.6,
        vy: 0,
      };
    if (jak === 'rozpad') {
      const V = (c.V = new Float32Array(n * 7)),
        k = f === 'priliv' ? 0.7 : 1.6;
      for (let i = 0; i < n; i++) {
        const o = s.off + i * 12,
          q = i * 7;
        V[q] = (D[o + 3] - e.x) * k + rr(-1.7, 1.7) * k + c.vx;
        V[q + 1] = f === 'priliv' ? rr(0.6, 1.8) : rr(2, 5.6);
        V[q + 2] = (D[o + 11] - e.z) * k + rr(-1.7, 1.7) * k + c.vz;
        V[q + 3] = rr(-0.5, 0.5);
        V[q + 4] = rr(-0.5, 0.5);
        V[q + 5] = rr(-0.5, 0.5);
        V[q + 6] = rr(-6.5, 6.5);
      }
    }
    this.list.push(c);
    if (this.list.length > 70) this.list.shift();
  }

  dily(c, dt) {
    const B = c.B,
      V = c.V,
      krab = c.type === 'hejno';
    for (let i = 0; i < c.n; i++) {
      const o = i * 12,
        q = i * 7,
        fl = c.gy + 0.06 + c.R * 0.1;
      V[q + 1] -= 11 * dt;
      B[o + 3] += V[q] * dt;
      B[o + 7] += V[q + 1] * dt;
      B[o + 11] += V[q + 2] * dt;
      if (B[o + 7] < fl && V[q + 1] < 0) {
        B[o + 7] = fl;
        V[q + 1] *= -0.3;
        V[q] *= 0.5;
        V[q + 2] *= 0.5;
        V[q + 6] *= 0.45;
        if (krab && c.t < 1.8 && R() < dt * 5) {
          V[q + 1] = rr(0.3, 0.8) * (1 - c.t / 2);
          V[q + 6] = rr(-6, 6);
        }
      } // převrácení krabi ještě chvíli cukají nohama
      if (Math.abs(V[q + 6]) > 0.05) rot(B, o, V[q + 3], V[q + 4], V[q + 5], V[q + 6] * dt);
    }
    if (c.f === 'hut' && c.t < 4 && R() < dt * (c.t < 1 ? 5 : 1.6)) {
      const o = Math.floor(R() * c.n) * 12;
      this.v.fx.smoke(B[o + 3], B[o + 7], B[o + 11], 1, 0.3 + c.R * 0.3, PAL.SMOKE, 1.2, 1, 0.36);
      if (R() < 0.6) this.v.fx.flames(B[o + 3], c.gy, B[o + 11], 1, 0.4 + c.R * 0.3);
    }
  }
  pad(c, dt) {
    const A = c.jak === 'prevrat' ? 2.75 : 1.42;
    if (c.stop) return;
    c.w += (3 + 8 * Math.sin(c.an)) * dt;
    let da = c.w * dt;
    if (c.an + da > A) {
      da = A - c.an;
      c.w *= -0.2;
      if (Math.abs(c.w) < 0.9) c.stop = true;
      if (!c.hit) {
        c.hit = true;
        this.v.fx.dust(c.x, c.z, 4, 0.5 + c.R * 0.4);
      }
    }
    c.an += da;
    const py = c.jak === 'prevrat' ? c.gy + c.R * 0.55 : c.gy + 0.1;
    kolem(c, c.ax, 0, c.az, da, c.x, py, c.z);
    posun(c, c.vx * dt, c.jak === 'prevrat' ? 0 : dt * 0.12 * (c.stop ? 0 : 1), c.vz * dt);
    c.vx *= 1 - 3 * dt;
    c.vz *= 1 - 3 * dt;
  }
  sesuv(c, dt) {
    const h = c.H * 0.2;
    if (c.an < 1) {
      const d = Math.min(1 - c.an, dt * 3.2),
        k = (c.an + d) ** 2 - c.an ** 2;
      c.an += d;
      posun(c, 0, -h * k, 0);
      kolem(c, c.ax, 0, c.az, 0.16 * k, c.x, c.gy, c.z);
      if (c.an >= 1) this.v.fx.dust(c.x, c.z, 6, c.R);
    }
  }
  zrut(c, dt) {
    if (c.stop) return;
    c.vy -= 8.5 * dt;
    c.air += c.vy * dt;
    posun(c, c.vx * dt, c.vy * dt, c.vz * dt);
    c.x += c.vx * dt;
    c.z += c.vz * dt;
    const gy = this.v.fx.h(c.x, c.z);
    kolem(c, c.ax, 0, c.az, dt * 0.55, c.x, c.gy + c.air, c.z);
    if (c.f === 'hut' && R() < dt * 30)
      this.v.fx.fireball(c.x + rr(-0.6, 0.6), c.gy + c.air, c.z + rr(-0.6, 0.6), 1, 0.8);
    if (c.gy + c.air < gy + c.R * 0.24) {
      c.stop = true;
      const X = this.v.fx;
      X.ring(c.x, c.z, 10, 0.7 + c.R * 0.5);
      X.dirt(c.x, gy, c.z, 14, 4);
      X.dust(c.x, c.z, 12, c.R);
      this.v.shakeAt(c.x, c.z, 0.08 * c.R);
      X.snd('uder', c.x, c.z, 0.9, 0.8);
      if (c.f === 'hut') {
        X.boom(c.x, gy + 0.3, c.z, 1.7);
        c.hori = 3;
      } else {
        X.splash(c.x, gy + 0.3, c.z, 16, 4, PAL.HEMO, 0.12);
        this.v.terrain.decal(c.x, c.z, c.R * 0.9, [0.35, 0.12, 0, 0]);
      }
    }
  }
  update(dt) {
    const { v } = this;
    for (const q of this.fronta) {
      q.t -= dt;
      if (q.t <= 0) q.fn();
    }
    if (this.fronta.length) this.fronta = this.fronta.filter((q) => q.t > 0);
    let j = 0;
    for (const c of this.list) {
      c.t += dt;
      if (c.t >= c.life) continue;
      this.list[j++] = c;
      const V = {
        type: c.type,
        x: c.x,
        y: c.gy,
        z: c.z,
        team: c.team,
        bones: c.B,
        anim: null,
        glow: Math.max(0, 1 - c.t * 1.6),
        wave: 0,
        flash: c.f === 'hut' ? -Math.min(0.72, c.t * 1.1) : c.f === 'priliv' ? -Math.min(0.4, c.t * 0.07) : 0,
      };
      if (c.bld) {
        const k = c.t / c.life,
          q = dt * c.bld * 0.75;
        posun(c, Math.sin(v.time * 60) * 0.03 * (1 - k), -q * (0.4 + k * 1.6), 0);
        kolem(c, c.kx, 0, c.kz, dt * 0.11, c.x, c.gy, c.z);
        if (c.f !== 'hut') {
          V.cut = c.f === 'priliv' ? 2 : 3;
          V.prog = 1 - k * k;
        }
        v.batch.add(V);
        continue;
      }
      if (c.jak === 'rozpad') this.dily(c, dt);
      else if (c.jak === 'pad' || c.jak === 'prevrat') this.pad(c, dt);
      else if (c.jak === 'sesuv') this.sesuv(c, dt);
      else this.zrut(c, dt);
      const z = c.life - c.t;
      if (c.f === 'chor') {
        if (z < 1) {
          V.cut = 3;
          V.prog = z;
        }
      } else if (z < 2) posun(c, 0, -dt * (0.16 + c.R * 0.3), 0);
      if (c.hori > 0) {
        c.hori -= dt;
        if (R() < dt * 8) v.fx.flames(c.x + rr(-0.8, 0.8), c.gy, c.z + rr(-0.8, 0.8), 1, 0.9);
        if (R() < dt * 3) v.fx.smoke(c.x, c.gy + 0.6, c.z, 1, 1, PAL.SMOKE, 2.6, 1.6, 0.5);
      }
      if (v.near(c.x, c.z, 3)) v.batch.add(V);
    }
    this.list.length = j;
    j = 0;
    for (const s of this.sut) {
      s.t += dt;
      if (s.t >= s.life) continue;
      this.sut[j++] = s;
      if (s.t < 0) continue;
      if (s.life - s.t < 4) s.y -= dt * s.s * 0.2;
      if (!v.near(s.x, s.z, 1)) continue;
      v.batch.add(s);
      if (s.hori > 0) {
        s.hori -= dt;
        if (R() < dt * 5) v.fx.flames(s.x + rr(-0.2, 0.2), s.y + s.s * 0.3, s.z + rr(-0.2, 0.2), 1, 0.75);
        if (R() < dt * 2.2) v.fx.smoke(s.x, s.y + 0.7, s.z, 1, 1, PAL.SMOKE, 3.4, 1.5, 0.5);
        v.E.lm.add(s.x, s.z, 2.6, 0.5, 0.17, 0.03);
      }
    }
    this.sut.length = j;
  }
}

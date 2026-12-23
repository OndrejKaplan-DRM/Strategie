// Kreslení jedné jednotky: póza podle stavu simulace, výška letu, sklon podle terénu, kouř, prach a ukazatele.
import { PAL } from './fx.js';
import { TEAM_RGB, TEAM_SVIT } from './barvy.js';
import { pigment } from '../data/zver.js';
import { clamp, lerp, lerpA, sat, smooth } from '../core/math.js';
import { DT } from '../sim/world.js';
import { volno } from '../sim/posadka.js';
import { pruzeni } from './pruzeni.js';

const GLOW = { hut: [0.75, 0.32, 0.08], priliv: [0.1, 0.55, 0.45], chor: [0.6, 0.42, 0.6] };
export const AIR_Y = {
  vzducholod: 3.5,
  manta: 2.9,
  leviatan: 4.2,
  flazolet: 3.1,
  requiem: 4,
  dural: 3.3,
  nautilus: 3.2,
  tesseract: 3.4,
};
/** Jak nízko se snese transportér, když nabírá nebo vysazuje. */
const NIZKO = { dural: 0.72, nautilus: 1.15, tesseract: 1.2 },
  DVERE = { hut: 'rampa', priliv: 'usti', chor: 'pole_vyp' },
  SKOK = 0.42; // s, za které vysazený dopadne
const STRIDE = (r) => 4.5 / (0.45 + r);
/** Drobné jednotky kreslíme o něco větší, aby byly z výšky čitelné. */
export const USCALE = (r) => clamp(1.36 - (r - 0.4) * 0.42, 1.04, 1.36);

/** Metody třídy View (this = pohled). */
export const KresliJednotku = {
  /** Jak moc je v místě tma, 0 až 1. */
  tmaU(x, z) {
    return 1 - this.W.light.at(x, z);
  },
  drawUnit(u, dt, al, t) {
    if (u.dead) return;
    const W = this.W;
    const mine = W.players[u.owner].team === this.team;
    if (!mine && !W.fog.sees(this.team, u) && !this.all) return;
    const x = lerp(u.px, u.x, al),
      z = lerp(u.pz, u.z, al),
      s = this.st(u);
    if (!this.near(x, z, u.r + 2.5)) {
      s.w += u.speed * dt * STRIDE(u.r);
      s.x = x;
      s.z = z;
      return;
    }
    const d = u.def,
      a = s.anim,
      E = this.E,
      m = this.models.get(u.type);
    s.x = x;
    s.z = z;
    s.gy = W.map.heightAt(x, z);
    const T0 = this.time;
    s.frame = this.fr;
    const sp = u.stun > 0 ? 0 : u.speed;
    s.v += (sat(sp / (d.speed * 0.8)) - s.v) * Math.min(1, dt * 9);
    s.w += sp * dt * STRIDE(u.r);
    s.wv += dt * (2.6 + s.v * 6.5);
    s.T += dt * (u.stun > 0 ? 0 : 1);
    s.alt = d.air ? (AIR_Y[u.type] || 3) + Math.sin(T0 * 0.9 + u.seed * 9) * 0.12 : 0;
    if (d.air && t - u.born < 1) s.alt *= smooth(0, 1, t - u.born);
    if (d.naklad) {
      s.dos = (s.dos || 0) + ((t - (u.rampT ?? -9) < 0.9 ? 1 : 0) - (s.dos || 0)) * Math.min(1, dt * 3.4);
      s.alt += (NIZKO[u.type] - s.alt) * smooth(0, 1, s.dos);
      a.otev = smooth(0.35, 0.95, s.dos);
      if (s.dos > 0.4 !== !!s.otevreno) {
        s.otevreno = s.dos > 0.4;
        this.fx.snd(DVERE[d.f], x, z, s.otevreno ? 0.7 : 0.45, s.otevreno ? 1 : 1.12);
      }
      a.uv = mine ? d.naklad - volno(u) : 0;
    }
    // blešivec neběhá, ale skáče
    if (d.skace && s.v > 0.5) s.alt = Math.abs(Math.sin(s.w * 0.55)) * 0.55 * s.v;
    // vysazený dopadá z rampy na zem
    const pad = t - (u.dopT ?? -9);
    if (pad < SKOK) s.alt = 0.95 * (1 - (pad / SKOK) ** 2);
    const SC = USCALE(u.r) * (m.def.mer || 1);
    s.H = d.air ? Math.max(0.3, u.r * 0.35) : Math.max(0.8, m.H * 0.72 * SC);
    const w = d.w,
      dur = w ? clamp(w.cd * 0.92, 0.35, 1.1) : 1,
      k = (t - u.atkT) / dur;
    a.k = k >= 0 && k < 1 ? k : -1;
    if (u.volley) a.k = clamp((t - u.atkT) * 1.2, 0, 0.6);
    const shot = k >= 0 && k < 0.05 && !s.sw;
    if (shot) {
      s.alt2 = !s.alt2;
      s.sw = true;
    } else if (k > 0.2 || k < 0) s.sw = false;
    a.alt = s.alt2 ? 1 : 0;
    if (u.kind === 'u') u.alt = s.alt2;
    a.w = s.w;
    a.v = s.v;
    a.T = s.T + u.seed * 20;
    a.work = (u.order.t === 'gather' && u.gs === 1) || t - (u.work || -9) < 0.25 ? 1 : 0;
    a.carry = u.carry > 0 ? 1 : 0;
    s.hp += (u.hp / u.hpMax - s.hp) * Math.min(1, dt * 6);
    a.hp = u.hp / u.hpMax;
    a.set = smooth(0, 1, u.setup || 0);
    s.cast += ((u.casting > 0 || (t - u.atkT < 0.5 && !w) ? 1 : 0) - s.cast) * Math.min(1, dt * 8);
    a.cast = s.cast;
    a.chg = u.charging ? 1 : 0;
    if (u.r > 0.6 && !d.air) {
      const f = u.face,
        c = Math.sin(f) * u.r,
        q = Math.cos(f) * u.r,
        h1 = W.map.heightAt(x + c, z + q),
        h2 = W.map.heightAt(x - c, z - q),
        h3 = W.map.heightAt(x + q, z - c),
        h4 = W.map.heightAt(x - q, z + c);
      s.tilt += (Math.atan2(h2 - h1, 2 * u.r) - s.tilt) * Math.min(1, dt * 7);
      s.roll += (Math.atan2(h3 - h4, 2 * u.r) - s.roll) * Math.min(1, dt * 7);
    }
    const yaw = lerpA(u.pface, u.face, al),
      tr = Math.atan2(Math.sin(u.face - u.pface), Math.cos(u.face - u.pface)) / DT,
      pr = pruzeni(s, u, sp, d.air ? 0 : tr, shot, t, dt);
    if (d.air) {
      s.roll += (clamp(-tr * 0.22, -0.5, 0.5) * s.v - s.roll) * Math.min(1, dt * 4);
      s.tilt = 0;
    }
    if (m.def.naklon)
      s.nak = (s.nak ?? 0) + ((Math.sin(yaw) >= 0 ? -m.def.naklon : m.def.naklon) - (s.nak ?? 0)) * Math.min(1, dt * 2);
    const hid = u.hidden,
      fl = Math.max(0, 1 - (t - u.hurtT) * 9),
      V = {
        type: u.type,
        strana: this.strana(u),
        s: SC,
        x,
        y: s.gy + s.alt,
        gy: s.gy,
        z,
        yaw,
        pitch: s.tilt + pr.p,
        roll: s.roll + pr.r + (s.nak || 0),
        team: u.zv ? pigment(u.type, W.map.biome) : TEAM_RGB[W.players[u.owner].color],
        flash: fl * 0.24 + (u.shineT && t - u.shineT < 0.4 ? 0.5 : 0),
        wave: s.wv,
        anim: a,
        // vylepšené zbraně a štíty jsou na stroji vidět: svítí víc
        glow:
          u.mute > 0
            ? 0.15
            : u.stun > 0
              ? 0.5 + 0.5 * Math.sin(T0 * 30)
              : 1 + 0.35 * (W.players[u.owner].up.dmg + (W.players[u.owner].up.lesk || 0)),
        cut: hid ? 3 : 0,
        prog: hid ? 0.42 + 0.06 * Math.sin(T0 * 3 + u.seed * 9) : 1,
        post: (P, o) => {
          s.off = o;
        },
      };
    if (t - u.born < 0.6 && d.f !== 'hut') {
      V.cut = d.f === 'chor' ? 3 : 2;
      V.prog = (t - u.born) / 0.6;
    }
    this.batch.add(V);
    // kroky a dupot velkých strojů a tvorů
    if (u.r > 0.8 && !d.air && s.v > 0.4) {
      const kr = Math.floor(s.w / Math.PI);
      if (kr !== s.krok) {
        s.krok = kr;
        this.fx.snd('kroky', x, z, 0.12 + u.r * 0.16, 1.15 - u.r * 0.18);
      }
    }
    this.ao.add(x, z, u.r * 1.75 * (d.air ? 1.15 : 1), u.r * 1.75 * (d.air ? 1.15 : 1), yaw, d.air ? 0.3 : 0.72);
    // poziční světlo: v noci kolem sebe každý vrhá kaluž světla v barvě svého hráče, takže je ho vidět i na tmavé zemi
    const g = GLOW[d.f],
      q = 0.32 + (d.sup > 4 ? 0.8 : 0),
      c = TEAM_SVIT[W.players[u.owner].color],
      n = 0.42 * this.tmaU(x, z);
    if (u.zv) E.lm.add(x, z, u.r * 2 + 1, n * 0.42, n * 0.4, n * 0.36);
    else E.lm.add(x, z, u.r * 2.2 + 1.15, g[0] * q + c[0] * n, g[1] * q + c[1] * n, g[2] * q + c[2] * n);
    if (u.lesk > 1 && t - (u.leskT || -9) < 0.3)
      this.O.ring(x, z, u.r + 0.32, 0.1, [0.7, 1.5, 1.9], (1 - (t - u.leskT) / 0.3) * 0.8);
    if (u.slow > 0 && Math.random() < dt * 6)
      this.P.add(
        x + (Math.random() - 0.5) * u.r * 2,
        s.gy + s.alt + 0.2,
        z + (Math.random() - 0.5) * u.r * 2,
        0,
        0.5,
        0,
        0.7,
        0.03,
        0.06,
        [0.3, 0.8, 1.3],
        0.8,
        0
      );
    if (u.charm && Math.random() < dt * 14)
      this.P.add(
        x + (Math.random() - 0.5) * u.r * 2,
        s.gy + s.alt + 0.9,
        z + (Math.random() - 0.5) * u.r * 2,
        0,
        0.7,
        0,
        0.8,
        0.045,
        0.02,
        PAL.VIOLET,
        1,
        0
      );
    if (u.jed > 0 || u.posledni) this.fx.naJednotce(u, { x, y: s.gy + s.alt, z, h: s.H }, dt);
    if (u.stun > 0 && Math.random() < dt * 20) this.fx.sparks(x, s.gy + s.alt + s.H, z, 1, 2, [0.8, 1.6, 3], 0.3);
    if (a.work && d.worker && u.order.t !== 'gather' && Math.random() < dt * 5) {
      const f = u.face;
      if (d.f === 'priliv')
        this.fx.splash(x + Math.sin(f) * 0.6, s.gy + 0.6, z + Math.cos(f) * 0.6, 3, 1.6, PAL.VODA, 0.06);
      else
        this.fx.sparks(
          x + Math.sin(f) * 0.6,
          s.gy + 0.6,
          z + Math.cos(f) * 0.6,
          4,
          3,
          d.f === 'hut' ? PAL.HOT : PAL.ARC,
          0.35
        );
      if (Math.random() < 0.35) this.fx.snd('kladivo', x, z, 0.24, 0.9 + Math.random() * 0.25);
    }
    if (d.f === 'hut' && u.r > 0.4 && this.near(x, z) && Math.random() < dt * (u.r > 1 ? 2.6 : 0.8))
      this.P.add(
        x - Math.sin(yaw) * u.r * 0.45,
        s.gy + s.alt + (d.air ? 0.2 : s.H * 1.15),
        z - Math.cos(yaw) * u.r * 0.45,
        0.1,
        0.9,
        0,
        1.2,
        0.08 + u.r * 0.07,
        0.28 + u.r * 0.26,
        u.r > 1 ? PAL.SMOKE : PAL.STEAM,
        u.r > 1 ? 0.4 : 0.22,
        1,
        { d: 0.5 }
      );
    if (!d.air && u.r > 0.6 && s.v > 0.5 && Math.random() < dt * 3)
      this.P.add(
        x,
        s.gy + 0.08,
        z,
        (Math.random() - 0.5) * 0.6,
        0.2,
        (Math.random() - 0.5) * 0.6,
        1.5,
        u.r * 0.4,
        u.r * 1.05,
        PAL.DUST,
        0.26,
        9,
        { d: 1 }
      );
    if (u.hp < u.hpMax * 0.35 && d.f !== 'priliv' && Math.random() < dt * 4)
      this.fx.smoke(x, s.gy + s.alt + s.H * 0.7, z, 1, 0.3 + u.r * 0.2, PAL.SMOKE, 1.1, 1.2, 0.4);
    const sel = this.sel.has(u.id),
      hv = this.hover === u.id;
    if (sel || hv) {
      const c =
        u.owner === this.me
          ? [0.35, 1.5, 0.45]
          : mine
            ? [0.4, 1, 1.5]
            : u.zv && d.zver !== 'drava'
              ? [1.1, 1, 0.75]
              : [1.7, 0.25, 0.12];
      this.O.ring(x, z, u.r + 0.2, 0.085, c, sel ? 0.9 : 0.4);
      if (sel && d.air) this.B.line(x, s.gy + 0.1, z, x, s.gy + s.alt - 0.2, z, 0.025, c, 0.35, 0);
    }
    if (this.barsAll === 'none') return;
    const hurt = u.hp < u.hpMax - 0.5 || (u.leskMax && u.lesk < u.leskMax * 0.98 && t - u.hurtT < 8);
    if (sel || hv || (this.barsAll && this.barsAll !== 'sel') || (hurt && t - u.hurtT < 6) || this.tech.k > 0.5)
      this.O.bar(
        x,
        s.gy + s.alt + s.H + (d.air ? 0.9 : 0.42),
        z,
        clamp(26 + u.r * 26, 32, 84),
        sat(u.hp / u.hpMax),
        u.leskMax ? sat(u.lesk / u.leskMax) : -1,
        u.enMax && sel ? u.en / u.enMax : -1,
        u.r > 0.7 ? 4 : 0
      );
  },
};

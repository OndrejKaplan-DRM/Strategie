// Převod událostí simulace na efekty: výstřely, výbuchy, zaklínadla, smrt, stavění.
import { clamp } from '../core/math.js';

const R = Math.random, rr = (a, b) => a + (b - a) * R();
const FIRE = [3.4, 1.35, 0.3], HOT = [4, 2.2, 0.7], SMOKE = [0.16, 0.145, 0.14], DUST = [0.42, 0.34, 0.26], TEAL = [0.25, 2.2, 1.8], AQUA = [0.5, 1.7, 2.3], ROSE = [2.6, 1.2, 2.0], WHITE = [2.6, 2.4, 2.2], VIOLET = [1.5, 0.8, 2.8], AMBER = [3, 1.5, 0.2], STEAM = [0.8, 0.8, 0.85];
export const PAL = { FIRE, HOT, SMOKE, DUST, TEAL, AQUA, ROSE, WHITE, VIOLET, AMBER, STEAM };

export class FX {
  constructor(view) { this.v = view; this.P = view.P; this.B = view.B; this.lights = []; this.loops = []; }
  snd(n, x, z, vol = 1, rate = 1) { this.v.audio?.at(n, x, z, vol, rate); }
  h(x, z) { return this.v.W.map.heightAt(clamp(x, 0, this.v.W.map.w), clamp(z, 0, this.v.W.map.h)); }
  light(x, z, r, c, life, k = 1) { this.lights.push({ x, z, r, c, life, t: 0, k }); }
  sparks(x, y, z, n, sp, c = HOT, life = 0.5) { for (let i = 0; i < n; i++) { const a = R() * 6.28, u = rr(0.2, 1), s = sp * rr(0.4, 1); this.P.add(x, y, z, Math.sin(a) * s, u * s * 0.9, Math.cos(a) * s, life * rr(0.5, 1.2), 0.075, 0.02, c, 1, 2, { g: 9, d: 1 }); } }
  smoke(x, y, z, n, s, c = SMOKE, life = 1.6, up = 1, a = 0.55) { for (let i = 0; i < n; i++) this.P.add(x + rr(-s, s) * 0.4, y + R() * s * 0.4, z + rr(-s, s) * 0.4, rr(-0.5, 0.5) * s, up * rr(0.5, 1.2), rr(-0.5, 0.5) * s, life * rr(0.7, 1.3), s * 0.45, s * rr(1.1, 1.6), c, a, 1, { d: 1.2, spin: rr(-0.6, 0.6) }); }
  shards(x, y, z, n, sp, c = ROSE, s = 0.12) { for (let i = 0; i < n; i++) { const a = R() * 6.28, q = sp * rr(0.3, 1); this.P.add(x, y, z, Math.sin(a) * q, rr(0.4, 1.3) * sp * 0.8, Math.cos(a) * q, rr(0.6, 1.3), s * rr(0.6, 1.4), s * 0.5, c, 0.9, 4, { g: 10, d: 0.4, spin: rr(-9, 9) }); } }
  splash(x, y, z, n, sp, c = AQUA, s = 0.1) { for (let i = 0; i < n; i++) { const a = R() * 6.28, q = sp * rr(0.2, 0.9); this.P.add(x, y, z, Math.sin(a) * q, rr(0.5, 1.4) * sp, Math.cos(a) * q, rr(0.45, 0.95), s * rr(0.6, 1.3), s * 0.4, [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5], 0.9, 5, { g: 11, d: 0.5 }); } }
  wave(x, y, z, r, c, life = 0.55, a = 1) { this.P.add(x, y + 0.12, z, 0, 0, 0, life, r * 0.15, r, c, a, 3); }
  flash(x, y, z, s, c, life = 0.16) { this.P.add(x, y, z, 0, 0, 0, life, s, s * 1.25, c, 1, 0); }
  flames(x, y, z, n, s, c = FIRE, up = 1.6) { for (let i = 0; i < n; i++) this.P.add(x + rr(-s, s) * 0.5, y + R() * 0.1, z + rr(-s, s) * 0.5, rr(-0.3, 0.3), up * rr(0.6, 1.2), rr(-0.3, 0.3), rr(0.4, 0.85), s * 0.38, s * 0.62, c, 0.75, 6, { spin: rr(-1, 1) }); }
  /** Kupy ohně, které se rozlétnou, zchladnou a odnesou se jako kouř. */
  fireball(x, y, z, n, s, c = FIRE, up = 1.5, life = 1.25) { for (let i = 0; i < n; i++) { const a = R() * 6.28, u = Math.sqrt(R()), q = u * s * 2.3; this.P.add(x + Math.sin(a) * u * s * 0.28, y + 0.12 + R() * s * 0.3, z + Math.cos(a) * u * s * 0.28, Math.sin(a) * q, up * rr(0.5, 1.4) * (1.35 - u * 0.7), Math.cos(a) * q, life * rr(0.65, 1.3), s * 0.36, s * rr(0.7, 1.05), c, 0.7, 8, { d: 3, spin: rr(-0.7, 0.7) }); } }
  boom(x, y, z, s, o = {}) {
    const c = o.c || FIRE; this.flash(x, y + 0.2, z, s * 1.9, [c[0] * 0.9, c[1] * 0.9, c[2] * 0.9], 0.11); this.light(x, z, s * 4.4, c, 0.5, 1.2); this.fireball(x, y, z, Math.round(5 + s * 4), s, c, 1.3 + s * 0.5, 1 + s * 0.28);
    this.sparks(x, y + 0.2, z, Math.round(8 + s * 10), 5 + s * 2.6); for (let i = 0, n = Math.round(1 + s * 2); i < n; i++) this.P.add(x + rr(-0.3, 0.3) * s, y + s * 0.5, z + rr(-0.3, 0.3) * s, rr(-0.3, 0.3), rr(0.9, 1.7) + s * 0.3, rr(-0.3, 0.3), 2 + s * rr(0.3, 0.8), s * 0.5, s * rr(1.2, 1.7), SMOKE, 0.36, 1, { d: 0.6, spin: rr(-0.4, 0.4), wait: 0.12 + i * 0.07 }); if (!o.air && s > 0.6) this.dust(x, z, Math.round(4 + s * 4), s * 0.95); if (s > 0.8) this.wave(x, y, z, s * 2.1, [c[0] * 0.35, c[1] * 0.35, c[2] * 0.35], 0.42); if (!o.air) { this.dirt(x, y, z, Math.round(4 + s * 5), 3.2 + s); this.v.terrain.decal(x, z, s * 1.25, [1, 0, 0, o.hot ? 0.9 : 0.24]); }
    if (s > 1.2) this.v.shakeAt(x, z, s * 0.11);
  }
  dirt(x, y, z, n, sp) { for (let i = 0; i < n; i++) { const a = R() * 6.28, q = sp * rr(0.2, 0.8); this.P.add(x, y + 0.1, z, Math.sin(a) * q, rr(0.6, 1.3) * sp, Math.cos(a) * q, rr(0.5, 1), rr(0.04, 0.1), 0.05, DUST, 1, 5, { g: 12 }); } }
  dust(x, z, n, s) { const y = this.h(x, z); for (let i = 0; i < n; i++) { const a = R() * 6.28; this.P.add(x + Math.sin(a) * s, y + 0.1, z + Math.cos(a) * s, Math.sin(a) * s * 0.9, rr(0.2, 0.6), Math.cos(a) * s * 0.9, rr(0.8, 1.5), s * 0.35, s * 0.8, DUST, 0.4, 1, { d: 1.6 }); } }
  /** Zásah podle toho, z čeho cíl je. */
  impact(t, x, y, z, k = 1) { const f = t?.def?.f; if (t && t.lesk > 1) { this.flash(x, y, z, 0.35 * k, [0.8, 1.5, 1.9], 0.12); this.shards(x, y, z, 2, 2, [1.1, 1.7, 2], 0.07); return; } if (f === 'priliv') this.splash(x, y, z, Math.round(4 * k), 2.2, [0.3, 1.3, 1.2], 0.07); else if (f === 'chor') this.shards(x, y, z, Math.round(4 * k), 2.6, ROSE, 0.08); else this.sparks(x, y, z, Math.round(5 * k), 3.4, HOT, 0.32); }

  on(e) {
    const { v, B } = this, W = v.W, fn = this['e_' + e.e]; if (!fn) return;
    if (e.x !== undefined && e.e !== 'death' && !W.fog.seesCell(v.team, clamp(e.x, 0, W.map.w - 1), clamp(e.z, 0, W.map.h - 1)) && !v.all) return;
    fn.call(this, e, W, B);
  }
  ent(id) { return this.v.W.ents.get(id); }
  /** Bod uprostřed entity ve světě (pohyblivý). */
  mid(id) { const e = this.ent(id); if (!e) return null; const p = this.v.pos(e); return { x: p.x, y: p.y + p.h * 0.55, z: p.z }; }
  gun(id, i) { const e = this.ent(id); return e ? this.v.muzzle(e, i) : null; }

  e_shot({ s }) {
    const g = this.v.muzzle(s.ent) || { x: s.x0, y: 1, z: s.z0 }, ty = s.proj; s.g = g; const x = g.x, y = g.y, z = g.z;
    if (ty === 'nyt' || ty === 'nyt2') { this.flash(x, y, z, ty === 'nyt' ? 0.24 : 0.36, HOT, 0.07); this.light(x, z, 2, FIRE, 0.09, 0.4); if (R() < 0.5) this.P.add(x, y, z, rr(-0.3, 0.3), 0.6, rr(-0.3, 0.3), 0.7, 0.07, 0.24, STEAM, 0.35, 1, { d: 1 }); this.snd(ty === 'nyt' ? 'nyt' : 'nyt2', x, z, 0.5, rr(0.93, 1.07)); }
    else if (ty === 'granat') { this.flash(x, y, z, 0.95, HOT, 0.12); this.light(x, z, 5, FIRE, 0.2, 0.9); this.smoke(x, y, z, 6, 0.5, STEAM, 0.9, 0.8, 0.3); this.dust(s.x0, s.z0, 6, 0.9); this.snd('houfnice', x, z, 1); this.v.shakeAt(x, z, 0.06); }
    else if (ty === 'lava') { this.flames(x, y, z, 5, 0.5); this.snd('lava', x, z, 0.8); } else if (ty === 'bomba') this.snd('svist', x, z, 0.5);
    else if (ty === 'osten') { this.flash(x, y, z, 0.2, VIOLET, 0.08); this.snd('osten', x, z, 0.45, rr(0.92, 1.1)); } else if (ty === 'bublina') { this.flash(x, y, z, 0.6, AQUA, 0.1); this.wave(x, y - 0.2, z, 0.9, AQUA, 0.25, 0.7); this.light(x, z, 3, AQUA, 0.14, 0.6); this.snd('cvak', x, z, 0.85, rr(0.95, 1.05)); }
    else if (ty === 'kapka') { this.splash(x, y, z, 2, 1.2); this.snd('kapka', x, z, 0.5, rr(0.9, 1.1)); } else if (ty === 'zpev') { this.wave(x, y, z, 1.4, TEAL, 0.4); this.snd('velryba', x, z, 0.8, rr(0.95, 1.05)); }
  }
  e_land(e) {
    const y = this.h(e.x, e.z) + (e.air ? 3.4 : 0), t = e.tid && this.ent(e.tid), m = t ? this.mid(e.tid) : { x: e.x, y: y + 0.4, z: e.z }; if (!m) return;
    switch (e.proj) {
      case 'nyt': case 'nyt2': this.impact(t, m.x + rr(-0.1, 0.1), m.y + rr(-0.15, 0.15), m.z, e.proj === 'nyt' ? 0.7 : 1.2); if (R() < 0.4) this.snd('cink', m.x, m.z, 0.25, rr(0.85, 1.25)); break;
      case 'granat': this.boom(e.x, y, e.z, 1.35); this.snd('vybuch', e.x, e.z, 0.95, rr(0.92, 1.06)); break;
      case 'bomba': this.boom(e.x, y, e.z, 1.25); this.snd('vybuch', e.x, e.z, 0.8, rr(1, 1.15)); break;
      case 'lava': this.boom(e.x, y, e.z, 1.35, { hot: 1 }); for (let i = 0; i < 12; i++) { const a = R() * 6.28; this.P.add(e.x, y + 0.2, e.z, Math.sin(a) * 3, rr(2, 5), Math.cos(a) * 3, rr(0.6, 1), 0.13, 0.08, [4, 1.2, 0.15], 1, 0, { g: 10 }); } this.v.terrain.decal(e.x, e.z, 1.7, [0.7, 0, 0, 1]); this.snd('lavadopad', e.x, e.z, 0.85); break;
      case 'osten': this.impact(t, m.x, m.y, m.z, 0.8); this.P.add(m.x, m.y, m.z, 0, 0, 0, 0.18, 0.1, 0.3, VIOLET, 0.6, 0); break;
      case 'bublina': this.flash(e.x, y + 0.3, e.z, 1.1, AQUA, 0.1); this.light(e.x, e.z, 4.5, AQUA, 0.22, 0.9); this.wave(e.x, y, e.z, 2.4, AQUA, 0.35); this.splash(e.x, y + 0.2, e.z, 16, 5, AQUA, 0.12); this.dirt(e.x, y, e.z, 5, 3); this.snd('bublina', e.x, e.z, 0.8, rr(0.92, 1.08)); break;
      case 'kapka': this.splash(m.x, m.y, m.z, 8, 3, AQUA, 0.09); this.light(m.x, m.z, 1.8, AQUA, 0.12, 0.4); break;
      case 'zpev': this.wave(e.x, y, e.z, 3.4, TEAL, 0.6); this.wave(e.x, y, e.z, 2.2, TEAL, 0.4, 0.8); this.light(e.x, e.z, 5.5, TEAL, 0.4, 0.8); this.dust(e.x, e.z, 8, 1.6); this.splash(e.x, y + 0.2, e.z, 10, 4, TEAL, 0.09); this.snd('zpevdopad', e.x, e.z, 0.8); this.v.shakeAt(e.x, e.z, 0.07); break;
    }
  }
  e_atk(e) { const t = e.type; if (t === 'pistolnice') this.snd('natah', e.x, e.z, 0.3); if (t === 'kanon') { this.snd('kanonnab', e.x, e.z, 0.6); } if (t === 'tenor') this.snd('cepel', e.x, e.z, 0.4, rr(0.92, 1.12)); if (t === 'zelva') this.snd('chnap', e.x, e.z, 0.5); if (t === 'beran') this.snd('pist', e.x, e.z, 0.5); }
  e_hit(e) { const t = this.ent(e.tid), y = this.h(e.x, e.z) + (t?.def?.air ? 3.4 : 0.45); this.impact(t, e.x, y, e.z, e.type === 'zelva' || e.type === 'beran' ? 2.2 : 1); if (e.type === 'tenor') { this.P.add(e.x, y, e.z, 0, 0, 0, 0.16, 0.35, 0.6, ROSE, 0.8, 0); this.snd('sklo', e.x, e.z, 0.35, rr(0.9, 1.2)); } else if (e.type === 'hejno') this.snd('kous', e.x, e.z, 0.28, rr(0.9, 1.2)); else if (e.type === 'zelva' || e.type === 'beran') { this.dust(e.x, e.z, 4, 0.7); this.snd('uder', e.x, e.z, 0.7, rr(0.9, 1.1)); } else if (e.type === 'kovar') this.snd('kladivo', e.x, e.z, 0.4); }
  e_charge(e) { this.dust(e.x, e.z, 8, 0.9); this.snd('rozbeh', e.x, e.z, 0.8); const u = this.ent(e.id); if (u) this.v.st(u).chgT = this.v.W.t; }
  e_ram(e) { const y = this.h(e.x, e.z); this.sparks(e.x, y + 0.5, e.z, 16, 7); this.wave(e.x, y, e.z, 2, FIRE, 0.3, 0.5); this.dust(e.x, e.z, 10, 1.1); this.light(e.x, e.z, 3, FIRE, 0.15, 0.6); this.snd('naraz', e.x, e.z, 1, rr(0.95, 1.05)); this.v.shakeAt(e.x, e.z, 0.09); }
  e_flame(e) {
    for (let g = 0; g < 2; g++) { const m = this.gun(e.id, g); if (!m) continue; for (let i = 0; i < 9; i++) { const a = e.a + rr(-0.32, 0.32), s = rr(4.5, 7.5); this.P.add(m.x, m.y, m.z, Math.sin(a) * s, rr(-0.5, 0.7), Math.cos(a) * s, rr(0.34, 0.6), 0.1, rr(0.42, 0.72), FIRE, 0.5, 8, { d: 2.4, wait: i * 0.03, g: -1.4, spin: rr(-2, 2) }); } }
    const x = e.x + Math.sin(e.a) * 1.9, z = e.z + Math.cos(e.a) * 1.9; this.light(x, z, 4.2, FIRE, 0.4, 0.8); if (R() < 0.5) this.v.terrain.decal(x + rr(-0.4, 0.4), z + rr(-0.4, 0.4), 0.8, [0.18, 0, 0, 0.12]); this.snd('plamen', e.x, e.z, 0.5, rr(0.92, 1.08));
  }
  e_slash(e) { const y = this.h(e.x, e.z) + 0.55; for (let i = 0; i < 3; i++) { const o = (i - 1) * 0.16; this.B.add({ x: e.x + Math.cos(e.a) * o, y: y + o * 0.4, z: e.z - Math.sin(e.a) * o }, { x: e.x + Math.sin(e.a) * e.len + Math.cos(e.a) * o, y: y + 0.1, z: e.z + Math.cos(e.a) * e.len - Math.sin(e.a) * o }, 0.1, i === 1 ? ROSE : VIOLET, 0.22, 0, 0.9); } this.light(e.x + Math.sin(e.a) * 1.6, e.z + Math.cos(e.a) * 1.6, 2.6, ROSE, 0.16, 0.4); this.snd('fuga', e.x, e.z, 0.45, rr(0.92, 1.12)); }
  e_beam(e) {
    const a = this.gun(e.id), t = this.mid(e.tid); if (!a || !t) return; const s = e.type === 'sopran', id = e.id, tid = e.tid; this.B.add(() => this.gun(id), () => this.mid(tid), s ? 0.085 : 0.06, s ? ROSE : [1.4, 2.2, 2.8], 0.2); this.impact(this.ent(tid), t.x, t.y, t.z, 0.8); this.flash(t.x, t.y, t.z, 0.4, s ? ROSE : AQUA, 0.13); this.light(t.x, t.z, 2.4, ROSE, 0.16, 0.45);
    if (e.rid) { const r = this.mid(e.rid); if (r) { this.B.add(t, r, 0.055, VIOLET, 0.22); this.flash(r.x, r.y, r.z, 0.28, VIOLET, 0.13); } } this.snd(s ? 'sopran' : 'flazolet', a.x, a.z, 0.42, [1, 1.122, 1.26, 1.498][Math.floor(R() * 4)]);
  }
  e_multi(e) { if (e.type === 'sasanka') { e.ids.forEach((id) => { const a = this.gun(e.id), t = this.mid(id); if (!a || !t) return; this.B.add(a, () => this.mid(id), 0.1, [1.5, 0.5, 0.8], 0.26, 3); this.impact(this.ent(id), t.x, t.y, t.z, 1); this.flash(t.x, t.y, t.z, 0.35, TEAL, 0.12); }); const u = this.ent(e.id); if (u) this.snd('chapadlo', u.x, u.z, 0.5, rr(0.92, 1.1)); return; }
    e.ids.forEach((id, i) => { const a = this.gun(e.id, i), t = this.mid(id); if (!a || !t) return; const eid = e.id; this.B.add(() => this.gun(eid, i), () => this.mid(id), 0.13, i % 2 ? ROSE : [2.2, 1.6, 2.8], 0.3); this.impact(this.ent(id), t.x, t.y, t.z, 1.3); this.flash(t.x, t.y, t.z, 0.6, ROSE, 0.16); this.light(t.x, t.z, 3.4, ROSE, 0.22, 0.6); }); const u = this.ent(e.id); if (u) this.snd('requiem', u.x, u.z, 0.75, [1, 1.189, 0.891, 1.335][Math.floor(R() * 4)]); }
  e_ramp(e) { const u = this.ent(e.id), id = e.id, tid = e.tid; if (!u) return; this.B.add(() => this.gun(id), () => this.mid(tid), 0.05 + e.k * 0.13, [2.4 + e.k * 1.6, 1.2 + e.k * 0.9, 1.6], 0.42, 0, 0.55 + e.k * 0.45); const t = this.mid(tid); if (t) { this.impact(this.ent(tid), t.x, t.y, t.z, 0.4 + e.k); this.light(t.x, t.z, 2 + e.k * 2, ROSE, 0.4, 0.3 + e.k * 0.5); } this.snd('cocka', u.x, u.z, 0.2 + e.k * 0.25, 0.8 + e.k * 0.6); }
  e_canon(e) { const m = this.gun(e.id) || { x: e.x, y: this.h(e.x, e.z) + 0.9, z: e.z }, b = { x: e.x + e.sx * e.len, y: this.h(e.x + e.sx * e.len, e.z + e.sz * e.len) + 0.7, z: e.z + e.sz * e.len }, k = 1 + e.n * 0.55; this.B.add(m, b, 0.16 * k, [ROSE, VIOLET, WHITE][e.n], 0.34 + e.n * 0.08); this.B.add(m, b, 0.42 * k, [0.5, 0.25, 0.6], 0.3, 2, 0.8); for (let i = 1; i < 6; i++) { const q = i / 5; this.light(m.x + (b.x - m.x) * q, m.z + (b.z - m.z) * q, 2.6 * k, ROSE, 0.26, 0.5); this.P.add(m.x + (b.x - m.x) * q, m.y, m.z + (b.z - m.z) * q, rr(-1, 1), rr(0, 1.5), rr(-1, 1), 0.6, 0.06, 0.03, ROSE, 1, 2, { d: 1 }); } this.flash(m.x, m.y, m.z, 0.7 * k, ROSE, 0.14); this.snd('kanon', e.x, e.z, 0.6 + e.n * 0.15, [1, 1.26, 1.5][e.n]); }
  e_chip(e) { const y = this.h(e.x, e.z) + 0.6; this.shards(e.x, y, e.z, 4, 2.2, AMBER, 0.08); if (this.v.near(e.x, e.z, 22)) this.snd('jantar', e.x, e.z, 0.22, rr(0.9, 1.15)); }
  e_drop(e) { void e; }
  e_scrap(e) { const u = this.gun(e.id); const y = this.h(e.x, e.z); if (u) for (let i = 0; i < 4; i++) { const l = 0.55; this.P.add(e.x + rr(-0.4, 0.4), y + 0.1, e.z + rr(-0.4, 0.4), (u.x - e.x) / l, (u.y - y) / l + 2, (u.z - e.z) / l, l, 0.09, 0.05, [0.8, 0.7, 0.6], 1, 4, { g: 7, spin: 12 }); } this.snd('srot', e.x, e.z, 0.3, rr(0.9, 1.1)); }
  e_placed(e) { this.v.flora.clear(Math.floor(e.x - 2.5), Math.floor(e.z - 2.5), 5, 5); this.dust(e.x, e.z, 12, 1.6); const f = this.ent(e.id)?.def.f; this.snd(f === 'priliv' ? 'zasad' : f === 'chor' ? 'zaloz' : 'polozit', e.x, e.z, 0.7); if (f === 'priliv') this.splash(e.x, this.h(e.x, e.z), e.z, 14, 3, TEAL); if (f === 'chor') this.shards(e.x, this.h(e.x, e.z) + 0.2, e.z, 14, 3, ROSE); }
  e_built(e) { const b = this.ent(e.id), y = this.h(e.x, e.z), f = b?.def.f, c = f === 'hut' ? FIRE : f === 'priliv' ? TEAL : ROSE; this.wave(e.x, y, e.z, b.def.size * 0.95, c, 0.8); this.light(e.x, e.z, b.def.size * 1.8, c, 0.8, 0.8); if (f === 'hut') { this.smoke(e.x, y + 1, e.z, 9, 1.3, STEAM, 1.8, 1.2, 0.4); this.sparks(e.x, y + 1, e.z, 20, 5); } else if (f === 'priliv') this.splash(e.x, y + 1, e.z, 26, 5, TEAL); else this.shards(e.x, y + 1.5, e.z, 26, 4, ROSE); this.snd('hotovo_' + f, e.x, e.z, 0.8); }
  e_unit(e) { const y = this.h(e.x, e.z), f = this.ent(e.id)?.def.f; if (f === 'hut') this.smoke(e.x, y + 0.3, e.z, 4, 0.5, STEAM, 0.9, 0.9, 0.4); else if (f === 'priliv') this.splash(e.x, y + 0.2, e.z, 9, 2.6, TEAL); else { this.shards(e.x, y + 0.3, e.z, 8, 2.2, ROSE, 0.08); this.wave(e.x, y, e.z, 1, ROSE, 0.4, 0.7); } }
  e_research(e) { const y = this.h(e.x, e.z) + 2; this.wave(e.x, y - 2, e.z, 3, AMBER, 0.9); this.sparks(e.x, y, e.z, 26, 4, AMBER, 0.9); }
  e_cancel(e) { this.dust(e.x, e.z, 14, 1.8); this.snd('zrusit', e.x, e.z, 0.6); }
  e_cast(e) {
    const y = this.h(e.x, e.z), P = this.P;
    switch (e.a) {
      case 'pritahnout': { const id = e.id, tid = e.tid; for (let i = 0; i < 3; i++) this.B.add(() => this.gun(id), () => this.mid(tid), 0.09, [0.6, 1.4, 3], 0.5, 1); this.light(e.x, e.z, 3, [0.4, 1, 2.6], 0.4, 0.8); this.snd('magnet', e.ux, e.uz, 0.95); break; }
      case 'vabeni': { const id = e.id, tid = e.tid; this.B.add(() => this.gun(id), () => this.mid(tid), 0.4, [1.8, 0.7, 1.6], 1.6, 2, 0.9); this.snd('vabeni', e.ux, e.uz, 0.95); this.v.charmFx = this.v.charmFx || []; break; }
      case 'mlha': for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 3.5; P.add(e.x + Math.sin(a) * r, y + rr(0.2, 1.1), e.z + Math.cos(a) * r, rr(-0.2, 0.2), 0.05, rr(-0.2, 0.2), rr(8, 10.5), 0.9, rr(1.5, 2.3), [0.42, 0.75, 0.78], 0.32, 1, { d: 0.6, spin: rr(-0.2, 0.2) }); } this.snd('mlha', e.x, e.z, 0.9); break;
      case 'ticho': this.wave(e.x, y, e.z, 3.3, [0.7, 0.8, 1.6], 0.7); this.light(e.x, e.z, 5, VIOLET, 0.7, 0.6); this.snd('ticho', e.x, e.z, 0.95); break;
      case 'souzvuk': this.wave(e.x, y, e.z, 4.8, ROSE, 0.9); this.wave(e.x, y, e.z, 3.2, WHITE, 0.7, 0.7); for (let i = 0; i < 34; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 4.4; P.add(e.x + Math.sin(a) * r, y + 0.1, e.z + Math.cos(a) * r, 0, rr(1.4, 2.8), 0, rr(0.7, 1.3), 0.08, 0.03, i % 2 ? ROSE : WHITE, 1, 0); } this.light(e.x, e.z, 7, ROSE, 0.9, 0.9); this.snd('souzvuk', e.x, e.z, 1); break;
      case 'zpev': for (let i = 0; i < 4; i++) P.add(e.x, y + 0.2, e.z, 0, 0, 0, 1.1, 0.8, 7, TEAL, 0.9, 3, { wait: i * 0.16 }); this.light(e.x, e.z, 11, TEAL, 1.2, 1); this.snd('zpevhlubin', e.x, e.z, 0.85); this.v.shakeAt(e.x, e.z, 0.22); break;
      case 'odpich': { const a = Math.atan2(e.x - e.ux, e.z - e.uz); for (let i = 0; i < 60; i++) { const s = rr(4, 11), q = a + rr(-0.2, 0.2); P.add(e.ux + Math.sin(a) * 1.6, this.h(e.ux, e.uz) + 1.6, e.uz + Math.cos(a) * 1.6, Math.sin(q) * s, rr(0, 1.5), Math.cos(q) * s, rr(0.5, 1), 0.2, 0.34, [4.4, 1.4, 0.2], 1, 0, { g: 6, wait: i * 0.008 }); } for (let i = 1; i < 7; i++) this.v.terrain.decal(e.ux + Math.sin(a) * (0.6 + i * 1.1), e.uz + Math.cos(a) * (0.6 + i * 1.1), 1.5, [0.8, 0, 0.3, 1]); this.light(e.ux + Math.sin(a) * 4, e.uz + Math.cos(a) * 4, 8, FIRE, 1.4, 1); this.snd('odpich', e.ux, e.uz, 1.2); this.v.shakeAt(e.ux, e.uz, 0.14); break; }
      case 'finale': this.snd('finale', e.ux, e.uz, 0.75); this.light(e.ux, e.uz, 8, WHITE, 1, 0.8); break;
    }
  }
  e_death(e) { this.v.die(e); }
  e_alert() {}

  /** Trvalé jevy: hořící zem, ticho, finále, kouř z komínů, zranění. */
  update(dt) {
    const { v, P } = this, W = v.W; let j = 0; for (const l of this.lights) { l.t += dt; if (l.t < l.life) this.lights[j++] = l; } this.lights.length = j;
    for (const l of this.lights) { const f = 1 - l.t / l.life, k = f * f * l.k; v.E.lm.add(l.x, l.z, l.r * (0.8 + 0.2 * f), l.c[0] * k * 0.5, l.c[1] * k * 0.5, l.c[2] * k * 0.5); }
    for (const z of W.zones) {
      if (!v.near(z.x, z.z, z.r + 24)) continue; const y = this.h(z.x, z.z); if (!v.all && !W.fog.seesCell(v.team, clamp(z.x, 0, W.map.w - 1), clamp(z.z, 0, W.map.h - 1))) continue;
      if (z.t === 'fire') { const n = z.r * z.r * dt * 11; for (let i = 0; i < n || R() < n - i; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * z.r; this.flames(z.x + Math.sin(a) * r, y, z.z + Math.cos(a) * r, 1, 0.5); if (i > 6) break; } if (R() < dt * 3) this.smoke(z.x, y + 0.5, z.z, 1, 0.8, SMOKE, 1.8, 1.4, 0.3); v.E.lm.add(z.x, z.z, z.r * 2.4, 0.9 * Math.min(1, z.time) * (0.9 + 0.1 * Math.sin(v.time * 23 + z.id)), 0.34 * Math.min(1, z.time), 0.07); }
      else if (z.t === 'silence') { v.O.ring(z.x, z.z, z.r, 0.34, [0.8, 0.9, 1.9], 0.75, 1); v.O.ring(z.x, z.z, z.r * (0.25 + 0.75 * ((v.time * 0.7) % 1)), 0.16, [0.6, 0.6, 1.4], 0.4); if (R() < dt * 16) { const a = R() * 6.28, r = Math.sqrt(R()) * z.r; P.add(z.x + Math.sin(a) * r, y + 1.6, z.z + Math.cos(a) * r, 0, -1.2, 0, 1.1, 0.06, 0.03, VIOLET, 0.8, 0); } v.E.lm.add(z.x, z.z, z.r * 1.4, 0.16, 0.16, 0.42); }
      else if (z.t === 'finale') { const g = this.gun(z.src) || { x: z.x0, y: y + 4, z: z.z0 }; this.B.line(g.x, g.y, g.z, z.x, y, z.z, 0.5 + 0.12 * Math.sin(v.time * 60), [2.6, 2, 2.8], 1, 0); this.B.line(g.x, g.y, g.z, z.x, y, z.z, 1.3, [0.7, 0.3, 0.8], 0.6, 2); this.flash(z.x, y + 0.3, z.z, 1.5, WHITE, 0.09); this.sparks(z.x, y + 0.2, z.z, 3, 7, ROSE, 0.6); this.flames(z.x, y, z.z, 1, 0.9, [2.6, 1.4, 2.4]); v.E.lm.add(z.x, z.z, 7, 1.5, 1.1, 1.5); if (R() < dt * 14) v.terrain.decal(z.x, z.z, 1.2, [0.5, 0, 0, 0.6]); v.shakeAt(z.x, z.z, 0.02); }
      else if (z.t === 'mist') { v.O.ring(z.x, z.z, z.r, 0.12, [0.3, 0.9, 0.85], 0.35, 2); }
    }
  }
}

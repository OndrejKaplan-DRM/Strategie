// Pohled na svět: kamera, pohyb mezi kroky simulace, pózy, trosky, světla, značky.
import * as T from 'three';
import { U } from './glsl.js';
import { setLight } from './engine.js';
import { Models, Batch } from './batch.js';
import { Terrain } from './terrain.js';
import { Flora } from './flora.js';
import { Particles, Beams } from './particles.js';
import { Overlay } from './overlay.js';
import { FX, PAL } from './fx.js';
import { MODELS } from './models/index.js';
import { Contact } from './ao.js';
import { BUILDINGS } from '../data/buildings.js';
import { COLORS } from '../data/factions.js';
import { clamp, lerp, lerpA, sat, smooth, hyp, rng } from '../core/math.js';
import { DT } from '../sim/world.js';
import { weaponRange } from '../sim/combat.js';

const lin = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
export const TEAM_RGB = COLORS.map((c) => lin(c.hex));
let shared = null; export const models = () => (shared ||= new Models(MODELS));
const GLOW = { hut: [0.75, 0.32, 0.08], priliv: [0.1, 0.55, 0.45], chor: [0.6, 0.42, 0.6] };
const AIR_Y = { vzducholod: 3.5, manta: 2.9, leviatan: 4.2, flazolet: 3.1, requiem: 4.0 };
const STRIDE = (r) => 4.5 / (0.45 + r);
/** Drobné jednotky kreslíme o něco větší, aby byly z výšky čitelné. */
export const USCALE = (r) => clamp(1.36 - (r - 0.4) * 0.42, 1.04, 1.36);

/** Načte povrchy a modely, které partie potřebuje. */
export const prepare = (E, W, step) => Promise.all([E.ground(W.map.biome), models().load(View.need(W), step)]);

export class View {
  constructor(E, W, o = {}) {
    this.E = E; this.W = W; this.team = o.team ?? 0; this.me = o.me ?? 0; this.time = 0; this.audio = o.audio || null; this.q = { flora: true, shadows: true, ...(o.q || {}) };
    this.terrain = new Terrain(E.r, W.map, E.gnd.get(W.map.biome)); this.flora = new Flora(W.map, this.terrain.bio); this.models = models(); this.batch = new Batch(this.models, { rows: 96 }); this.ao = new Contact();
    this.P = new Particles(o.particles || 5000); this.B = new Beams(); this.O = new Overlay(); this.fxScene = new T.Scene(); this.fxScene.add(this.B.mesh, this.P.mesh); this.fx = new FX(this);
    this.s = new Map(); this.corpses = []; this.ghosts = new Map(); this.cam = { x: W.map.w / 2, z: W.map.h / 2, d: 38, td: 38, sh: 0, yaw: 0, p: null }; this.sel = new Set(); this.hover = 0; this.marks = []; this.place = null; this.shakeK = 1; this.box = { x0: 0, x1: 0, z0: 0, z1: 0 }; this.ray = new T.Raycaster();
    this.all = !!(W.opt.reveal || o.all); this.props(); if (this.all) this.terrain.revealAll(); else this.terrain.updateFog(W.fog, this.team, 0, true);
    for (const b of W.builds) this.ground(b, true); for (const w of W.wells) this.flora.clear(w.cx, w.cz, 3, 3); for (const t of W.trees) this.flora.clear(t.cx, t.cz, 1, 1);
    this.lodT = 0; this.stats = {};
  }
  /** Předem vyrobí modely frakcí, které hrají, aby se hra nezasekla při prvním použití. */
  static need(W) { const l = ['ruda', 'pramen', 'skala', 'skala2', 'skala3', 'vrak', 'kost', 'zebro', 'fulgurit', 'kamen1', 'kamen2', 'kamen3', 'kamen4', 'utes1', 'utes2', 'utes3']; for (const p of W.players) { for (const k in MODELS) if (MODELS[k] && (BUILDINGS[k]?.f === p.faction)) l.push(k); l.push(...p.F.build.flatMap((b) => BUILDINGS[b].train || [])); } return [...new Set(l)]; }
  /** Skály, vraky a kosti: jejich barvu určuje krajina. Kreslí se jen to, co je v záběru. */
  props() {
    const { W } = this, m = W.map, R = rng(m.seed * 19 + 3), H = (x, z) => m.heightAt(clamp(x, 0, m.w), clamp(z, 0, m.h)), tint = this.terrain.bio.skala.map((c) => c * 1.12), L = (this.rocks = []), put = (type, x, z, dy, s, yaw = R() * 6.28, r = 1, tilt = 0) => L.push({ type, x, y: H(x, z) + dy, z, gy: H(x, z), yaw, pitch: (R() - 0.5) * tilt, roll: (R() - 0.5) * tilt, s, team: tint, anim: null, r });
    for (const p of m.props) { const v = R(), t = p.t === 'skala' ? (v < 0.3 ? 'skala' : v < 0.55 ? 'skala2' : v < 0.8 ? 'skala3' : 'vrak') : p.t; put(t, p.x, p.z, t === 'vrak' ? 0 : -0.08, p.s * (p.t === 'skala' ? p.r * (t === 'vrak' ? 0.95 : 0.92) : p.t === 'kost' ? p.r * 0.95 : p.t === 'fulgurit' ? 0.95 : 1), p.rot + p.x, 3); if (p.t === 'skala') for (let i = 0; i < 4; i++) { const a = R() * 6.28, d = p.r * (0.9 + R() * 0.7); put('kamen' + (1 + (R() * 4 | 0)), p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, -0.12, 0.25 + R() * 0.4, undefined, 1, 0.5); } }
    // balvany a římsy podél útesů, suť u jejich paty
    const G = (x, z) => [H(x + 0.6, z) - H(x - 0.6, z), H(x, z + 0.6) - H(x, z - 0.6)]; for (let z = 1; z < m.h - 1; z++) for (let x = 1; x < m.w - 1; x++) { const X = x + R(), Z = z + R(), [hx, hz] = G(X, Z), sl = hyp(hx, hz); if (sl < 0.85) continue; const k = R(), dn = Math.atan2(-hx, -hz); if (m.lev[z * m.w + x] === 0 && H(X, Z) < -0.9) continue; if (k < 0.07 && sl > 1.5) put(k < 0.025 ? 'utes1' : k < 0.05 ? 'utes2' : 'utes3', X, Z, -0.75, 0.62 + R() * 0.4, dn + (R() - 0.5) * 0.5, 2.5, 0.15); else if (k < 0.34) put('kamen' + (1 + (R() * 4 | 0)), X - Math.sin(dn) * -0.4, Z + Math.cos(dn) * 0.4, -0.2, 0.45 + R() * 0.75, undefined, 1.2, 0.7); }
    for (const w of W.wells) for (let i = 0; i < 5; i++) { const a = R() * 6.28, d = 1.9 + R() * 0.6; put('kamen' + (1 + (R() * 4 | 0)), w.x + Math.sin(a) * d, w.z + Math.cos(a) * d, -0.12, 0.2 + R() * 0.35, undefined, 1, 0.5); }
  }
  /** Otisk pod stavbou: struska, útes, skelný prach. */
  ground(b, quick) { const s = b.def.size, f = b.def.f, v = f === 'hut' ? [0, 0, 0.62, 0] : f === 'priliv' ? [0, 0.62, 0, 0] : [0, 0, 0.2, 0]; for (let i = 0; i < (quick ? 3 : 2); i++) this.terrain.decal(b.x + (Math.random() - 0.5) * s * 0.4, b.z + (Math.random() - 0.5) * s * 0.4, s * (f === 'priliv' ? 0.95 : 0.78), v); this.flora.clear(b.cx, b.cz, b.size, b.size); }
  st(e) { let s = this.s.get(e.id); if (!s) this.s.set(e.id, (s = { w: e.seed * 6, v: 0, wv: e.seed * 9, T: 0, s: e.seed, hp: 1, cast: 0, k: -1, y: 0, flash: 0, set: 0, off: -1, frame: -9, prod: 0, aim: 0, tilt: 0, roll: 0, anim: { w: 0, v: 0, k: -1, T: 0, s: e.seed, work: 0, carry: 0, aim: 0, set: 0, hp: 1, cast: 0, chg: 0, prod: 0, lock: 0, alt: 0 } })); return s; }
  near(x, z, m = 0) { const b = this.box; return x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m; }
  shakeAt(x, z, k) { const d = hyp(x - this.cam.x, z - this.cam.z); this.cam.sh = Math.min(0.4, this.cam.sh + k * sat(1.3 - d / 26)); }
  /** Aktuální vykreslená poloha. */
  pos(e) { const s = this.s.get(e.id); if (s && s.frame === this.fr) return { x: s.x, y: s.gy + s.alt, z: s.z, h: s.H }; const y = this.W.map.heightAt(e.x, e.z), a = e.def?.air ? AIR_Y[e.type] || 3 : 0; return { x: e.x, y: y + a, z: e.z, h: e.kind === 'b' ? e.def.h * 0.8 : e.def?.air ? 0.4 : e.r * 1.7 + 0.35 }; }
  /** Ústí zbraně podle poslední vykreslené pózy. */
  muzzle(e, alt = 0) {
    const s = this.s.get(e.id), d = MODELS[e.type], m = d?.muzzle; if (!m || !s || s.off < 0 || this.fr - s.frame > 1) { const p = this.pos(e); return { x: p.x, y: p.y + p.h * 0.6, z: p.z }; }
    let b = m[0]; if (alt && e.type === 'requiem') b += alt; if (d.muzzle2 !== undefined && e.alt) b = d.muzzle2; const D = this.batch.data, o = s.off + b * 12, x = m[1], y = m[2], z = m[3]; return { x: D[o] * x + D[o + 1] * y + D[o + 2] * z + D[o + 3], y: D[o + 4] * x + D[o + 5] * y + D[o + 6] * z + D[o + 7], z: D[o + 8] * x + D[o + 9] * y + D[o + 10] * z + D[o + 11] };
  }
  // ── kamera ──
  updateCam(dt) {
    const c = this.cam, E = this.E, m = this.W.map; c.d += (c.td - c.d) * Math.min(1, dt * 9); c.sh *= Math.exp(-dt * 6.5); const p = c.p ?? lerp(0.74, 1.0, smooth(16, 46, c.d)); c.x = clamp(c.x, 2, m.w - 2); c.z = clamp(c.z, 2, m.h + 1);
    const gy = (c.gy = c.gy === undefined ? m.heightAt(c.x, clamp(c.z, 0, m.h)) : c.gy + (m.heightAt(c.x, clamp(c.z, 0, m.h)) - c.gy) * Math.min(1, dt * 4)), s = c.sh * this.shakeK, t = this.time * 37, ox = Math.sin(t) * s, oy = Math.cos(t * 1.3) * s; const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), D = Math.cos(p) * c.d;
    E.cam.position.set(c.x + ox + sy * D, gy + Math.sin(p) * c.d + oy, c.z + cy * D); E.cam.lookAt(c.x + ox, gy, c.z); E.cam.near = Math.max(1, c.d * 0.25); E.cam.far = c.d * 3 + 40; E.cam.updateProjectionMatrix(); E.cam.updateMatrixWorld(); U.uCam.value.copy(E.cam.position);
    const b = this.box; b.x0 = b.z0 = 1e9; b.x1 = b.z1 = -1e9; this.poly = []; for (const [x, y] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const g = this.pick(x, y, gy) || { x: c.x, z: c.z }; this.poly.push(g); b.x0 = Math.min(b.x0, g.x); b.x1 = Math.max(b.x1, g.x); b.z0 = Math.min(b.z0, g.z); b.z1 = Math.max(b.z1, g.z); }
  }
  /** Bod na rovině y pod souřadnicí obrazovky (-1..1). */
  pick(nx, ny, y) { const c = this.E.cam, v = new T.Vector3(nx, ny, 0.5).unproject(c).sub(c.position); if (v.y > -0.02) v.y = -0.02; const t = (y - c.position.y) / v.y; return { x: c.position.x + v.x * t, z: c.position.z + v.z * t }; }
  /** Bod na terénu (několik kroků směrem k výšce). */
  pickGround(nx, ny) { const m = this.W.map; let y = this.cam.gy || 0, g = null; for (let i = 0; i < 5; i++) { g = this.pick(nx, ny, y); y = m.heightAt(clamp(g.x, 0, m.w), clamp(g.z, 0, m.h)); } return g; }
  project(x, y, z) { const v = new T.Vector3(x, y, z).project(this.E.cam); return { x: (v.x * 0.5 + 0.5) * this.E.cssW, y: (0.5 - v.y * 0.5) * this.E.cssH, z: v.z }; }
  /** Entita pod kurzorem (souřadnice v px). */
  pickEnt(px, py) {
    const W = this.W; let best = null, bs = 1e9; const nx = (px / this.E.cssW) * 2 - 1, ny = 1 - (py / this.E.cssH) * 2, g = this.pickGround(nx, ny);
    for (const u of W.units) { if (u.dead || !this.near(u.x, u.z, 5) || !(this.all || W.fog.sees(this.team, u))) continue; const p = this.pos(u), q = this.project(p.x, p.y + p.h * 0.5, p.z), k = this.project(p.x + u.r + 0.25, p.y + p.h * 0.5, p.z), R = Math.max(15, Math.abs(k.x - q.x) * 1.15), d = hyp(q.x - px, q.y - py); if (d < R && d / R < bs) { bs = d / R; best = u; } }
    if (best) return best;
    for (const b of W.builds) { if (b.dead) continue; const s = b.size / 2, sees = this.all || W.fog.sees(this.team, b) || this.ghosts.has(b.id); if (sees && Math.abs(g.x - b.x) < s && Math.abs(g.z - b.z) < s) return b; } for (const b of W.builds) { if (b.dead || !this.near(b.x, b.z, 3) || !(this.all || W.fog.sees(this.team, b) || this.ghosts.has(b.id))) continue; const y = this.W.map.heightAt(b.x, b.z), t = this.project(b.x, y + b.def.h * 0.75, b.z), l = this.project(b.x - b.size * 0.36, y, b.z); if (Math.abs(px - t.x) < Math.abs(t.x - l.x) && py > t.y && py < l.y) return b; }
    for (const t of W.trees) if (hyp(t.x - g.x, t.z - g.z) < 0.95 || hyp(t.x - g.x, t.z - 0.9 - g.z) < 0.7) return t; for (const w of W.wells) if (!w.taken && hyp(w.x - g.x, w.z - g.z) < 1.6) return w; return null;
  }

  // ── snímek ──
  frame(dt, al = 1, camDt = dt) {
    const { W, E, P, O } = this, t = W.t + (al - 1) * DT; this.time += dt; P.time = U.uTime.value = this.time; this.fr = (this.fr || 0);
    for (const e of W.events) this.fx.on(e); this.fr++;
    const L = W.light, lt = L.t; if (!L.stop) L.t = lt + (al - 1) * DT; setLight(L); this.updateCam(camDt); if (!this.all) this.terrain.updateFog(W.fog, this.team, dt); const c = this.cam; E.lm.begin(c.x, c.z - 2, clamp(c.d * 1.9, 40, 104)); O.begin(); const B = this.batch; B.begin(); this.ao.begin(); for (const r of this.rocks) if (this.near(r.x, r.z, r.r + 1)) B.add(r); this.night = 1 - L.at(c.x, c.z);
    for (const b of W.builds) this.drawBuilding(b, dt, t); for (const u of W.units) this.drawUnit(u, dt, al, t);
    for (const r of W.trees) { if (!this.near(r.x, r.z, 2)) continue; const k = clamp(r.amt / 1100, 0, 1.15), y = W.map.heightAt(r.x, r.z); B.add({ type: 'ruda', x: r.x, y: y - 0.04, z: r.z, yaw: r.seed * 6.28, s: 0.98 + r.seed * 0.24, team: [1, 1, 1], anim: { hp: k } }); this.ao.add(r.x, r.z, 1.3, 1.3, 0, 0.55); }
    for (const w of W.wells) { if (w.taken && this.W.ents.get(w.taken)?.ready) continue; if (!this.near(w.x, w.z, 3)) continue; const y = W.map.heightAt(w.x, w.z), l = 1 - L.at(w.x, w.z); B.add({ type: 'pramen', x: w.x, y: y - 0.05, z: w.z, yaw: w.seed * 6, team: [1, 1, 1], anim: null, glow: 0.75 + 0.25 * Math.sin(this.time * 1.7 + w.seed * 5) }); this.ao.add(w.x, w.z, 2, 2, 0, 0.4); E.lm.add(w.x, w.z, 1.6, 0.3, 0.1, 0.02); if (Math.random() < dt * (5 + l * 7)) P.add(w.x + (Math.random() - 0.5) * 0.4, y + 0.55, w.z + (Math.random() - 0.5) * 0.4, 0.22, 1.25, 0.1, 2.8, 0.26, 1.15, PAL.STEAM, 0.2 + 0.12 * l, 1, { d: 0.45, spin: 0.4 }); }
    this.drawShots(t); this.drawCorpses(dt); this.fx.update(dt); this.markers(dt); this.extra?.(dt); this.motes(dt); if (this.place) this.drawPlace();
    B.end(); this.ao.end(); this.B.update(dt); P.flush(); this.terrain.flush(dt); O.end(E.W, E.H, E.W / E.cssW); L.t = lt; if (this.fr % 240 === 0) for (const [id, s] of this.s) if (this.fr - s.frame > 900 && !W.ents.has(id)) this.s.delete(id);
  }
  render() {
    const { E } = this, r = E.r; E.glow = 1 - 0.42 * sat(1 - this.night); E.lm.draw(r); if (this.q.shadows) { E.sh.region(this.box, this.cam.gy || 0); E.sh.draw([this.terrain.shadow, this.batch.shadow2]); } E.start(0x020304); E.draw(this.batch.scene); E.draw(this.terrain.scene); E.draw(this.ao.scene); if (this.q.flora) E.draw(this.flora.scene); if (this.q.shadows) E.draw(this.batch.shadow); E.draw(this.terrain.water); E.draw(this.O.scene); E.draw(this.fxScene); if (this.ghostB) E.draw(this.ghostB.scene); E.draw(this.O.top); this.stats = { calls: r.info.render.calls, tris: r.info.render.triangles }; if (this.hook) this.hook(E); E.finish();
  }
  drawUnit(u, dt, al, t) {
    if (u.dead) return; const W = this.W; const mine = W.players[u.owner].team === this.team; if (!mine && !W.fog.sees(this.team, u) && !this.all) return; const x = lerp(u.px, u.x, al), z = lerp(u.pz, u.z, al), s = this.st(u); if (!this.near(x, z, u.r + 2.5)) { s.w += u.speed * dt * STRIDE(u.r); s.x = x; s.z = z; return; }
    const d = u.def, a = s.anim, E = this.E, m = this.models.get(u.type); s.x = x; s.z = z; s.gy = W.map.heightAt(x, z); const T0 = this.time; s.frame = this.fr; const sp = u.stun > 0 ? 0 : u.speed; s.v += (sat(sp / (d.speed * 0.8)) - s.v) * Math.min(1, dt * 9); s.w += sp * dt * STRIDE(u.r); s.wv += dt * (2.6 + s.v * 6.5); s.T += dt * (u.stun > 0 ? 0 : 1);
    s.alt = d.air ? (AIR_Y[u.type] || 3) + Math.sin(T0 * 0.9 + u.seed * 9) * 0.12 : 0; if (d.air && t - u.born < 1) s.alt *= smooth(0, 1, t - u.born); const SC = USCALE(u.r); s.H = d.air ? Math.max(0.3, u.r * 0.35) : Math.max(0.8, m.H * 0.72 * SC);
    const w = d.w, dur = w ? clamp(w.cd * 0.92, 0.35, 1.1) : 1, k = (t - u.atkT) / dur; a.k = k >= 0 && k < 1 ? k : -1; if (u.volley) a.k = clamp((t - u.atkT) * 1.2, 0, 0.6); if (k >= 0 && k < 0.05 && !s.sw) { s.alt2 = !s.alt2; s.sw = true; } else if (k > 0.2 || k < 0) s.sw = false; a.alt = s.alt2 ? 1 : 0; if (u.kind === 'u') u.alt = s.alt2;
    a.w = s.w; a.v = s.v; a.T = s.T + u.seed * 20; a.work = (u.order.t === 'gather' && u.gs === 1) || t - (u.work || -9) < 0.25 ? 1 : 0; a.carry = u.carry > 0 ? 1 : 0; s.hp += (u.hp / u.hpMax - s.hp) * Math.min(1, dt * 6); a.hp = u.hp / u.hpMax; a.set = smooth(0, 1, u.setup || 0); s.cast += ((u.casting > 0 || t - u.atkT < 0.5 && !w ? 1 : 0) - s.cast) * Math.min(1, dt * 8); a.cast = s.cast; a.chg = u.charging ? 1 : 0;
    if (u.r > 0.6 && !d.air) { const f = u.face, c = Math.sin(f) * u.r, q = Math.cos(f) * u.r, h1 = W.map.heightAt(x + c, z + q), h2 = W.map.heightAt(x - c, z - q), h3 = W.map.heightAt(x + q, z - c), h4 = W.map.heightAt(x - q, z + c); s.tilt += (Math.atan2(h2 - h1, 2 * u.r) - s.tilt) * Math.min(1, dt * 7); s.roll += (Math.atan2(h3 - h4, 2 * u.r) - s.roll) * Math.min(1, dt * 7); } const yaw = lerpA(u.pface, u.face, al);
    if (d.air) { const tr = Math.atan2(Math.sin(u.face - u.pface), Math.cos(u.face - u.pface)) / DT; s.roll += (clamp(-tr * 0.22, -0.5, 0.5) * s.v - s.roll) * Math.min(1, dt * 4); s.tilt = 0; }
    const hid = u.hidden, fl = Math.max(0, 1 - (t - u.hurtT) * 9), V = { type: u.type, s: SC, x, y: s.gy + s.alt, gy: s.gy, z, yaw, pitch: s.tilt, roll: s.roll, team: TEAM_RGB[W.players[u.owner].color], flash: fl * 0.24 + (u.shineT && t - u.shineT < 0.4 ? 0.5 : 0), wave: s.wv, anim: a, glow: u.mute > 0 ? 0.15 : u.stun > 0 ? 0.5 + 0.5 * Math.sin(T0 * 30) : 1, cut: hid ? 3 : 0, prog: hid ? 0.42 + 0.06 * Math.sin(T0 * 3 + u.seed * 9) : 1, post: (P, o) => { s.off = o; } };
    if (t - u.born < 0.6 && d.f !== 'hut') { V.cut = d.f === 'chor' ? 3 : 2; V.prog = (t - u.born) / 0.6; } this.batch.add(V); this.ao.add(x, z, u.r * 1.75 * (d.air ? 1.15 : 1), u.r * 1.75 * (d.air ? 1.15 : 1), yaw, d.air ? 0.3 : 0.72);
    const g = GLOW[d.f], q = 0.32 + (d.sup > 4 ? 0.8 : 0); E.lm.add(x, z, u.r * 2.4 + 0.9, g[0] * q, g[1] * q, g[2] * q);
    if (u.lesk > 1 && t - (u.leskT || -9) < 0.3) this.O.ring(x, z, u.r + 0.32, 0.1, [0.7, 1.5, 1.9], (1 - (t - u.leskT) / 0.3) * 0.8);
    if (u.slow > 0 && Math.random() < dt * 6) this.P.add(x + (Math.random() - 0.5) * u.r * 2, s.gy + s.alt + 0.2, z + (Math.random() - 0.5) * u.r * 2, 0, 0.8, 0, 0.7, 0.07, 0.12, [0.3, 0.9, 1.4], 0.8, 0); if (u.charm && Math.random() < dt * 14) this.P.add(x + (Math.random() - 0.5) * u.r * 2, s.gy + s.alt + 0.9, z + (Math.random() - 0.5) * u.r * 2, 0, 0.7, 0, 0.8, 0.08, 0.03, PAL.ROSE, 1, 0); if (u.stun > 0 && Math.random() < dt * 20) this.fx.sparks(x, s.gy + s.alt + s.H, z, 1, 2, [0.8, 1.6, 3], 0.3);
    if (a.work && d.worker && u.order.t !== 'gather' && Math.random() < dt * 5) { const f = u.face; this.fx.sparks(x + Math.sin(f) * 0.6, s.gy + 0.6, z + Math.cos(f) * 0.6, 3, 3, d.f === 'hut' ? PAL.HOT : d.f === 'chor' ? PAL.ROSE : PAL.TEAL, 0.35); if (Math.random() < 0.35) this.fx.snd('kladivo', x, z, 0.24, 0.9 + Math.random() * 0.25); }
    if (d.f === 'hut' && u.r > 0.4 && this.near(x, z) && Math.random() < dt * (u.r > 1 ? 5 : 1.4)) this.P.add(x - Math.sin(yaw) * u.r * 0.45, s.gy + s.alt + (d.air ? 0.2 : s.H * 1.15), z - Math.cos(yaw) * u.r * 0.45, 0, 0.9, 0, 1.2, 0.09 + u.r * 0.06, 0.24 + u.r * 0.2, u.r > 1 ? PAL.SMOKE : PAL.STEAM, 0.28, 1, { d: 0.5 }); if (!d.air && u.r > 0.6 && s.v > 0.5 && Math.random() < dt * 5) this.P.add(x, s.gy + 0.08, z, (Math.random() - 0.5) * 0.6, 0.25, (Math.random() - 0.5) * 0.6, 1, u.r * 0.3, u.r * 0.7, PAL.DUST, 0.25, 1, { d: 1 }); if (u.hp < u.hpMax * 0.35 && d.f !== 'priliv' && Math.random() < dt * 4) this.fx.smoke(x, s.gy + s.alt + s.H * 0.7, z, 1, 0.3 + u.r * 0.2, PAL.SMOKE, 1.1, 1.2, 0.4);
    const sel = this.sel.has(u.id), hv = this.hover === u.id; if (sel || hv) { const c = u.owner === this.me ? [0.35, 1.5, 0.45] : mine ? [0.4, 1, 1.5] : [1.7, 0.25, 0.12]; this.O.ring(x, z, u.r + 0.22, 0.13, c, sel ? 0.95 : 0.45); if (sel && d.air) this.B.line(x, s.gy + 0.1, z, x, s.gy + s.alt - 0.2, z, 0.025, c, 0.35, 0); }
    if (this.barsAll === 'none') return;
    const hurt = u.hp < u.hpMax - 0.5 || (u.leskMax && u.lesk < u.leskMax * 0.98 && t - u.hurtT < 8); if (sel || hv || (this.barsAll && this.barsAll !== 'sel') || (hurt && t - u.hurtT < 6)) this.O.bar(x, s.gy + s.alt + s.H + (d.air ? 0.9 : 0.42), z, clamp(26 + u.r * 26, 32, 84), sat(u.hp / u.hpMax), u.leskMax ? sat(u.lesk / u.leskMax) : -1, u.enMax && sel ? u.en / u.enMax : -1, u.r > 0.7 ? 4 : 0);
  }
  drawBuilding(b, dt, t) {
    if (b.dead) return; const W = this.W, mine = W.players[b.owner].team === this.team, sees = mine || this.all || W.fog.sees(this.team, b); if (sees && !mine) this.ghosts.set(b.id, { type: b.type }); if (!sees && !this.ghosts.has(b.id)) return; const s = this.st(b), d = b.def; if (!this.near(b.x, b.z, d.size)) return;
    if (s.gy === undefined || !s.init) { s.gy = W.map.heightAt(b.x, b.z); s.init = true; if (!b.ready) this.ground(b); } s.frame = this.fr; s.x = b.x; s.z = b.z; s.alt = 0; s.H = d.h * 0.8; const a = s.anim, E = this.E; const live = sees; s.T += dt * (live && b.ready && b.mute <= 0 ? 1 : 0.15); a.T = s.T + b.seed * 20; const pr = b.queue.length > 0 && !b.block && live ? 1 : 0; a.prod = b.ready ? pr : 0; a.aim = b.aim; a.lock = b.tgt ? 1 : 0; const dur = d.w ? clamp(d.w.cd * 0.92, 0.3, 1) : 1, k = (t - b.atkT) / dur; a.k = k >= 0 && k < 1 ? k : -1; if (k >= 0 && k < 0.05 && !s.sw) { s.alt2 = !s.alt2; s.sw = true; } else if (k > 0.2) s.sw = false; a.alt = s.alt2 ? 1 : 0; b.alt = s.alt2;
    const V = { type: b.type, x: b.x, y: s.gy, z: b.z, yaw: 0, team: TEAM_RGB[W.players[b.owner].color], flash: Math.max(0, 1 - (t - b.hurtT) * 8) * 0.16, wave: this.time * 1.7 + b.seed * 9, anim: a, glow: b.mute > 0 ? 0.1 : 1, post: (P, o) => { s.off = o; } };
    if (!b.ready) { const p = b.prog; if (d.f === 'hut') { V.cut = 1; V.prog = 0.15 + p * (d.h + 0.6); } else if (d.f === 'priliv') { V.s = 0.3 + 0.7 * smooth(0, 1, p) + Math.sin(this.time * 3) * 0.012; V.cut = p < 0.25 ? 2 : 0; V.prog = 0.35 + p * 2.8; V.glow = 0.4 + p * 0.6; } else { V.cut = 3; V.prog = 0.05 + p * 0.97; V.glow = 0.5 + p * 0.5; } if (live && Math.random() < dt * 5) { const q = Math.random() * 6.28, r = d.size * 0.42, y = s.gy + p * d.h; if (d.f === 'hut') { if (b.builders || t - b.hurtT > 0) this.fx.sparks(b.x + Math.sin(q) * r, y, b.z + Math.cos(q) * r, 2, 2.4, PAL.HOT, 0.4); } else this.P.add(b.x + Math.sin(q) * r, s.gy + Math.random() * d.h, b.z + Math.cos(q) * r, 0, 0.8, 0, 1.1, 0.06, 0.03, d.f === 'chor' ? PAL.ROSE : PAL.TEAL, 1, 0); } }
    this.batch.add(V); this.ao.add(b.x, b.z, d.size * 0.66, d.size * 0.66, 0, 0.7 * (b.ready ? 1 : 0.3 + 0.7 * b.prog), 1); const lp = MODELS[b.type].lamp; if (lp && live && b.ready) { const c = lp.length > 3 ? [lp[3], lp[4], lp[5]] : [1, 0.46, 0.13], f = b.mute > 0 ? 0.1 : d.f === 'hut' ? 0.86 + 0.14 * Math.sin(this.time * 11 + b.seed * 9) * Math.sin(this.time * 7.3) : 0.9 + 0.1 * Math.sin(this.time * 1.6 + b.seed * 9), q = 0.62 * f; E.lm.add(b.x + lp[0], b.z + 0.6, lp[2], c[0] * q, c[1] * q, c[2] * q); }
    if (d.light && b.ready && live) { const q = this.time * 1.1, r = d.light; E.lm.add(b.x, b.z, r * 1.12, 0.42, 0.34, 0.26); for (const o of [0, Math.PI]) for (let i = 1; i < 4; i++) E.lm.add(b.x + Math.sin(q + o) * i * 1.9, b.z + Math.cos(q + o) * i * 1.9, 1.2 + i * 0.75, 0.42, 0.36, 0.24); if (mine && !this.sel.has(b.id)) { const nt = 1 - W.light.at(b.x, b.z), al = this.place ? 0.4 : 0.13 * nt; if (al > 0.02) this.O.ring(b.x, b.z, r, 0.09, [1.3, 1, 0.7], al, 2); } }
    if (b.ready && live && this.near(b.x, b.z, 1)) { const sm = MODELS[b.type].smoke; if (sm) for (const [x, y, z, r] of sm) if (Math.random() < dt * (a.prod ? 6 : 2.4) * r) this.P.add(b.x + x, s.gy + y, b.z + z, 0.25, 1.1, 0.12, 2.6, 0.2 * r, 0.75 * r, PAL.SMOKE, 0.42, 1, { d: 0.35, spin: 0.3 }); if (d.f === 'priliv' && Math.random() < dt * 1.6) this.P.add(b.x + (Math.random() - 0.5) * d.size * 0.7, s.gy + 0.6 + Math.random(), b.z + (Math.random() - 0.5) * d.size * 0.7, 0, 0.75, 0, 2.2, 0.05, 0.09, PAL.TEAL, 0.5, 0, { d: 0.1 }); if (d.f === 'chor' && Math.random() < dt * 1.4) this.P.add(b.x + (Math.random() - 0.5) * d.size * 0.8, s.gy + Math.random() * d.h, b.z + (Math.random() - 0.5) * d.size * 0.8, 0, 0.12, 0, 0.9, 0.02, 0.09, PAL.WHITE, 0.8, 0); if (d.well && a) { const l = 1 - W.light.at(b.x, b.z); if (Math.random() < dt * 4 * l) this.P.add(b.x + (Math.random() - 0.5) * 2.6, s.gy + 2.6, b.z + (Math.random() - 0.5) * 2.6, 0, -0.9, 0, 1, 0.05, 0.03, PAL.AQUA, 0.9, 0); } }
    const hp = b.hp / b.hpMax; if (b.ready && live && hp < 0.62) { const n = dt * (hp < 0.3 ? 26 : 8); if (Math.random() < n) { const i = Math.floor(Math.random() * (hp < 0.3 ? 4 : 2)), q = b.seed * 9 + i * 2.1, r = d.size * 0.27; const x = b.x + Math.sin(q) * r, z = b.z + Math.cos(q) * r, y = s.gy + d.h * 0.42; if (d.f === 'priliv') this.fx.splash(x, y, z, 1, 1.8, PAL.TEAL, 0.08); else this.fx.flames(x, y, z, 1, hp < 0.3 ? 0.88 : 0.64, d.f === 'chor' ? [2.2, 0.8, 1.9] : PAL.FIRE); if (Math.random() < 0.3) this.fx.smoke(x, y + 0.5, z, 1, 0.6, PAL.SMOKE, 2, 1.6, 0.4); } E.lm.add(b.x, b.z, d.size, 0.4 * (1 - hp), 0.13 * (1 - hp), 0.03); }
    if (t - (s.pulse || -9) > 0.8 && d.light && b.ready) { s.pulse = t; } const sel = this.sel.has(b.id), hv = this.hover === b.id; if (sel || hv) { const c = b.owner === this.me ? [0.35, 1.5, 0.45] : mine ? [0.4, 1, 1.5] : [1.7, 0.25, 0.12]; this.O.ring(b.x, b.z, d.size * 0.62, 0.16, c, sel ? 0.95 : 0.4); if (sel && d.w) this.O.ring(b.x, b.z, weaponRange(W, b) + b.r, 0.08, [1.4, 0.7, 0.3], 0.4, 1); if (sel && d.light) this.O.ring(b.x, b.z, d.light, 0.12, [1.6, 1.2, 0.7], 0.5, 1); if (sel && b.rally && b.owner === this.me) { const r = b.rally, y = W.map.heightAt(r.x, r.z); this.O.ring(r.x, r.z, 0.45 + 0.08 * Math.sin(this.time * 5), 0.12, [0.35, 1.5, 0.45], 0.8); this.B.line(b.x, s.gy + 0.4, b.z, r.x, y + 0.15, r.z, 0.05, [0.3, 1.3, 0.4], 0.5, 0); } } if (this.barsAll !== 'none' && live && (sel || hv || !b.ready || (hp < 0.999 && t - b.hurtT < 8) || (b.leskMax && b.lesk < b.leskMax * 0.98 && t - b.hurtT < 8))) this.O.bar(b.x, s.gy + d.h + 0.5, b.z, 34 + d.size * 13, sat(hp), b.leskMax ? sat(b.lesk / b.leskMax) : -1, b.ready ? -1 : b.prog, 6);
  }
  drawShots(t) {
    const W = this.W; for (const s of W.shots) {
      const k = clamp((s.t + (t - W.t)) / s.dur, 0, 1), g = s.g || { x: s.x0, y: 1, z: s.z0 }; const tg = s.tid && W.get(s.tid), tp = tg ? this.pos(tg) : null, tx = tp ? tp.x : s.tx, tz = tp ? tp.z : s.tz, ty = tp ? tp.y + tp.h * 0.5 : W.map.heightAt(clamp(s.tx, 0, W.map.w), clamp(s.tz, 0, W.map.h)) + (s.tAir ? 3.3 : 0.15), x = lerp(g.x, tx, k), z = lerp(g.z, tz, k); let y = lerp(g.y, ty, k); if (!this.near(x, z, 4) || (!this.all && !W.fog.seesCell(this.team, clamp(x, 0, W.map.w - 1), clamp(z, 0, W.map.h - 1)))) continue; const L = this.E.lm;
      const back = (d) => { const q = Math.max(0, k - d / Math.max(1, hyp(tx - g.x, tz - g.z))); return [lerp(g.x, tx, q), lerp(g.y, ty, q), lerp(g.z, tz, q)]; };
      switch (s.proj) {
        case 'nyt': case 'nyt2': { const b = back(s.proj === 'nyt' ? 0.8 : 1.1); this.B.line(b[0], b[1], b[2], x, y, z, s.proj === 'nyt' ? 0.05 : 0.075, [3.6, 1.8, 0.5]); break; }
        case 'osten': { const b = back(0.7); this.B.line(b[0], b[1], b[2], x, y, z, 0.07, [1.6, 0.9, 2.8]); this.B.line(b[0], b[1], b[2], x, y, z, 0.03, [2, 3, 2.8]); break; }
        case 'granat': y += Math.sin(k * Math.PI) * hyp(tx - g.x, tz - g.z) * 0.3; this.P.add(x, y, z, 0, 0, 0, 0.12, 0.17, 0.12, [0.5, 0.4, 0.35], 1, 0); this.P.add(x, y, z, 0, 0.1, 0, 0.6, 0.08, 0.26, PAL.SMOKE, 0.4, 1); L.add(x, z, 1.4, 0.4, 0.2, 0.05); break;
        case 'lava': y += Math.sin(k * Math.PI) * 1.7; this.P.add(x, y, z, 0, 0, 0, 0.16, 0.36, 0.2, [4.4, 1.5, 0.2], 1, 0); this.fx.flames(x, y, z, 1, 0.42, PAL.FIRE, 0.4); L.add(x, z, 3.6, 1.1, 0.42, 0.08); break;
        case 'bomba': { const h0 = g.y; y = h0 + (ty - h0) * k * k; this.P.add(x, y, z, 0, 0, 0, 0.09, 0.2, 0.2, [0.16, 0.14, 0.13], 1, 1); this.B.line(x, y + 0.7, z, x, y, z, 0.06, [1.5, 0.7, 0.3], 0.6); break; }
        case 'bublina': y += Math.sin(k * Math.PI) * 0.5; this.P.add(x, y, z, 0, 0, 0, 0.08, 0.34 * (1.2 - k * 0.5), 0.34 * (1.2 - k * 0.5), [0.5, 1.3, 1.6], 0.8, 7); if (Math.random() < 0.8) this.P.add(x, y, z, 0, 0.4, 0, 0.5, 0.06, 0.1, PAL.AQUA, 0.6, 0); L.add(x, z, 2, 0.12, 0.42, 0.52); break;
        case 'kapka': this.P.add(x, y, z, 0, 0, 0, 0.1, 0.17, 0.1, PAL.AQUA, 0.9, 0); { const b = back(0.7); this.B.line(b[0], b[1], b[2], x, y, z, 0.1, [0.4, 1.4, 2]); } L.add(x, z, 1.5, 0.08, 0.3, 0.42); break;
        case 'zpev': y += Math.sin(k * Math.PI) * 0.4; this.P.add(x, y, z, 0, 0, 0, 0.26, 0.4 + k * 0.5, 1.1 + k * 0.7, PAL.TEAL, 0.55, 7); L.add(x, z, 3.2, 0.08, 0.6, 0.5); break;
      }
    }
  }
  /** Smrt: rozlet dílů podle poslední pózy, u Přílivu rozpuštění. */
  die(e) {
    const W = this.W, u = e.ent, s = this.s.get(e.id), seen = this.all || W.players[e.owner].team === this.team || W.fog.seesCell(this.team, clamp(e.x, 0, W.map.w - 1), clamp(e.z, 0, W.map.h - 1)); this.ghosts.delete(e.id); this.sel.delete(e.id); if (!seen) return; const f = u.def.f, X = this.fx, y0 = W.map.heightAt(e.x, e.z), alt = u.def.air ? AIR_Y[e.type] || 3 : 0, y = y0 + alt, big = u.r;
    if (e.kind === 'b') {
      if (!this.near(e.x, e.z, 8)) return; const n = u.def.size; for (let i = 0; i < n + 2; i++) this.later(i * 0.13, () => { const a = Math.random() * 6.28, r = Math.random() * n * 0.38, x = e.x + Math.sin(a) * r, z = e.z + Math.cos(a) * r; if (f === 'priliv') { X.splash(x, y0 + 1, z, 26, 6, PAL.TEAL, 0.14); X.wave(x, y0, z, 2.5, PAL.TEAL); X.light(x, z, 5, PAL.TEAL, 0.5, 0.9); X.smoke(x, y0 + 0.6, z, 5, 1.2, [0.2, 0.34, 0.34], 1.8, 1); } else if (f === 'chor') { X.shards(x, y0 + 1.6, z, 26, 6, i % 2 ? PAL.ROSE : PAL.WHITE, 0.2); X.flash(x, y0 + 1.2, z, 2, PAL.ROSE, 0.2); X.light(x, z, 6, PAL.ROSE, 0.5, 1); X.dust(x, z, 7, 1.4); } else { X.boom(x, y0 + 0.5, z, 1.5 + Math.random() * 0.6); } });
      X.dust(e.x, e.z, 22, n * 0.5); X.snd('zboreni_' + f, e.x, e.z, 1.1); this.shakeAt(e.x, e.z, 0.22); this.terrain.decal(e.x, e.z, n * (f === 'hut' ? 0.72 : 0.8), f === 'hut' ? [1.1, 0, 0.2, 0.42] : f === 'priliv' ? [0.7, 0.3, 0, 0] : [0.75, 0, 0.12, 0]); if (s && s.off >= 0 && this.fr - s.frame <= 1) { const m = this.models.get(e.type); this.corpses.push({ type: e.type, B: this.batch.data.slice(s.off, s.off + m.bones * 12), n: m.bones, t: 0, life: 1.7, f, bld: n, team: TEAM_RGB[W.players[e.owner].color], x: e.x, z: e.z, gy: y0 }); } return;
    }
    if (!this.near(e.x, e.z, 4)) return; const sz = clamp(big * 1.5, 0.5, 2.6);
    if (f === 'hut') { X.boom(e.x, y + 0.25, e.z, sz, { air: alt > 0 }); X.snd(big > 0.6 ? 'vybuch2' : 'vybuch1', e.x, e.z, 0.6 + big * 0.35, 0.95 + Math.random() * 0.12); X.smoke(e.x, y + 0.4, e.z, 4, sz * 0.8); }
    else if (f === 'priliv') { X.splash(e.x, y + 0.35, e.z, Math.round(12 + big * 22), 3 + big * 2, PAL.TEAL, 0.09 + big * 0.05); X.wave(e.x, y0, e.z, 1 + big * 1.6, PAL.TEAL, 0.45, 0.8); X.light(e.x, e.z, 2 + big * 3, PAL.TEAL, 0.35, 0.7); X.snd(big > 0.8 ? 'smrt_tvor2' : 'smrt_tvor', e.x, e.z, 0.5 + big * 0.3, 0.9 + Math.random() * 0.25); if (!alt) this.terrain.decal(e.x, e.z, 0.6 + big * 0.6, [0.1, 0.4, 0, 0]); if (e.type === 'jezovka') { for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; this.B.add({ x: e.x, y: y + 0.4, z: e.z }, { x: e.x + Math.sin(a) * 1.6, y: y + 0.2, z: e.z + Math.cos(a) * 1.6 }, 0.05, PAL.VIOLET, 0.25, 4); } } }
    else { X.shards(e.x, y + 0.5, e.z, Math.round(14 + big * 26), 3.5 + big * 2, PAL.ROSE, 0.1 + big * 0.05); X.shards(e.x, y + 0.5, e.z, Math.round(6 + big * 12), 2.6, [0.9, 1.6, 2], 0.09); X.flash(e.x, y + 0.4, e.z, 0.7 + big, PAL.WHITE, 0.16); X.light(e.x, e.z, 2 + big * 3, PAL.ROSE, 0.3, 0.7); X.snd(big > 0.7 ? 'smrt_sklo2' : 'smrt_sklo', e.x, e.z, 0.55 + big * 0.3, 0.9 + Math.random() * 0.25); }
    if (big > 1.2) { this.shakeAt(e.x, e.z, 0.24); for (let i = 1; i < 5; i++) this.later(i * 0.16, () => X.boom(e.x + (Math.random() - 0.5) * 2, y * 0.5 + y0 * 0.5 + 0.3, e.z + (Math.random() - 0.5) * 2, 1.2, { c: f === 'hut' ? PAL.FIRE : f === 'priliv' ? PAL.TEAL : PAL.ROSE, air: true })); }
    if (s && s.off >= 0 && this.fr - s.frame <= 1) { const m = this.models.get(e.type), n = m.bones, V = new Float32Array(n * 7); for (let i = 0; i < n; i++) { const B = s.off + i * 12, D = this.batch.data, dx = D[B + 3] - e.x, dz = D[B + 11] - e.z, k = f === 'priliv' ? 0.4 : 1.6; V[i * 7] = dx * k + (Math.random() - 0.5) * 3.4 * k + (u.vx || 0) * 0.4; V[i * 7 + 1] = f === 'priliv' ? 0.8 : 2 + Math.random() * 3.6; V[i * 7 + 2] = dz * k + (Math.random() - 0.5) * 3.4 * k + (u.vz || 0) * 0.4; V[i * 7 + 3] = Math.random() - 0.5; V[i * 7 + 4] = Math.random() - 0.5; V[i * 7 + 5] = Math.random() - 0.5; V[i * 7 + 6] = (Math.random() - 0.5) * 13; } this.corpses.push({ type: e.type, B: this.batch.data.slice(s.off, s.off + n * 12), V, n, t: 0, life: f === 'hut' ? 4.2 : f === 'chor' ? 1.1 : 1.6, f, team: TEAM_RGB[W.players[e.owner].color], x: e.x, z: e.z, gy: y0, air: alt, R: u.r }); if (this.corpses.length > 60) this.corpses.shift(); }
  }
  later(t, fn) { (this.q2 ||= []).push({ t, fn }); }
  drawCorpses(dt) {
    if (this.q2) { for (const q of this.q2) { q.t -= dt; if (q.t <= 0) q.fn(); } this.q2 = this.q2.filter((q) => q.t > 0); }
    let j = 0; for (const c of this.corpses) {
      c.t += dt; if (c.t >= c.life) continue; this.corpses[j++] = c; const V = { type: c.type, x: c.x, y: c.gy, z: c.z, team: c.team, bones: c.B, anim: null, glow: Math.max(0, 1 - c.t * 1.6), wave: 0 }; const B = c.B;
      if (c.bld) { const k = c.t / c.life, q = dt * c.bld * 0.75; for (let i = 0; i < c.n; i++) { const o = i * 12; B[o + 7] -= q * (0.4 + k * 1.6); B[o + 3] += Math.sin(this.time * 60) * 0.03 * (1 - k); B[o + 4] += dt * 0.09 * c.bld * 0.2; } V.cut = c.f === 'hut' ? 0 : c.f === 'priliv' ? 2 : 3; V.prog = 1 - k; this.batch.add(V); continue; }
      for (let i = 0; i < c.n; i++) { const o = i * 12, v = i * 7, W = c.V, fl = c.gy + 0.08 + c.R * 0.12; if (c.f === 'priliv') { if (B[o + 7] > fl) { W[v + 1] -= 7 * dt; B[o + 7] += W[v + 1] * dt; } B[o + 3] += W[v] * dt * 0.5; B[o + 11] += W[v + 2] * dt * 0.5; for (let k = 4; k < 7; k++) B[o + k] *= 1 - dt * 0.9; continue; } W[v + 1] -= 12 * dt; B[o + 3] += W[v] * dt; B[o + 7] += W[v + 1] * dt; B[o + 11] += W[v + 2] * dt; if (B[o + 7] < fl && W[v + 1] < 0) { B[o + 7] = fl; W[v + 1] *= -0.32; W[v] *= 0.55; W[v + 2] *= 0.55; W[v + 6] *= 0.5; } if (c.t > c.life - 1.2 && c.f === 'hut') { B[o + 7] -= dt * 0.55; } rot(B, o, W[v + 3], W[v + 4], W[v + 5], W[v + 6] * dt); }
      if (c.f === 'priliv') { V.cut = 2; V.prog = 1 - c.t / c.life; } else if (c.f === 'chor') { V.cut = 3; V.prog = 1 - c.t / c.life; } else if (c.t < 1.6 && Math.random() < dt * 9) { const o = Math.floor(Math.random() * c.n) * 12; this.fx.smoke(B[o + 3], B[o + 7], B[o + 11], 1, 0.22 + c.R * 0.2, PAL.SMOKE, 0.9, 0.8, 0.4); } this.batch.add(V);
    } this.corpses.length = j;
  }
  /** Značka rozkazu na zemi. */
  mark(x, z, kind) { this.marks.push({ x, z, kind, t: 0 }); }
  markers(dt) { let j = 0; for (const m of this.marks) { m.t += dt; if (m.t > 0.55) continue; this.marks[j++] = m; const f = 1 - m.t / 0.55, c = m.kind === 'attack' ? [2, 0.25, 0.12] : m.kind === 'gather' ? [2, 1.1, 0.2] : [0.35, 1.7, 0.5]; this.O.ring(m.x, m.z, (m.r || 0.35) + f * 0.6, 0.15, c, f); this.O.ring(m.x, m.z, 0.12 + (1 - f) * 0.35, 0.1, c, f * 0.8); } this.marks.length = j; }
  /** Pyl ve světle, světlušky ve tmě. */
  motes(dt) { const b = this.box, n = dt * 26 * this.P.k; for (let i = 0; i < n || Math.random() < n - i; i++) { if (i > 5) break; const x = lerp(b.x0, b.x1, Math.random()), z = lerp(b.z0, b.z1, Math.random()); if (x < 0 || z < 0 || x > this.W.map.w || z > this.W.map.h) continue; const l = this.W.light.at(x, z), y = this.W.map.heightAt(x, z) + 0.4 + Math.random() * 2; if (l > 0.35) this.P.add(x, y, z, 0.35, 0.08, 0.2, 4, 0.03, 0.045, [1.5, 1.05, 0.55], 0.45, 0); else if (Math.random() < 0.6) this.P.add(x, y - 0.3, z, (Math.random() - 0.5) * 0.7, 0.12, (Math.random() - 0.5) * 0.7, 3.4, 0.035, 0.06, [0.4, 1.5, 1.2], 0.8, 0); } }
  /** Průsvitný náhled stavby. place = {type, cx, cz, ok, cells} */
  drawPlace() {
    const p = this.place, d = BUILDINGS[p.type], G = this.ghost(); if (p.ok) this.ghostC.value.setRGB(0.45, 1.25, 0.6); else this.ghostC.value.setRGB(1.6, 0.28, 0.16); G.begin(); const x = p.cx + d.size / 2, z = p.cz + d.size / 2, y = this.W.map.heightAt(x, z);
    G.add({ type: p.type, x, y: y + 0.03, z, team: TEAM_RGB[this.W.players[this.me].color], anim: { ...this.st({ id: -1, seed: 0.3 }).anim, hp: 1, T: this.time } }); G.end(); this.E.lm.add(x, z, d.size * 1.3, ...(p.ok ? [0.12, 0.42, 0.16] : [0.5, 0.08, 0.04]));
    for (const c of p.cells || []) this.O.cell(c[0], c[1], c[2]); if (d.w) this.O.ring(x, z, d.w.range + d.size / 2, 0.1, [1.5, 0.8, 0.3], 0.5, 1); if (d.light) this.O.ring(x, z, d.light, 0.12, [1.6, 1.2, 0.7], 0.55, 1);
  }
  /** Průsvitná stavba při umisťování. */
  ghost() { if (!this.ghostB) { this.ghostC = { value: new T.Color() }; this.ghostB = new Batch(this.models, { rows: 1, shadows: false, ghost: this.ghostC }); } return this.ghostB; }
  /** Všechno, co se může kreslit, pro překlad shaderů předem. */
  get scenes() { this.ghost().meshes('kovarna'); const t = this.terrain; return [this.batch.scene, t.scene, t.shadow, this.batch.shadow2, this.ao.scene, this.flora.scene, this.batch.shadow, t.water, this.O.scene, this.fxScene, this.O.top, this.ghostB.scene, t.decS, t.cool.s]; }
  setPlace(p) { this.place = p; if (!p && this.ghostB) { this.ghostB.begin(); this.ghostB.end(); } }
  /** Sestavené shadery a sdílené modely zůstávají na kartě pro další partii, uvolní se jen data této mapy. */
  dispose() { this.terrain.dispose(); this.flora.dispose(); for (const b of [this.batch, this.ghostB]) if (b) b.tex.dispose(); this.P.mesh.geometry.dispose(); this.B.mesh.geometry.dispose(); this.O.dispose?.(); }
}
/** Pootočí matici kosti kolem její vlastní osy. */
function rot(B, o, ax, ay, az, an) { const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; const c = Math.cos(an), s = Math.sin(an), t = 1 - c, m = [t * ax * ax + c, t * ax * ay - s * az, t * ax * az + s * ay, t * ax * ay + s * az, t * ay * ay + c, t * ay * az - s * ax, t * ax * az - s * ay, t * ay * az + s * ax, t * az * az + c]; for (let k = 0; k < 3; k++) { const a = B[o + k], b = B[o + 4 + k], d = B[o + 8 + k]; B[o + k] = m[0] * a + m[1] * b + m[2] * d; B[o + 4 + k] = m[3] * a + m[4] * b + m[5] * d; B[o + 8 + k] = m[6] * a + m[7] * b + m[8] * d; } }

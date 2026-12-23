// Pohled na svět: kamera, pohyb mezi kroky simulace, pózy, trosky, světla, značky.
import * as T from 'three';
import { U } from './glsl.js';
import { setLight } from './engine.js';
import { Models } from './model.js';
import { Batch } from './batch.js';
import { Stopy } from './stopy.js';
import { Terrain } from './terrain.js';
import { Flora } from './flora.js';
import { Particles, Beams } from './particles.js';
import { Technika } from './technika.js';
import { Overlay } from './overlay.js';
import { FX } from './fx.js';
import { TEAM_RGB } from './barvy.js';
import { KresliJednotku, AIR_Y } from './kresli_jednotku.js';
import { KresliStavbu } from './kresli_stavbu.js';
import { KresliStrely } from './kresli_strely.js';
import { Rozmisteni } from './rozmisteni.js';
import { KresliZdroje } from './kresli_zdroje.js';
import { Mlhy } from './mlha.js';
import { Trosky } from './trosky.js';
import { MODELS } from './models/index.js';
import { Contact } from './ao.js';
import { BUILDINGS } from '../data/buildings.js';
import { clamp, lerp, sat, smooth, hyp } from '../core/math.js';
import { DT } from '../sim/world.js';
import { VRAKY } from '../sim/mista.js';

let shared = null;
export const models = () => (shared ||= new Models(MODELS));

/** Načte povrchy a modely, které partie potřebuje. */
export const prepare = (E, W, step) => Promise.all([E.ground(W.map.biome), models().load(View.need(W), step)]);

export class View {
  constructor(E, W, o = {}) {
    this.E = E;
    this.W = W;
    this.team = o.team ?? 0;
    this.me = o.me ?? 0;
    this.time = 0;
    this.audio = o.audio || null;
    this.q = { flora: true, shadows: true, ...(o.q || {}) };
    this.terrain = new Terrain(E.r, W.map, E.gnd.get(W.map.biome), E.zemN);
    this.stopy = new Stopy(W);
    this.flora = new Flora(W.map, this.terrain.bio);
    this.models = models();
    this.batch = new Batch(this.models, { rows: 96, siluety: true });
    this.tech = new Technika(this);
    this.ao = new Contact();
    this.P = new Particles(o.particles || 5000);
    this.B = new Beams();
    this.O = new Overlay();
    this.fxScene = new T.Scene();
    this.mlhy = new Mlhy(W);
    if (this.mlhy.n) this.fxScene.add(this.mlhy.mesh);
    this.fxScene.add(this.B.mesh, this.P.mesh);
    this.fx = new FX(this);
    this.trosky = new Trosky(this, TEAM_RGB);
    this.s = new Map();
    this.ghosts = new Map();
    this.cam = { x: W.map.w / 2, z: W.map.h / 2, d: 38, td: 38, sh: 0, yaw: 0, p: null };
    this.sel = new Set();
    this.hover = 0;
    this.selRes = 0;
    this.obrys = 1.2; // šířka obrysu jednotek v bodech, 0 vypnuto
    this.marks = [];
    this.place = null;
    this.shakeK = 1;
    this.box = { x0: 0, x1: 0, z0: 0, z1: 0 };
    this.ray = new T.Raycaster();
    this.all = !!(W.opt.reveal || o.all);
    this.props();
    if (this.all) this.terrain.revealAll();
    else this.terrain.updateFog(W.fog, this.team, 0, true);
    this.stopy.ukaz(1);
    for (const b of W.builds) this.ground(b);
    for (const w of W.wells) this.flora.clear(w.cx, w.cz, 3, 3);
    for (const t of W.trees) this.flora.clear(t.cx, t.cz, 1, 1);
    this.lodT = 0;
    this.stats = {};
  }
  /** Modely krajiny, potřebné na každé mapě. */
  static svet() {
    return [
      'ruda',
      'pramen',
      'skala',
      'skala2',
      'skala3',
      'vrak',
      'kost',
      'zebro',
      'fulgurit',
      'kamen1',
      'kamen2',
      'kamen3',
      'kamen4',
      'utes1',
      'utes2',
      'utes3',
    ];
  }
  /** Modely pro jednu partii: krajina, stavby a vojsko frakcí, které hrají, a co už na mapě stojí. */
  static need(W) {
    const l = this.svet();
    for (const p of W.players) {
      for (const k in MODELS) if (BUILDINGS[k]?.f === p.faction) l.push(k);
      l.push(...p.F.build.flatMap((b) => BUILDINGS[b].train || []));
    }
    for (const e of [...W.units, ...W.builds]) l.push(e.type);
    if (W.mista.length) l.push('sklad', 'zrcadlo', 'hnizdo', 'strazce', ...Object.values(VRAKY).flat());
    return [...new Set(l)].filter((k) => MODELS[k]);
  }
  /** Pod stavbou nic neroste. Zem kolem ní mění Stopy. */
  ground(b) {
    this.flora.clear(b.cx, b.cz, b.size, b.size);
  }
  st(e) {
    let s = this.s.get(e.id);
    if (!s)
      this.s.set(
        e.id,
        (s = {
          w: e.seed * 6,
          v: 0,
          wv: e.seed * 9,
          T: 0,
          s: e.seed,
          hp: 1,
          cast: 0,
          k: -1,
          y: 0,
          flash: 0,
          set: 0,
          off: -1,
          frame: -9,
          prod: 0,
          aim: 0,
          tilt: 0,
          roll: 0,
          anim: {
            w: 0,
            v: 0,
            k: -1,
            T: 0,
            s: e.seed,
            work: 0,
            carry: 0,
            aim: 0,
            set: 0,
            hp: 1,
            cast: 0,
            chg: 0,
            prod: 0,
            lock: 0,
            alt: 0,
          },
        })
      );
    return s;
  }
  /** Čí je jednotka nebo stavba: 1 moje, 2 spojenec, 3 nepřítel, 4 nikoho (strážci). */
  strana(e) {
    const p = this.W.players[e.owner];
    return e.owner === this.me ? 1 : p.team === this.team ? 2 : p.neutral ? 4 : 3;
  }
  /** Je v dohledu krotké zvíře, které ještě nikomu nenosí? */
  vidimKrotke() {
    return this.W.stada.some((s) =>
      s.ids.some((id) => ((u) => u?.zv.pan < 0 && u.def.zver === 'krotka' && this.vidi(u))(this.W.get(id)))
    );
  }
  vidi(e) {
    return this.all || this.W.players[e.owner].team === this.team || this.W.fog.sees(this.team, e);
  }
  near(x, z, m = 0) {
    const b = this.box;
    return x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m;
  }
  shakeAt(x, z, k) {
    const d = hyp(x - this.cam.x, z - this.cam.z);
    this.cam.sh = Math.min(0.4, this.cam.sh + k * sat(1.3 - d / 26));
  }
  /** Aktuální vykreslená poloha. */
  pos(e) {
    const s = this.s.get(e.id);
    if (s && s.frame === this.fr) return { x: s.x, y: s.gy + s.alt, z: s.z, h: s.H };
    const y = this.W.map.heightAt(e.x, e.z),
      a = e.def?.air ? AIR_Y[e.type] || 3 : 0;
    return { x: e.x, y: y + a, z: e.z, h: e.kind === 'b' ? e.def.h * 0.8 : e.def?.air ? 0.4 : e.r * 1.7 + 0.35 };
  }
  /** Ústí zbraně podle poslední vykreslené pózy. */
  muzzle(e, alt = 0) {
    if (e.v) {
      // posádka střílí ze střílny na té straně bunkru, kam míří
      const b = this.W.get(e.v) || e,
        o = ((b.uv ? b.uv.indexOf(e) : 0) - 1.5) * 0.26,
        x = Math.sin(e.face),
        z = Math.cos(e.face);
      return { x: b.x + x * 1.12 + z * o, y: this.W.map.heightAt(b.x, b.z) + 0.76, z: b.z + z * 1.12 - x * o };
    }
    const s = this.s.get(e.id),
      d = MODELS[e.type],
      m = d?.muzzle;
    if (!m || !s || s.off < 0 || this.fr - s.frame > 1) {
      const p = this.pos(e);
      return { x: p.x, y: p.y + p.h * 0.6, z: p.z };
    }
    let b = m[0];
    if (alt && e.type === 'requiem') b += alt;
    if (d.muzzle2 !== undefined && e.alt) b = d.muzzle2;
    const D = this.batch.data,
      o = s.off + b * 12,
      x = m[1],
      y = m[2],
      z = m[3];
    return {
      x: D[o] * x + D[o + 1] * y + D[o + 2] * z + D[o + 3],
      y: D[o + 4] * x + D[o + 5] * y + D[o + 6] * z + D[o + 7],
      z: D[o + 8] * x + D[o + 9] * y + D[o + 10] * z + D[o + 11],
    };
  }
  // ── kamera ──
  updateCam(dt) {
    const c = this.cam,
      E = this.E,
      m = this.W.map;
    c.d += (c.td - c.d) * Math.min(1, dt * 9);
    c.sh *= Math.exp(-dt * 6.5);
    const p = c.p ?? lerp(0.74, 1.0, smooth(16, 46, c.d));
    c.x = clamp(c.x, 2, m.w - 2);
    c.z = clamp(c.z, 2, m.h + 1);
    const gy = (c.gy =
        c.gy === undefined
          ? m.heightAt(c.x, clamp(c.z, 0, m.h))
          : c.gy + (m.heightAt(c.x, clamp(c.z, 0, m.h)) - c.gy) * Math.min(1, dt * 4)),
      s = c.sh * this.shakeK,
      t = this.time * 37,
      ox = Math.sin(t) * s,
      oy = Math.cos(t * 1.3) * s;
    const sy = Math.sin(c.yaw),
      cy = Math.cos(c.yaw),
      D = Math.cos(p) * c.d;
    E.cam.position.set(c.x + ox + sy * D, gy + Math.sin(p) * c.d + oy, c.z + cy * D);
    E.cam.lookAt(c.x + ox, gy, c.z);
    E.cam.near = Math.max(1, c.d * 0.25);
    E.cam.far = c.d * 3 + 40;
    E.cam.updateProjectionMatrix();
    E.cam.updateMatrixWorld();
    U.uCam.value.copy(E.cam.position);
    const b = this.box;
    b.x0 = b.z0 = 1e9;
    b.x1 = b.z1 = -1e9;
    this.poly = [];
    for (const [x, y] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const g = this.pick(x, y, gy) || { x: c.x, z: c.z };
      this.poly.push(g);
      b.x0 = Math.min(b.x0, g.x);
      b.x1 = Math.max(b.x1, g.x);
      b.z0 = Math.min(b.z0, g.z);
      b.z1 = Math.max(b.z1, g.z);
    }
  }
  /** Bod na rovině y pod souřadnicí obrazovky (-1..1). */
  pick(nx, ny, y) {
    const c = this.E.cam,
      v = new T.Vector3(nx, ny, 0.5).unproject(c).sub(c.position);
    if (v.y > -0.02) v.y = -0.02;
    const t = (y - c.position.y) / v.y;
    return { x: c.position.x + v.x * t, z: c.position.z + v.z * t };
  }
  /** Bod na terénu (několik kroků směrem k výšce). */
  pickGround(nx, ny) {
    const m = this.W.map;
    let y = this.cam.gy || 0,
      g = null;
    for (let i = 0; i < 5; i++) {
      g = this.pick(nx, ny, y);
      y = m.heightAt(clamp(g.x, 0, m.w), clamp(g.z, 0, m.h));
    }
    return g;
  }
  project(x, y, z) {
    const v = new T.Vector3(x, y, z).project(this.E.cam);
    return { x: (v.x * 0.5 + 0.5) * this.E.cssW, y: (0.5 - v.y * 0.5) * this.E.cssH, z: v.z };
  }
  /** Co je pod kurzorem. rozkaz = hledá se cíl rozkazu: zvíře, se kterým nejde nic dělat, nechá kliknutí projít pod sebe. */
  pickEnt(px, py, rozkaz) {
    const W = this.W;
    let best = null,
      bs = 1e9;
    const nx = (px / this.E.cssW) * 2 - 1,
      ny = 1 - (py / this.E.cssH) * 2,
      g = this.pickGround(nx, ny);
    for (const u of W.units) {
      if (u.dead || !this.near(u.x, u.z, 5) || !(this.all || W.fog.sees(this.team, u))) continue;
      if (rozkaz && u.zv && (u.def.zver === 'placha' || W.ally(u.zv.pan, this.me))) continue;
      const p = this.pos(u),
        q = this.project(p.x, p.y + p.h * 0.5, p.z),
        k = this.project(p.x + u.r + (u.def.naklad ? 0.7 : 0.25), p.y + p.h * 0.5, p.z), // rotory a křídla jsou širší než trup
        R = Math.max(this.prst ? 22 : 15, Math.abs(k.x - q.x) * 1.15),
        d = hyp(q.x - px, q.y - py);
      if (d < R && d / R < bs) {
        bs = d / R;
        best = u;
      }
    }
    if (best) return best;
    for (const b of W.builds) {
      if (b.dead) continue;
      const s = b.size / 2,
        sees = this.all || W.fog.sees(this.team, b) || this.ghosts.has(b.id);
      if (sees && Math.abs(g.x - b.x) < s && Math.abs(g.z - b.z) < s) return b;
    }
    for (const b of W.builds) {
      if (b.dead || !this.near(b.x, b.z, 3) || !(this.all || W.fog.sees(this.team, b) || this.ghosts.has(b.id)))
        continue;
      const y = this.W.map.heightAt(b.x, b.z),
        t = this.project(b.x, y + b.def.h * 0.75, b.z),
        l = this.project(b.x - b.size * 0.36, y, b.z);
      if (Math.abs(px - t.x) < Math.abs(t.x - l.x) && py > t.y && py < l.y) return b;
    }
    for (const t of W.trees) if (hyp(t.x - g.x, t.z - g.z) < 0.95 || hyp(t.x - g.x, t.z - 0.9 - g.z) < 0.7) return t;
    for (const w of W.wells) if (!w.taken && hyp(w.x - g.x, w.z - g.z) < 1.6) return w;
    return null;
  }

  // ── snímek ──
  frame(dt, al = 1, camDt = dt) {
    const { W, E, P, O } = this,
      t = W.t + (al - 1) * DT;
    this.time += dt;
    P.time = U.uTime.value = this.time;
    this.fr = this.fr || 0;
    for (const e of W.events) this.fx.on(e);
    this.fr++;
    const L = W.light,
      lt = L.t;
    if (!L.stop) L.t = lt + (al - 1) * DT;
    setLight(L);
    this.updateCam(camDt);
    if (!this.all) this.terrain.updateFog(W.fog, this.team, dt);
    this.stopy.krok();
    this.stopy.ukaz(dt, this.all ? null : W.fog.vis[this.team]);
    const c = this.cam;
    E.lm.begin(c.x, c.z - 2, clamp(c.d * 1.9, 40, 104));
    O.begin();
    const B = this.batch;
    B.begin();
    this.ao.begin();
    for (const r of this.rocks) if (this.near(r.x, r.z, r.r + 1)) B.add(r);
    this.night = 1 - L.at(c.x, c.z);
    for (const b of W.builds) this.drawBuilding(b, dt, t);
    for (const u of W.units) this.drawUnit(u, dt, al, t);
    this.zdroje(dt);
    this.mista(dt);
    this.drawShots(t);
    this.trosky.update(dt);
    this.fx.update(dt);
    this.markers(dt);
    this.extra?.(dt);
    this.motes(dt);
    if (this.place) this.drawPlace();
    this.tech.snimek(dt);
    B.end();
    this.ao.end();
    this.B.update(dt);
    P.flush();
    this.terrain.flush(dt);
    O.end(E.W, E.H, E.W / E.cssW);
    L.t = lt;
    if (this.fr % 240 === 0)
      for (const [id, s] of this.s) if (this.fr - s.frame > 900 && !W.ents.has(id)) this.s.delete(id);
  }
  render() {
    const { E } = this,
      r = E.r;
    E.glow = 1 - 0.42 * sat(1 - this.night);
    E.oko = 1 + 0.16 * sat(this.night);
    E.lm.draw(r);
    if (this.q.shadows) {
      E.sh.region(this.box, this.cam.gy || 0);
      E.sh.draw([this.terrain.shadow, this.batch.shadow]);
    } else E.sh.off();
    E.start(0x020304);
    E.draw(this.batch.scene);
    E.draw(this.terrain.scene);
    E.draw(this.ao.scene);
    if (this.q.flora) E.draw(this.flora.scene);
    E.draw(this.terrain.water);
    if (this.obrys > 0) {
      const k = (2 * this.obrys * E.H) / E.cssH;
      U.uObr.value.set(k / E.W, k / E.H, 0.7, 0);
      E.draw(this.batch.obrysy);
    }
    E.draw(this.O.scene);
    E.draw(this.fxScene);
    if (this.ghostB) E.draw(this.ghostB.scene);
    if (this.tech.aktivni) this.tech.kresli(E);
    E.draw(this.O.top);
    this.stats = { calls: r.info.render.calls, tris: r.info.render.triangles };
    if (this.hook) this.hook(E);
    E.finish();
  }
  /** Smrt: obraz pádu obstarají Trosky, tady se jen uklidí výběr a ověří viditelnost. */
  die(e) {
    const W = this.W,
      s = this.s.get(e.id),
      seen =
        this.all ||
        W.players[e.owner].team === this.team ||
        W.fog.seesCell(this.team, clamp(e.x, 0, W.map.w - 1), clamp(e.z, 0, W.map.h - 1));
    this.ghosts.delete(e.id);
    this.sel.delete(e.id);
    if (!seen || e.ent.sNosicem) return; // kdo padl na palubě, shořel s ní
    const f = e.ent.def.f,
      y0 = W.map.heightAt(e.x, e.z);
    if (e.kind === 'b') {
      if (this.near(e.x, e.z, 8)) this.trosky.stavba(e, f, y0, s);
    } else if (this.near(e.x, e.z, 4)) this.trosky.jednotka(e, f, y0, e.ent.def.air ? AIR_Y[e.type] || 3 : 0, s);
  }
  later(t, fn) {
    this.trosky.later(t, fn);
  }
  /** Značka rozkazu na zemi. */
  mark(x, z, kind) {
    this.marks.push({ x, z, kind, t: 0 });
  }
  markers(dt) {
    let j = 0;
    for (const m of this.marks) {
      m.t += dt;
      if (m.t > 0.55) continue;
      this.marks[j++] = m;
      const f = 1 - m.t / 0.55,
        c = m.kind === 'attack' ? [2, 0.25, 0.12] : m.kind === 'gather' ? [2, 1.1, 0.2] : [0.35, 1.7, 0.5];
      this.O.ring(m.x, m.z, (m.r || 0.35) + f * 0.6, 0.15, c, f);
      this.O.ring(m.x, m.z, 0.12 + (1 - f) * 0.35, 0.1, c, f * 0.8);
    }
    this.marks.length = j;
  }
  /** Pyl ve světle, světlušky ve tmě. */
  motes(dt) {
    const b = this.box,
      n = dt * 26 * this.P.k;
    for (let i = 0; i < n || Math.random() < n - i; i++) {
      if (i > 5) break;
      const x = lerp(b.x0, b.x1, Math.random()),
        z = lerp(b.z0, b.z1, Math.random());
      if (x < 0 || z < 0 || x > this.W.map.w || z > this.W.map.h) continue;
      const l = this.W.light.at(x, z),
        y = this.W.map.heightAt(x, z) + 0.4 + Math.random() * 2;
      if (l > 0.35) this.P.add(x, y, z, 0.35, 0.08, 0.2, 4, 0.014, 0.024, [1.5, 1.15, 0.75], 0.5, 0);
      else if (Math.random() < 0.12)
        this.P.add(
          x,
          y - 0.3,
          z,
          (Math.random() - 0.5) * 0.7,
          0.12,
          (Math.random() - 0.5) * 0.7,
          3.4,
          0.016,
          0.028,
          [0.4, 1.2, 1],
          0.8,
          0
        );
    }
  }
  /** Průsvitný náhled stavby. place = {type, cx, cz, ok, cells} */
  drawPlace() {
    const p = this.place,
      d = BUILDINGS[p.type],
      G = this.ghost();
    if (!p.ok) this.ghostC.value.setRGB(1.6, 0.28, 0.16);
    else if (p.warn) this.ghostC.value.setRGB(1.5, 0.95, 0.22);
    else this.ghostC.value.setRGB(0.45, 1.25, 0.6);
    G.begin();
    const x = p.cx + d.size / 2,
      z = p.cz + d.size / 2,
      y = this.W.map.heightAt(x, z);
    G.add({
      type: p.type,
      x,
      y: y + 0.03,
      z,
      team: TEAM_RGB[this.W.players[this.me].color],
      anim: { ...this.st({ id: -1, seed: 0.3 }).anim, hp: 1, T: this.time },
    });
    G.end();
    this.E.lm.add(x, z, d.size * 1.3, ...(!p.ok ? [0.5, 0.08, 0.04] : p.warn ? [0.5, 0.3, 0.06] : [0.12, 0.42, 0.16]));
    for (const c of p.cells || []) this.O.cell(c[0], c[1], c[2], c[3]);
    if (d.w) this.O.ring(x, z, d.w.range + d.size / 2, 0.1, [1.5, 0.8, 0.3], 0.5, 1);
    if (d.light) this.O.ring(x, z, d.light, 0.12, [1.6, 1.2, 0.7], 0.55, 1);
  }
  /** Průsvitná stavba při umisťování. */
  ghost() {
    if (!this.ghostB) {
      this.ghostC = { value: new T.Color() };
      this.ghostB = new Batch(this.models, { rows: 1, shadows: false, ghost: this.ghostC });
    }
    return this.ghostB;
  }
  /** Všechno, co se může kreslit, pro překlad shaderů předem. */
  get scenes() {
    this.ghost().meshes('kovarna');
    // shader modelu závisí na počtu kostí: od každé velikosti stačí jeden zástupce
    const vel = new Set();
    for (const [k, m] of this.models.cache) {
      const v = (m.skin ? 'm' : 't') + (m.bones <= 12 ? 12 : m.bones <= 40 ? 40 : 90);
      if (!vel.has(v)) {
        vel.add(v);
        this.batch.meshes(k);
      }
    }
    const t = this.terrain;
    return [
      ...this.tech.scenes,
      this.batch.scene,
      t.scene,
      t.shadow,
      this.batch.shadow,
      this.batch.obrysy,
      this.ao.scene,
      this.flora.scene,
      t.water,
      this.O.scene,
      this.fxScene,
      this.O.top,
      this.ghostB.scene,
      t.decS,
      t.cool.s,
    ];
  }
  setPlace(p) {
    this.place = p;
    if (!p && this.ghostB) {
      this.ghostB.begin();
      this.ghostB.end();
    }
  }
  /** Sestavené shadery a sdílené modely zůstávají na kartě pro další partii, uvolní se jen data této mapy. */
  dispose() {
    this.tech.dispose();
    this.terrain.dispose();
    this.stopy.dispose();
    this.flora.dispose();
    this.batch.dispose();
    this.ghostB?.dispose();
    this.ao.m.geometry.dispose();
    this.P.mesh.geometry.dispose();
    this.B.mesh.geometry.dispose();
    this.O.dispose();
  }
}
Object.assign(View.prototype, KresliJednotku, KresliStavbu, KresliStrely, KresliZdroje, Rozmisteni);

// Svět: entity, čas, hospodářství, stavby, smrt, vítězství. Bez DOM a bez grafiky (běží i v Node).
import { UNITS } from '../data/units.js';
import { BUILDINGS, UPGRADES } from '../data/buildings.js';
import { FACTIONS } from '../data/factions.js';
import { rng, clamp, hyp } from '../core/math.js';
import { Nav } from './nav.js';
import { Light } from './light.js';
import { stepUnits, setIdle, dropOrders } from './units.js';
import { stepCombat, stepTower } from './combat.js';
import { Fog } from './fog.js';
import { stepMista, stepUdalosti, zalozMista } from './mista.js';

export const DT = 0.05; // 20 kroků za sekundu
const BUCKET = 4;
export const WELL_DARK = 2.1,
  WELL_LIGHT = 0.52;
export const TREE_MAX = 1100,
  TREE_GROW = 0.42,
  VRT = 1.1; // ruda za sekundu z jednoho hlubinného vrtu

export class World {
  constructor(map, players, opt = {}) {
    this.map = map;
    this.t = 0;
    this.tick = 0;
    this.opt = opt;
    this.rand = rng(opt.seed ?? 7);
    this.nav = new Nav(map.w, map.h, map.stat);
    this.light = new Light(map, opt.light);
    this.ents = new Map();
    this.units = [];
    this.builds = [];
    this.trees = [];
    this.wells = [];
    this.shots = [];
    this.zones = [];
    this.wrecks = [];
    this.events = [];
    this.nextId = 1;
    this.over = null;
    this.mista = [];
    this.boure = 0;
    this.bw = Math.ceil(map.w / BUCKET);
    this.bh = Math.ceil(map.h / BUCKET);
    this.hash = Array.from({ length: this.bw * this.bh }, () => []);
    // strážci zahalených míst patří nikomu: samostatný hráč, který nevyhrává, neprohrává a nikdo ho nevidí v přehledu
    const mista = opt.mista ? map.mista || [] : [];
    if (mista.length)
      players = [...players, { name: 'Prastaří', faction: 'priliv', color: 5, team: 99, neutral: true }];
    this.players = players.map((p, i) => ({
      id: i,
      neutral: !!p.neutral,
      name: p.name || 'Hráč ' + (i + 1),
      faction: p.faction,
      F: FACTIONS[p.faction],
      color: p.color ?? i,
      team: p.team ?? i,
      human: !!p.human,
      diff: p.diff ?? 1,
      J: p.J ?? 60,
      R: p.R ?? 0,
      supUsed: 0,
      supMax: 0,
      cap: opt.cap || (players.length > 2 ? 90 : 120),
      up: { dmg: 0, armor: 0, lesk: 0 },
      tech: new Set(),
      done: {},
      alive: !p.neutral,
      bonus: p.bonus ?? 1,
      stat: { made: 0, lost: 0, killed: 0, killVal: 0, lostVal: 0, builds: 0, razed: 0, J: 0, R: 0, hist: [] },
      alertT: -99,
      start: p.start ?? i,
    }));
    this.teams = [...new Set(this.players.map((p) => p.team))];
    this.fog = new Fog(this);
    for (const t of map.trees) this.addTree(t.x, t.z, t.amt);
    for (const w of map.wells) this.addWell(w.x, w.z);
    if (!opt.empty) for (const p of this.players) if (!p.neutral) this.spawnStart(p);
    if (mista.length) zalozMista(this, mista);
    this.ud = opt.udalosti ? { next: 190 + this.rand() * 80, akt: null, last: '' } : null;
    this.rehash();
    this.fog.update(true);
    this.recount();
  }
  emit(e) {
    this.events.push(e);
  }
  get(id) {
    const e = this.ents.get(id);
    return e && !e.dead ? e : null;
  }
  height(x, z) {
    return this.map.heightAt(x, z);
  }
  level(x, z) {
    return this.map.lev[this.nav.idx(x, z)];
  }
  ally(a, b) {
    return a >= 0 && b >= 0 && this.players[a].team === this.players[b].team;
  }

  // ── zakládání entit ──
  addTree(x, z, amt = TREE_MAX) {
    const cx = Math.floor(x),
      cz = Math.floor(z);
    const e = {
      id: this.nextId++,
      kind: 't',
      x: cx + 0.5,
      z: cz + 0.5,
      r: 0.5,
      cx,
      cz,
      size: 1,
      amt,
      max: Math.max(amt, TREE_MAX * 0.6),
      busy: 0,
      mine: 0,
      owner: -1,
      seed: this.rand(),
    };
    this.trees.push(e);
    this.ents.set(e.id, e);
    this.nav.dyn[cz * this.map.w + cx] = 1;
    this.navDirty = true;
    return e;
  }
  addWell(x, z) {
    const cx = Math.floor(x - 1),
      cz = Math.floor(z - 1);
    const e = {
      id: this.nextId++,
      kind: 'w',
      x: cx + 1.5,
      z: cz + 1.5,
      r: 1.5,
      cx,
      cz,
      size: 3,
      taken: 0,
      owner: -1,
      seed: this.rand(),
    };
    this.wells.push(e);
    this.ents.set(e.id, e);
    return e;
  }
  spawnStart(p) {
    const s = this.map.starts[p.start];
    if (!s) return;
    const hq = this.addBuilding(p.F.hq, p.id, Math.round(s.x - 2.5), Math.round(s.z - 2.5), 1);
    const near = this.treesNear(hq.x, hq.z, 12);
    for (let i = 0; i < p.F.start; i++) {
      const tr = near[i % near.length] || { x: hq.x + 5, z: hq.z };
      const a = Math.atan2(tr.z - hq.z, tr.x - hq.x) + ((i % 3) - 1) * 0.13;
      const u = this.addUnit(p.F.worker, p.id, hq.x + Math.cos(a) * 3.4, hq.z + Math.sin(a) * 3.4);
      if (near.length) {
        u.order = { t: 'gather', res: tr.id };
        u.gs = 0;
      }
    }
  }
  addUnit(type, owner, x, z) {
    const d = UNITS[type],
      p = this.players[owner];
    const u = {
      id: this.nextId++,
      kind: 'u',
      type,
      def: d,
      owner,
      x,
      z,
      px: x,
      pz: z,
      r: d.r,
      face: this.rand() * 6.28,
      pface: 0,
      vx: 0,
      vz: 0,
      dvx: 0,
      dvz: 0,
      hp: d.hp,
      hpMax: d.hp,
      lesk: 0,
      leskMax: 0,
      en: (d.energy || 0) * 0.5,
      enMax: d.energy || 0,
      abilCd: {},
      order: { t: 'idle' },
      queue: [],
      cd: 0,
      wind: 0,
      windTgt: 0,
      tgt: 0,
      acqT: this.rand() * 0.4,
      stun: 0,
      slow: 0,
      charm: null,
      mute: 0,
      carry: 0,
      gs: 0,
      navT: 0,
      wx: x,
      wz: z,
      prog: 1e9,
      progT: 0,
      setup: 0,
      chargeCd: 0,
      dash: 0,
      still: 0,
      hidden: false,
      det: 0,
      hurtT: -99,
      atkT: -99,
      killT: 0,
      gx: x,
      gz: z,
      side: 0,
      sideT: 0,
      born: this.t,
      seed: this.rand(),
      speed: 0,
    };
    u.pface = u.face;
    if (d.lesk) {
      u.leskMax = d.lesk * (1 + 0.3 * p.up.lesk);
      u.lesk = u.leskMax * (this.t < 1 ? 1 : 0.5);
    }
    this.units.push(u);
    this.ents.set(u.id, u);
    return u;
  }
  addBuilding(type, owner, cx, cz, progress = 0) {
    const d = BUILDINGS[type];
    const b = {
      id: this.nextId++,
      kind: 'b',
      type,
      def: d,
      owner,
      cx,
      cz,
      size: d.size,
      x: cx + d.size / 2,
      z: cz + d.size / 2,
      r: d.size / 2,
      face: 0,
      hp: d.hp * (progress >= 1 ? 1 : 0.1),
      hpMax: d.hp,
      lesk: 0,
      leskMax: d.lesk || 0,
      prog: progress,
      ready: progress >= 1,
      builders: 0,
      queue: [],
      rally: null,
      cd: 0,
      wind: 0,
      tgt: 0,
      acqT: this.rand() * 0.4,
      hurtT: -99,
      atkT: -99,
      aim: 0,
      ramp: 0,
      rampTgt: 0,
      stun: 0,
      mute: 0,
      seed: this.rand(),
      born: this.t,
      det: 0,
    };
    if (b.ready) b.lesk = b.leskMax;
    this.builds.push(b);
    this.ents.set(b.id, b);
    for (let z = cz; z < cz + d.size; z++) for (let x = cx; x < cx + d.size; x++) this.nav.dyn[z * this.map.w + x] = 1;
    this.navDirty = true;
    if (d.well) {
      const w = this.wells.find((q) => q.cx === cx && q.cz === cz);
      if (w) {
        w.taken = b.id;
        b.well = w.id;
      }
    }
    this.pushOut(b);
    if (b.ready) this.recount();
    return b;
  }
  /** Přesune jednotku z obsazeného políčka na nejbližší volné. */
  uvolni(u) {
    const f = this.nav.nearestFree(u.x, u.z);
    if (f >= 0) {
      u.x = (f % this.map.w) + 0.5;
      u.z = ((f / this.map.w) | 0) + 0.5;
      u.navT = 0;
    }
  }
  /** Vystrčí jednotky z půdorysu nové stavby. */
  pushOut(b) {
    for (const u of this.units) {
      if (u.dead || u.def.air) continue;
      const m = b.size / 2 + u.r;
      if (Math.abs(u.x - b.x) < m && Math.abs(u.z - b.z) < m) {
        const dx = u.x - b.x,
          dz = u.z - b.z;
        if (Math.abs(dx) > Math.abs(dz)) u.x = b.x + Math.sign(dx || 1) * (m + 0.05);
        else u.z = b.z + Math.sign(dz || 1) * (m + 0.05);
        const i = this.nav.idx(u.x, u.z);
        if (this.nav.isBlocked(i)) {
          const f = this.nav.nearestFree(u.x, u.z);
          if (f >= 0) {
            u.x = (f % this.map.w) + 0.5;
            u.z = ((f / this.map.w) | 0) + 0.5;
          }
        }
        u.navT = 0;
      }
    }
  }
  treesNear(x, z, r) {
    return this.trees
      .filter((t) => t.amt > 0 && hyp(t.x - x, t.z - z) < r)
      .sort((a, b) => hyp(a.x - x, a.z - z) - hyp(b.x - x, b.z - z));
  }

  // ── prostorová mřížka ──
  rehash() {
    for (const b of this.hash) b.length = 0;
    for (const u of this.units)
      if (!u.dead)
        this.hash[clamp((u.z / BUCKET) | 0, 0, this.bh - 1) * this.bw + clamp((u.x / BUCKET) | 0, 0, this.bw - 1)].push(
          u
        );
    for (const b of this.builds)
      if (!b.dead)
        this.hash[clamp((b.z / BUCKET) | 0, 0, this.bh - 1) * this.bw + clamp((b.x / BUCKET) | 0, 0, this.bw - 1)].push(
          b
        );
  }
  /** Zavolá fn pro každou jednotku a stavbu, jejíž okraj může být do r. */
  near(x, z, r, fn) {
    const R = r + 2.6;
    const x0 = clamp(((x - R) / BUCKET) | 0, 0, this.bw - 1),
      x1 = clamp(((x + R) / BUCKET) | 0, 0, this.bw - 1);
    const z0 = clamp(((z - R) / BUCKET) | 0, 0, this.bh - 1),
      z1 = clamp(((z + R) / BUCKET) | 0, 0, this.bh - 1);
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        const l = this.hash[j * this.bw + i];
        for (let k = 0; k < l.length; k++) {
          const e = l[k];
          if (!e.dead) fn(e);
        }
      }
  }

  // ── krok simulace ──
  step() {
    this.tick++;
    this.t += DT;
    if (!this.light.stop) this.light.t += DT;
    this.nav.recomputed = 0;
    if (this.navDirty) {
      this.nav.refresh();
      this.navDirty = false;
    }
    this.rehash();
    this.stepEconomy();
    this.stepBuildings();
    stepUnits(this, DT);
    stepCombat(this, DT);
    if (this.tick % 4 === 0) {
      if (this.mista.length) stepMista(this);
      if (this.ud) stepUdalosti(this);
      this.fog.update();
    }
    this.cleanup();
    if (this.tick % 20 === 0) this.checkEnd();
    if (this.tick % 200 === 1) this.sample();
    if (this.ai) for (const a of this.ai) a.step();
    if (this.mission) this.mission.step(this);
  }
  stepEconomy() {
    const L = this.light;
    if (this.tick % 10 === 0) {
      for (const t of this.trees)
        if (t.amt < t.max && L.at(t.x, t.z) > 0.5) t.amt = Math.min(t.max, t.amt + TREE_GROW * 0.5);
      for (const b of this.builds) {
        if (b.dead || !b.ready || !b.def.well) continue;
        const l = L.at(b.x, b.z),
          p = this.players[b.owner],
          g = (WELL_DARK + (WELL_LIGHT - WELL_DARK) * l) * 0.5 * p.bonus * (p.tech.has('ringwood') ? 1.25 : 1);
        p.R += g;
        p.stat.R += g;
        b.flow = g * 2;
      }
      // Pluton: vrt do pláště dává rudu i bez ložiska, nejvýš ze tří hlavních staveb
      for (const p of this.players) {
        if (!p.alive || !p.tech.has('vrt')) continue;
        let n = 0;
        for (const b of this.builds) if (b.owner === p.id && b.def.hq && b.ready && !b.dead && n < 3) n++;
        const g = n * VRT * 0.5 * p.bonus;
        p.J += g;
        p.stat.J += g;
      }
    }
  }
  speedOfBuild(b) {
    const f = b.def.f;
    if (f === 'hut') return b.builders > 0 ? 1 + 0.55 * (Math.min(4, b.builders) - 1) : 0;
    if (f === 'chor') return 1 + 0.5 * this.light.at(b.x, b.z);
    return 1 + 0.2 * (1 - this.light.at(b.x, b.z));
  }
  stepBuildings() {
    for (const b of this.builds) {
      if (b.dead) continue;
      const p = this.players[b.owner],
        d = b.def;
      if (b.mute > 0) b.mute -= DT;
      if (b.stun > 0) b.stun -= DT;
      if (!b.ready) {
        const k = ((this.speedOfBuild(b) * DT) / d.time) * (this.opt.fastBuild || 1);
        b.prog += k;
        b.hp = Math.min(b.hpMax, b.hp + k * b.hpMax * 0.9);
        b.lesk = Math.min(b.leskMax, b.lesk + k * b.leskMax);
        b.builders = 0;
        if (b.prog >= 1) {
          b.prog = 1;
          b.ready = true;
          p.stat.builds++;
          this.recount();
          this.emit({ e: 'built', id: b.id, owner: b.owner, x: b.x, z: b.z, type: b.type });
          if (d.hq) this.sendIdleWorkers(b);
        }
        continue;
      }
      b.builders = 0;
      // vlastní hojení
      if (d.f === 'priliv' && b.hp < b.hpMax && this.t - b.hurtT > 6)
        b.hp = Math.min(b.hpMax, b.hp + DT * (this.light.at(b.x, b.z) < 0.4 ? 5 : 1.5));
      if (
        d.f === 'chor' &&
        b.lesk < b.leskMax &&
        this.t - b.hurtT > 5 &&
        (this.light.at(b.x, b.z) > 0.5 || this.inBeacon(b))
      )
        b.lesk = Math.min(b.leskMax, b.lesk + DT * 9);
      if (d.mend && this.tick % 10 === 0)
        for (const o of this.builds)
          if (
            !o.dead &&
            o.ready &&
            o.owner === b.owner &&
            o.hp < o.hpMax &&
            this.t - o.hurtT > 3 &&
            hyp(o.x - b.x, o.z - b.z) < d.mend.range + o.r
          )
            o.hp = Math.min(o.hpMax, o.hp + d.mend.hps * 0.5);
      // výroba
      const q = b.queue[0];
      if (q) {
        if (q.kind === 'u') {
          if (!q.go) {
            const s = UNITS[q.type].sup;
            if (p.supUsed + s <= p.supMax) {
              q.go = true;
              p.supUsed += s;
            } else {
              b.block = true;
            }
          }
          if (q.go) {
            b.block = false;
            q.t += DT * (this.opt.fastBuild || 1) * (p.tech.has('serie') ? 1.2 : 1);
            if (q.t >= q.total) {
              b.queue.shift();
              this.deliver(b, q.type);
            }
          }
        } else {
          q.t += DT * (this.opt.fastBuild || 1);
          if (q.t >= q.total) {
            b.queue.shift();
            this.finishResearch(p, q.type, b);
          }
        }
      } else b.block = false;
      if (d.tower) stepTower(this, b, DT);
    }
  }
  /** Svítí na místo cizí maják? Číhající jednotku prozradí. */
  litBy(x, z, team) {
    for (const m of this.builds)
      if (
        m.def.light &&
        !m.dead &&
        m.ready &&
        m.mute <= 0 &&
        this.players[m.owner].team !== team &&
        hyp(m.x - x, m.z - z) < m.def.light
      )
        return true;
    return false;
  }
  inBeacon(e) {
    const team = this.players[e.owner].team;
    for (const m of this.builds)
      if (
        m.def.light &&
        !m.dead &&
        m.ready &&
        this.players[m.owner].team === team &&
        hyp(m.x - e.x, m.z - e.z) < m.def.light
      )
        return true;
    return false;
  }
  deliver(b, type) {
    const d = UNITS[type],
      p = this.players[b.owner];
    let tx = b.x + (b.x < this.map.w / 2 ? 1 : -1) * 0.4,
      tz = b.z + 5;
    if (b.rally) {
      tx = b.rally.x;
      tz = b.rally.z;
    }
    const a = Math.atan2(tz - b.z, tx - b.x),
      k = b.size / 2 + d.r + 0.25;
    const m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    let x = b.x + (Math.cos(a) * k) / m,
      z = b.z + (Math.sin(a) * k) / m;
    if (!d.air) {
      const i = this.nav.nearestFree(x, z, this.mainComp(b), 1);
      if (i >= 0) {
        x = (i % this.map.w) + 0.5;
        z = ((i / this.map.w) | 0) + 0.5;
      }
    }
    const u = this.addUnit(type, b.owner, x, z);
    u.face = u.pface = Math.atan2(Math.cos(a), Math.sin(a));
    p.stat.made++;
    if (b.rally) {
      const t = b.rally.id && this.get(b.rally.id);
      if (t && t.kind === 't' && d.worker) {
        u.order = { t: 'gather', res: t.id };
        u.gs = 0;
      } else
        u.order = {
          t: d.worker ? 'move' : 'amove',
          x: b.rally.x,
          z: b.rally.z,
          key: 'p' + this.nav.idx(b.rally.x, b.rally.z),
        };
    } else if (d.worker) {
      const t = this.treesNear(b.x, b.z, 12).sort((q, w) => q.mine - w.mine)[0];
      if (t) {
        u.order = { t: 'gather', res: t.id };
        u.gs = 0;
      } else setIdle(u);
    } else setIdle(u);
    this.emit({ e: 'unit', id: u.id, owner: u.owner, x, z, type });
    return u;
  }
  /** Oblast, ve které leží okolí stavby. */
  mainComp(b) {
    const c = this.nav.ringCells(b.cx, b.cz, b.size, b.size);
    let best = -1,
      n = 0;
    const cnt = {};
    for (const i of c) {
      const k = this.nav.comp[i];
      if (k < 0) continue;
      cnt[k] = (cnt[k] || 0) + 1;
      if (cnt[k] > n) {
        n = cnt[k];
        best = k;
      }
    }
    return best;
  }
  /** Vede z okolí místa cesta k některé hlavní stavbě hráče? */
  open(p, cx, cz, s) {
    const N = this.nav,
      ok = new Set();
    for (const b of this.builds) if (b.owner === p.id && b.def.hq && !b.dead) ok.add(this.mainComp(b));
    return !ok.size || N.ringCells(cx, cz, s, s).some((i) => ok.has(N.comp[i]));
  }
  sendIdleWorkers(b) {
    for (const u of this.units)
      if (!u.dead && u.owner === b.owner && u.def.worker && u.order.t === 'idle' && hyp(u.x - b.x, u.z - b.z) < 9) {
        const t = this.treesNear(b.x, b.z, 11)[0];
        if (t) {
          u.order = { t: 'gather', res: t.id };
          u.gs = 0;
        }
      }
  }
  finishResearch(p, id, b) {
    p.tech.add(id);
    if (p.res) p.res.delete(id);
    if (id.startsWith('utok')) p.up.dmg++;
    else if (id.startsWith('pancir')) p.up.armor++;
    else if (id.startsWith('lesk')) {
      p.up.lesk++;
      for (const u of this.units) if (u.owner === p.id && u.def.lesk) u.leskMax = u.def.lesk * (1 + 0.3 * p.up.lesk);
    }
    this.emit({ e: 'research', owner: p.id, id, x: b.x, z: b.z });
  }
  recount() {
    for (const p of this.players) {
      p.supMax = 0;
      p.supUsed = 0;
      p.done = {};
      p.count = {};
    }
    for (const b of this.builds) {
      if (b.dead) continue;
      const p = this.players[b.owner];
      if (b.ready) {
        p.done[b.type] = (p.done[b.type] || 0) + 1;
        p.supMax += b.def.sup || 0;
        for (const q of b.queue) if (q.kind === 'u' && q.go) p.supUsed += UNITS[q.type].sup;
      }
    }
    for (const u of this.units)
      if (!u.dead) {
        const p = this.players[u.owner];
        p.supUsed += u.def.sup;
        p.count[u.type] = (p.count[u.type] || 0) + 1;
      }
    for (const p of this.players) p.supMax = Math.min(p.supMax, p.cap);
  }
  /** Má hráč, co stavba nebo jednotka vyžaduje? Vrací název chybějící věci nebo ''. */
  missing(p, def) {
    if (p.ban && p.ban.has(def.id)) return 'teď ne';
    for (const r of def.req ? [].concat(def.req) : []) if (!p.done[r]) return BUILDINGS[r].name;
    if (def.needs && !p.tech.has(def.needs)) return UPGRADES[def.needs].name[p.faction];
    if (def.prev && !p.tech.has(def.prev)) return UPGRADES[def.prev].name[p.faction];
    return '';
  }
  pay(p, cost) {
    if (p.J < cost[0] || p.R < cost[1]) return false;
    p.J -= cost[0];
    p.R -= cost[1];
    return true;
  }
  refund(p, cost, k = 1) {
    p.J += cost[0] * k;
    p.R += cost[1] * k;
  }

  kill(e, by) {
    if (e.dead) return;
    e.dead = true;
    e.deadT = this.t;
    const p = this.players[e.owner],
      v = e.def.cost ? e.def.cost[0] + e.def.cost[1] : 0;
    this.emit({
      e: 'death',
      id: e.id,
      kind: e.kind,
      type: e.type,
      owner: e.owner,
      x: e.x,
      z: e.z,
      face: e.face,
      by: by ? by.owner : -1,
      ent: e,
    });
    const killer =
      by && by.owner >= 0 && by.owner !== e.owner && !this.players[by.owner].neutral ? this.players[by.owner] : null;
    if (e.kind === 'u') {
      p.stat.lost++;
      p.stat.lostVal += v;
      if (killer) {
        killer.stat.killed++;
        killer.stat.killVal += v;
        // Benthos: enzymy rozloží padlého a živiny zahojí nejbližší těla
        if (killer.tech.has('enzym')) {
          let n = 0;
          this.near(e.x, e.z, 4.5, (o) => {
            if (
              n < 5 &&
              o.kind === 'u' &&
              o.owner === killer.id &&
              o.hp < o.hpMax &&
              !o.posledni &&
              o.def.tags.includes('tvor')
            ) {
              n++;
              o.hp = Math.min(o.hpMax, o.hp + 3 + 2.5 * e.def.sup);
            }
          });
          if (n) this.emit({ e: 'enzym', x: e.x, z: e.z });
        }
      }
      dropOrders(this, e);
    } else {
      if (killer) {
        killer.stat.razed++;
        killer.stat.killVal += v;
      }
      p.stat.lostVal += v;
      for (const q of e.queue) this.refund(p, q.cost, 1);
    }
    if (e.kind === 'b') {
      for (let z = e.cz; z < e.cz + e.size; z++)
        for (let x = e.cx; x < e.cx + e.size; x++) this.nav.dyn[z * this.map.w + x] = 0;
      this.navDirty = true;
      if (e.well) {
        const w = this.ents.get(e.well);
        if (w) w.taken = 0;
      }
    }
    if (
      by &&
      by.kind === 'u' &&
      by.def.f === 'chor' &&
      (by.type === 'tenor' || by.type === 'fuga') &&
      this.players[by.owner].tech.has('kvinta')
    )
      by.lesk = Math.min(by.leskMax, by.lesk + 30);
    if (e.def.tags.includes('stroj') || e.def.tags.includes('sklo') || e.kind === 'b')
      this.wrecks.push({ x: e.x, z: e.z, J: e.def.cost[0] * 0.25, t: 45, id: this.nextId++ });
    this.deadAny = true;
  }
  cleanup() {
    if (this.deadAny) {
      this.units = this.units.filter((u) => !u.dead || (this.ents.delete(u.id), false));
      this.builds = this.builds.filter((u) => !u.dead || (this.ents.delete(u.id), false));
      this.recount();
      this.deadAny = false;
    }
    if (this.tick % 20 === 0) this.wrecks = this.wrecks.filter((w) => (w.t -= 1) > 0 && w.J > 0.5);
  }
  checkEnd() {
    if (this.over || this.opt.noEnd) return;
    for (const p of this.players) {
      if (!p.alive) continue;
      const mine = this.builds.filter((b) => b.owner === p.id && !b.dead),
        hq = mine.some((b) => b.def.hq);
      // bez hlavní stavby je po půl minutě vidět na mapě, aby se poslední kout nemusel hledat
      if (hq) {
        p.lostHq = 0;
        p.shown = false;
      } else if (!p.lostHq) p.lostHq = this.t;
      else if (!p.shown && this.t - p.lostHq > 30 && mine.length) {
        p.shown = true;
        this.emit({ e: 'shown', owner: p.id, x: mine[0].x, z: mine[0].z });
      }
      const hope =
        hq ||
        this.units.some((u) => u.owner === p.id && !u.dead) ||
        mine.some((b) => b.def.train && p.J >= 50) ||
        mine.some((b) => b.queue.length);
      if (!mine.length || !hope) {
        for (const b of mine) this.kill(b, null);
        p.alive = false;
        this.emit({ e: 'defeat', owner: p.id });
        for (const u of this.units) if (u.owner === p.id) this.kill(u, null);
      }
    }
    const teams = new Set(this.players.filter((p) => p.alive).map((p) => p.team));
    if (teams.size <= 1) {
      this.over = { team: [...teams][0] ?? -1, t: this.t };
      this.emit({ e: 'over', team: this.over.team });
    }
  }
  armyValue(id) {
    let v = 0;
    for (const u of this.units) if (u.owner === id && !u.def.worker && !u.dead) v += u.def.cost[0] + u.def.cost[1];
    return v;
  }
  sample() {
    for (const p of this.players)
      p.stat.hist.push({
        t: Math.round(this.t),
        a: this.armyValue(p.id),
        J: Math.round(p.stat.J),
        R: Math.round(p.stat.R),
        w: p.count[p.F.worker] || 0,
      });
  }
}

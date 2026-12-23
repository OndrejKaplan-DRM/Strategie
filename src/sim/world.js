// Svět: entity, čas, hospodářství, stavby, smrt, vítězství. Bez DOM a bez grafiky (běží i v Node).
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { UPGRADES } from '../data/upgrades.js';
import { FACTIONS } from '../data/factions.js';
import { TAU, rng, clamp, hyp } from '../core/math.js';
import { Nav } from './nav.js';
import { Light } from './light.js';
import { stepUnits } from './units.js';
import { dropOrders } from './rozkazy.js';
import { stepCombat } from './combat.js';
import { stepZony } from './zony.js';
import { stepPosadka } from './posadka.js';
import { opust, stepPreprava } from './preprava.js';
import { Fog } from './fog.js';
import { stepMista, stepUdalosti, zalozMista } from './mista.js';
import { padlo, stepZver, zalozZver } from './zver.js';
import { HOSPODARSTVI } from './hospodarstvi.js';
import { vitez } from './druhy.js';
import { DT, TREE_MAX } from './konstanty.js';

export { DT } from './konstanty.js';
const BUCKET = 4;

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
    this.uvnitr = []; // kdo je právě v bunkru nebo na palubě (viz posadka.js)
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
    this.stada = []; // zvěř po stádech (viz zver.js)
    this.boure = 0;
    this.bw = Math.ceil(map.w / BUCKET);
    this.bh = Math.ceil(map.h / BUCKET);
    this.hash = Array.from({ length: this.bw * this.bh }, () => []);
    // strážci zahalených míst a zvěř patří nikomu: samostatný hráč, který nevyhrává, neprohrává a nikdo ho nevidí v přehledu
    const mista = opt.mista ? map.mista || [] : [];
    if (mista.length || opt.zver)
      players = [...players, { name: 'Prastaří', faction: 'priliv', color: 5, team: 30, neutral: true }];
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
      cap: opt.cap || (players.filter((q) => !q.neutral).length > 2 ? 90 : 120),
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
    if (opt.mlha === 'teren') for (const t of this.teams) this.fog.exp[t].fill(1);
    for (const t of map.trees) this.addTree(t.x, t.z, t.amt * (opt.loziska || 1));
    for (const w of map.wells) this.addWell(w.x, w.z);
    if (!opt.empty) for (const p of this.players) if (!p.neutral) this.spawnStart(p);
    if (mista.length) zalozMista(this, mista);
    if (opt.zver) zalozZver(this);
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
      face: this.rand() * TAU,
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
    if (d.naklad) u.uv = [];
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
    if (d.posadka) b.uv = [];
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
          if (!e.dead && !e.v) fn(e);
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
    if (this.stada.length) stepZver(this);
    stepUnits(this, DT);
    stepPosadka(this, DT);
    stepPreprava(this, DT);
    stepCombat(this, DT);
    stepZony(this, DT);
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
  /** Stojí místo ve světle hotového majáku, který vyhoví podmínce? */
  majak(x, z, plati) {
    const l = (m) => m.def.light && !m.dead && m.ready && hyp(m.x - x, m.z - z) < m.def.light;
    return this.builds.some((m) => l(m) && plati(m, this.players[m.owner].team));
  }
  /** Svítí na místo cizí maják? Číhající jednotku prozradí. */
  litBy(x, z, team) {
    return this.majak(x, z, (m, t) => m.mute <= 0 && t !== team);
  }
  inBeacon(e) {
    const team = this.players[e.owner].team;
    return this.majak(e.x, e.z, (m, t) => t === team);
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
    for (const l of [this.units, this.uvnitr])
      for (const u of l)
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
    if (e.zv) padlo(this, e, killer);
    else if (killer) by.zas = (by.zas || 0) + 1;
    if (e.kind === 'u') {
      p.stat.lost++;
      p.stat.lostVal += v;
      if (killer) {
        if (!e.zv) killer.stat.killed++;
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
    if (e.uv?.length) opust(this, e, by);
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
        // v náhlé smrti drží hráče naživu jen hotová hlavní stavba
        (this.opt.druh === 'srdce' ? mine.some((b) => b.def.hq && b.ready) : hq) ||
        (this.opt.druh !== 'srdce' &&
          (this.units.some((u) => u.owner === p.id && !u.dead) ||
            mine.some((b) => b.def.train && p.J >= 50) ||
            mine.some((b) => b.queue.length)));
      if (!mine.length || !hope) {
        for (const b of mine) this.kill(b, null);
        p.alive = false;
        this.emit({ e: 'defeat', owner: p.id });
        for (const u of this.units) if (u.owner === p.id) this.kill(u, null);
      }
    }
    const teams = new Set(this.players.filter((p) => p.alive).map((p) => p.team)),
      cil = vitez(this);
    if (teams.size <= 1 || cil !== null) {
      this.over = { team: teams.size <= 1 ? ([...teams][0] ?? -1) : cil, t: this.t };
      this.emit({ e: 'over', team: this.over.team });
    }
  }
  armyValue(id) {
    let v = 0;
    for (const l of [this.units, this.uvnitr])
      for (const u of l) if (u.owner === id && !u.def.worker && !u.dead) v += u.def.cost[0] + u.def.cost[1];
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
Object.assign(World.prototype, HOSPODARSTVI);

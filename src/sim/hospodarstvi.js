// Hospodářství světa: ložiska a průduchy, stavění, výroba, výzkum. Metody, které si bere World.
import { UNITS } from '../data/units.js';
import { hyp } from '../core/math.js';
import { setIdle } from './rozkazy.js';
import { vejde } from './posadka.js';
import { stepTower } from './combat.js';
import { DT, WELL_DARK, WELL_LIGHT, TREE_GROW, VRT } from './konstanty.js';

export const HOSPODARSTVI = {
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
  },
  speedOfBuild(b) {
    const f = b.def.f;
    if (f === 'hut') return b.builders > 0 ? 1 + 0.55 * (Math.min(4, b.builders) - 1) : 0;
    if (f === 'chor') return 1 + 0.5 * this.light.at(b.x, b.z);
    return 1 + 0.2 * (1 - this.light.at(b.x, b.z));
  },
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
  },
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
      } else if (t?.uv && vejde(t, u)) u.order = { t: 'nastup', id: t.id };
      else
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
  },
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
  },
  /** Vede z okolí místa cesta k některé hlavní stavbě hráče? */
  open(p, cx, cz, s) {
    const N = this.nav,
      ok = new Set();
    for (const b of this.builds) if (b.owner === p.id && b.def.hq && !b.dead) ok.add(this.mainComp(b));
    return !ok.size || N.ringCells(cx, cz, s, s).some((i) => ok.has(N.comp[i]));
  },
  sendIdleWorkers(b) {
    for (const u of this.units)
      if (!u.dead && u.owner === b.owner && u.def.worker && u.order.t === 'idle' && hyp(u.x - b.x, u.z - b.z) < 9) {
        const t = this.treesNear(b.x, b.z, 11)[0];
        if (t) {
          u.order = { t: 'gather', res: t.id };
          u.gs = 0;
        }
      }
  },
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
  },
};

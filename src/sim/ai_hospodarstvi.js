// Soupeř: hospodářství. Dělníci, stavby, výcvik, rozšiřování a výzkum.
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { UPGRADES } from '../data/upgrades.js';
import { hyp } from '../core/math.js';
import { labItems } from './commands.js';
import { canPlace, findSpot } from './place.js';
import { duel } from '../data/vs.js';
import { MIX, LAB } from './ai_plany.js';

const DOCHAZI = 900; // pod tolik iridia u centrály se hledá nové ložisko

/** Metody třídy AI (this = soupeř). */
export const AiHospodarstvi = {
  economy() {
    const { W, p, D, F } = this;
    if (!this.bs) this.look();
    this.look();
    const hqs = this.hqs(),
      rh = hqs.filter((b) => b.ready);
    if (!this.bs.length) return;
    if (rh.length) {
      const h = rh.sort(
        (a, b) => hyp(a.x - this.home.x, a.z - this.home.z) - hyp(b.x - this.home.x, b.z - this.home.z)
      )[0];
      this.home = { x: h.x, z: h.z };
    }
    this.assign(rh);
    this.pastevec();
    const sup = p.supUsed,
      ruda = D.id > 0 && W.opt.druh === 'ruda',
      wq = this.queued(F.worker),
      aSup = (this.us || []).reduce((q, u) => q + u.def.sup, 0),
      due = Math.max(0, (W.t - 130) / 60) * 5.4,
      thin = D.id > 1 && aSup < Math.min(40, due);
    // zkušený soupeř rozšiřuje hospodářství jen pod ochranou vojska
    const want = Math.min(
      D.workers + (ruda ? 10 : 0),
      rh.length * 16 + (hqs.length > rh.length ? 6 : 0) + 1,
      thin ? Math.max(21, this.ws.length) : 99
    );
    let danger = W.t - this.hurtT < 8 && this.threat > this.power(this.us) * 0.8;
    // dělníci
    if (this.ws.length + wq < want && !(danger && this.ws.length > 10))
      for (const h of rh)
        if (
          h.queue.length < (D.id > 1 && p.J > 300 ? 2 : 1) &&
          p.supUsed + 1 <= p.supMax &&
          this.ws.length + this.queued(F.worker) < want
        )
          this.cmd([h.id], { t: 'train', type: F.worker });
    // zázemí
    const prodCap = this.bs.reduce((s, b) => s + (b.ready && b.def.train ? (b.def.hq ? 1 : 2.6) : 0), 0),
      free = p.supMax - sup,
      growing =
        this.bs.filter((b) => !b.ready && b.def.sup).reduce((s, b) => s + b.def.sup, 0) + this.planned(F.supply) * 8;
    if (
      p.supMax < p.cap &&
      free + growing < Math.min(18, 2.5 + prodCap * (D.id ? 0.95 : 0.5)) &&
      this.buildingNow(F.supply) < (sup > 50 ? 3 : 1) + (free < 2 ? 1 : 0)
    ) {
      if (this.construct(F.supply)) return;
      if (p.J < 100 && free <= 2) return;
    }
    let save = null;
    // Vytěžená základna už neživí. Kde zbývá míň než dvě ložiska, tam má nová centrála přednost i před vojskem.
    const prazdne = D.id > 0 ? rh.filter((h) => this.iridiumU(h) < DOCHAZI).length : 0,
      nouze = prazdne > 0 && hqs.length - prazdne + this.planned(F.hq) < Math.min(2, D.bases);
    if (nouze && !danger && this.nextBase()) {
      const c = BUILDINGS[F.hq].cost;
      if (p.J >= c[0] && p.R >= c[1] && this.construct(F.hq)) return;
      save = Object.assign([...c], { vse: true }); // šetří se na ni celá cena, jinak by ji vojsko pořád ukusovalo
    }
    // plán staveb
    const done = (t) => this.bs.filter((b) => b.type === t).length + this.planned(t) - (t === F.hq ? prazdne : 0);
    for (const [type, n, at] of this.plan) {
      if (done(type) >= n) continue;
      const d = BUILDINGS[type];
      if (d.hq && (nouze || done(type) >= D.bases + (ruda ? 1 : 0) || (thin && done(type) >= 2))) continue;
      if (d.well && !this.freeWell()) continue;
      if (sup < at && p.J < 700) break;
      if (W.missing(p, d)) {
        if (this.bs.some((b) => b.type === d.req[0] && !b.ready)) break;
        continue;
      }
      if (danger && !d.train) break;
      if (p.J >= d.cost[0] && p.R >= d.cost[1]) {
        if (this.construct(type)) return;
        continue;
      }
      if (!save && (p.J < d.cost[0] || p.R + 25 >= d.cost[1])) save = d.cost;
      break;
    }
    // věže u ložisek, když přišel nájezd
    if (
      D.id > 0 &&
      this.raids > 1 &&
      p.done[F.basic] &&
      this.bs.filter((b) => b.def.tower).length < hqs.length * (D.id > 1 ? 2 : 1) &&
      p.J > 150
    ) {
      if (this.construct(F.tower)) this.raids = 0;
    }
    // bunkr na straně k nepříteli, když je kým ho obsadit
    if (
      F.bunkr &&
      D.id > 0 &&
      !danger &&
      p.done[F.basic] &&
      p.J > 220 &&
      (p.count[UNITS.nytar.id] || 0) > 5 &&
      this.bs.filter((b) => b.def.posadka).length < Math.min(D.id, hqs.length)
    )
      this.construct(F.bunkr);
    // výzkum
    if (D.lab && !danger)
      for (const b of this.bs)
        if (b.ready && b.def.lab && !b.queue.length) {
          const items = labItems(W, p, b.def);
          for (const id of LAB[p.faction]) {
            const it = items.find((q) => q === id || UPGRADES[q].prev === id);
            if (!it || p.tech.has(it) || (p.res && p.res.has(it))) continue;
            const u = UPGRADES[it];
            if (u.req && !p.done[u.req]) continue;
            if (p.tech.size >= D.lab) break;
            if (p.J >= u.cost[0] + (save ? 60 : 0) && p.R >= u.cost[1] && sup > 26) {
              this.cmd([b.id], { t: 'research', id: it });
            } else if (!save && D.id > 1 && sup > 34 && p.tech.size < (W.t - 230) / 70) save = u.cost; // na další vylepšení se šetří
            break;
          }
        }
    this.train(save, danger);
    // přebytek: další výrobny
    if (
      D.id > 0 &&
      p.J > (D.id > 1 ? 380 + (save ? 60 : 0) : 650) &&
      sup > (D.id > 1 ? 20 : 40) &&
      this.bs.filter((b) => !b.ready && b.def.train && !b.def.hq).length < 2
    ) {
      const t = p.R > 250 ? F.tech : F.basic;
      if (this.bs.filter((b) => b.type === t).length < 5) this.construct(t);
    }
  },
  /** Kolik iridia zbývá dělníkům na dosah centrály. */
  iridiumU(h) {
    return this.W.treesNear(h.x, h.z, 10.5).reduce((s, t) => s + t.amt, 0);
  },
  queued(type) {
    let n = 0;
    for (const b of this.bs) for (const q of b.queue) if (q.type === type) n++;
    return n;
  },
  /** Stavby, na které už někdo jde, ale ještě nestojí. */
  planned(type) {
    let n = 0;
    for (const u of this.ws || []) for (const o of [u.order, ...u.queue]) if (o.t === 'build' && o.type === type) n++;
    return n;
  },
  buildingNow(type) {
    return this.bs.filter((b) => b.type === type && !b.ready).length + this.planned(type);
  },
  freeWell() {
    const { W } = this;
    for (const h of this.hqs())
      if (h.ready) for (const w of W.wells) if (!w.taken && hyp(w.x - h.x, w.z - h.z) < 11) return w;
    return null;
  },
  train(save, danger) {
    const { W, p, D } = this,
      mixes = MIX[p.faction],
      stage = p.done[this.F.air] ? 2 : p.done[this.F.tech] ? 1 : 0,
      mix = { ...mixes[stage] };
    // reakce na letectvo
    if (this.enemyAir > 0.25) {
      for (const k in mix) {
        const w = UNITS[k].w;
        if (w && !w.air) mix[k] *= 0.45;
        else if (w) mix[k] *= 1.4;
      }
    }
    // odpověď na to, co u nepřítele viděl
    if (D.id > 0 && this.comp) {
      let s = 0;
      for (const t in this.comp) s += this.comp[t];
      if (s > 0.12)
        for (const k in mix)
          if (UNITS[k].w) {
            let e = 0;
            for (const t in this.comp) e += (this.comp[t] / s) * duel(k, t);
            mix[k] *= Math.exp(e * (D.id > 1 ? 1.25 : 0.6));
          }
    }
    const cnt = {},
      tot = Object.values(mix).reduce((a, b) => a + b, 0);
    let n = 0;
    for (const u of this.us) {
      cnt[u.type] = (cnt[u.type] || 0) + 1;
      n++;
    }
    for (const b of this.bs)
      for (const q of b.queue)
        if (q.kind === 'u' && !UNITS[q.type].worker) {
          cnt[q.type] = (cnt[q.type] || 0) + 1;
          n++;
        }
    if (D.id === 0 && n > 16) return;
    const prod = this.bs
      .filter((b) => b.ready && b.def.train && !b.def.hq)
      .sort((a, b) => b.def.cost[1] - a.def.cost[1]);
    const nosic = !danger && this.chceNosic() ? this.F.nosic : '';
    for (const b of prod) {
      if (b.queue.length >= (p.J > 500 ? 2 : 1)) continue;
      if (nosic && b.def.train.includes(nosic) && p.supUsed + 2 <= p.supMax) {
        if (this.cmd([b.id], { t: 'train', type: nosic })) continue;
      }
      if (this.R() > D.prod) continue;
      let best = null,
        bs = 1e9;
      for (const t of b.def.train) {
        if (!mix[t] || W.missing(p, UNITS[t])) continue;
        const d = UNITS[t],
          s = ((cnt[t] || 0) + 0.5) / ((n + 1) * (mix[t] / tot));
        const c = d.cost,
          res = danger ? 0 : save?.vse ? 1 : save ? 0.75 : 0;
        if (p.R < c[1]) {
          if (s < 0.5 && c[1] - p.R < 60) continue;
          continue;
        }
        if (p.J < c[0] + (save ? save[0] * res : 0) || p.R < c[1] + (save ? save[1] * res : 0)) continue;
        if (s < bs) {
          bs = s;
          best = t;
        }
      }
      if (best && p.supUsed + UNITS[best].sup <= p.supMax) {
        this.cmd([b.id], { t: 'train', type: best });
        cnt[best] = (cnt[best] || 0) + 1;
        n++;
      }
    }
    const r = this.rallyPoint();
    for (const b of prod)
      if (!b.rally || hyp(b.rally.x - r.x, b.rally.z - r.z) > 5)
        b.rally = { x: r.x + (b.seed - 0.5) * 4, z: r.z + (((b.seed * 7) % 1) - 0.5) * 4, id: 0 };
  },
  construct(type) {
    const { W, p } = this,
      d = BUILDINGS[type];
    if (p.J < d.cost[0] || p.R < d.cost[1] || W.missing(p, d)) return false;
    const hqs = this.hqs();
    let spot = null,
      base = this.home;
    if (d.hq) {
      const b = this.nextBase();
      if (!b) return false;
      spot = this.mistoCentraly(type, b);
      if (!spot) return false;
    } else if (d.well) {
      const w = this.freeWell();
      if (!w) return false;
      spot = { cx: w.cx, cz: w.cz };
    } else if (d.posadka) {
      const h = hqs[hqs.length - 1],
        r = this.rallyPoint();
      if (!h) return false;
      spot = findSpot(W, p, type, h.x, h.z, this.R, {
        min: 5,
        max: 10,
        want: 7,
        score: (x, z) => 0.35 * hyp(x - r.x, z - r.z),
      });
    } else if (d.tower) {
      const h = this.raidAt
        ? hqs.sort(
            (a, b) => hyp(a.x - this.raidAt.x, a.z - this.raidAt.z) - hyp(b.x - this.raidAt.x, b.z - this.raidAt.z)
          )[0]
        : hqs[hqs.length - 1];
      if (!h) return false;
      spot = findSpot(W, p, type, h.x, h.z, this.R, { min: 4.5, max: 8.5, want: 6 });
    } else {
      const rh = hqs.filter((b) => b.ready);
      if (rh.length > 1 && (d.sup || d.light) && this.R() < 0.5) base = this.R.pick(rh);
      const c = { x: W.map.w / 2, z: W.map.h / 2 },
        dir = Math.sign(1);
      spot = findSpot(W, p, type, base.x, base.z, this.R, {
        min: 5,
        max: d.sup ? 16 : 14,
        want: d.sup ? 11 : 9,
        gap: 2,
        score: (x, z) => (d.train ? 0.12 : d.light ? 0.05 : -0.05) * hyp(x - c.x, z - c.z) * dir,
      });
      if (!spot) spot = findSpot(W, p, type, base.x, base.z, this.R, { min: 5, max: 21, want: 14, gap: 1, tries: 300 });
      // doma je plno: zkusí ostatní základny
      if (!spot)
        for (const h of this.R.shuffle ? this.R.shuffle([...rh]) : rh) {
          if (h.x === base.x && h.z === base.z) continue;
          spot = findSpot(W, p, type, h.x, h.z, this.R, { min: 5, max: 16, want: 10, gap: 1, tries: 260 });
          if (spot) break;
        }
    }
    if (!spot) return false;
    if (d.f === 'priliv' && !d.hq) return this.cmd([], { t: 'build', type, ...spot });
    const w = this.ws
      .filter((u) => (u.order.t === 'gather' && !u.queue.length) || u.order.t === 'idle')
      .sort(
        (a, b) =>
          hyp(a.x - spot.cx, a.z - spot.cz) +
          (a.gs === 1 ? 3 : 0) +
          a.carry * 0.3 -
          hyp(b.x - spot.cx, b.z - spot.cz) -
          (b.gs === 1 ? 3 : 0) -
          b.carry * 0.3
      );
    if (!w.length) return false;
    const ok = this.cmd([w[0].id], { t: 'build', type, ...spot });
    return ok;
  },
  /** Přesné místo u ložiska, nebo co nejblíž, když tam něco překáží. Kde to nejde vůbec, tam se chvíli nevrací. */
  mistoCentraly(type, b) {
    const { W, p } = this,
      x = Math.round(b.x - 2.5),
      z = Math.round(b.z - 2.5);
    for (let r = 0; r <= 3; r++)
      for (let dz = -r; dz <= r; dz++)
        for (let dx = -r; dx <= r; dx++)
          if (Math.max(Math.abs(dx), Math.abs(dz)) === r && !canPlace(W, p, type, x + dx, z + dz))
            return { cx: x + dx, cz: z + dz };
    (this.nejde ||= {})[b.x + '_' + b.z] = W.t + 45;
    return null;
  },
  /** Nejvýhodnější volné ložisko. Kde hlídají dravci, tam se staví až po vyčištění (i = i hlídaná). */
  nextBase(i) {
    const { W, p } = this;
    let best = null,
      bs = 1e9;
    const s = W.map.starts[p.start];
    for (const b of W.map.bases) {
      if (this.nejde?.[b.x + '_' + b.z] > W.t) continue;
      if (
        W.builds.some(
          (q) => !q.dead && q.def.hq && hyp(q.x - b.x, q.z - b.z) < 7 && (q.owner === p.id || this.known.has(q.id))
        )
      )
        continue;
      if (
        this.ws.some(
          (u) =>
            u.order.t === 'build' &&
            BUILDINGS[u.order.type].hq &&
            hyp(u.order.cx + 2.5 - b.x, u.order.cz + 2.5 - b.z) < 5
        )
      )
        continue;
      let d = hyp(b.x - s.x, b.z - s.z);
      for (const o of W.players)
        if (!W.ally(o.id, p.id) && o.alive) {
          const e = W.map.starts[o.start];
          if (e) d += Math.max(0, 55 - hyp(b.x - e.x, b.z - e.z)) * 1.4;
        }
      for (const k of this.known.values()) if (hyp(k.x - b.x, k.z - b.z) < 16) d += 60;
      const amt = W.treesNear(b.x, b.z, 9).reduce((q, t) => q + t.amt, 0);
      if (amt < 2500) d += 40;
      if (!i && this.hlidano(b)) d += 45;
      if (d < bs) {
        bs = d;
        best = b;
      }
    }
    return bs < 140 && (i || !this.hlidano(best)) ? best : null;
  },
  /** Rozdělí dělníky k základnám a k rozestavěným stavbám. */
  assign(rh) {
    const { W } = this;
    const load = rh.map((h) => ({ h, trees: W.treesNear(h.x, h.z, 10.5), n: 0, us: [] })).filter((l) => l.trees.length);
    for (const u of this.ws)
      if (u.order.t === 'gather') {
        let b = null,
          bd = 13;
        for (const l of load) {
          const d = hyp(l.h.x - u.x, l.h.z - u.z);
          if (d < bd) {
            bd = d;
            b = l;
          }
        }
        if (b) {
          b.n++;
          b.us.push(u);
        }
      }
    if (this.F.id === 'hut')
      for (const b of this.bs)
        if (!b.ready) {
          const on = this.ws.filter((u) => u.order.t === 'construct' && u.order.id === b.id).length,
            w = b.def.train || b.def.hq ? (this.ws.length > 16 ? 2 : 1) : 1;
          if (on < w && !this.ws.some((u) => u.order.t === 'build')) {
            const u = this.ws
              .filter((q) => q.order.t === 'gather' || q.order.t === 'idle')
              .sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z))[0];
            if (u) this.cmd([u.id], { t: 'repair', id: b.id });
          }
        }
    if (this.F.id === 'hut' && W.t - this.hurtT > 6)
      for (const b of this.bs)
        if (b.ready && b.hp < b.hpMax * 0.7) {
          const on = this.ws.filter((u) => u.order.t === 'repair' && u.order.id === b.id).length;
          if (on < 2) {
            const u = this.ws
              .filter((q) => q.order.t === 'gather')
              .sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z))[0];
            if (u && hyp(u.x - b.x, u.z - b.z) < 18) this.cmd([u.id], { t: 'repair', id: b.id });
          }
        }
    if (!load.length) return;
    for (const u of this.ws)
      if (u.order.t === 'idle') {
        const l = load.sort((a, b) => a.n / a.trees.length - b.n / b.trees.length)[0];
        this.cmd([u.id], { t: 'gather', id: l.trees[(l.n * 3) % l.trees.length].id });
        l.n++;
      }
    if (load.length > 1 && W.t > (this.moveT || 0)) {
      load.sort((a, b) => a.n / a.trees.length - b.n / b.trees.length);
      const lo = load[0],
        hi = load[load.length - 1];
      const over = Math.min(6, Math.floor((hi.n / hi.trees.length - lo.n / lo.trees.length) * lo.trees.length * 0.45));
      if (hi.n > hi.trees.length * 1.5 && over >= 2) {
        this.moveT = W.t + 12;
        this.cmd(
          hi.us.slice(0, over).map((u) => u.id),
          { t: 'gather', id: lo.trees[0].id }
        );
      }
    }
  },
};

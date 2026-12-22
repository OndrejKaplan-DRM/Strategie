// Soupeř. Hraje stejnými příkazy jako člověk a vidí jen to, co vidí jeho vojsko.
import { UNITS, ABILITIES } from '../data/units.js';
import { BUILDINGS, UPGRADES } from '../data/buildings.js';
import { rng, hyp, clamp } from '../core/math.js';
import { command, labItems } from './commands.js';
import { findSpot } from './place.js';
import { abilityReady, edgeDist } from './combat.js';
import { duel } from '../data/vs.js';

export const DIFFS = [
  {
    id: 0,
    name: 'Učeň',
    text: 'Klidný soupeř na seznámení. Staví pomalu a posílá malé vlny.',
    every: 60,
    workers: 15,
    bases: 1,
    micro: 0,
    first: 330,
    wave: 8,
    gap: 140,
    lab: 0,
    bonus: 1,
    prod: 0.55,
  },
  {
    id: 1,
    name: 'Tovaryš',
    text: 'Rozumný soupeř. Rozšiřuje se, vylepšuje a útočí ve vlnách.',
    every: 24,
    workers: 32,
    bases: 2,
    micro: 1,
    first: 270,
    wave: 16,
    lab: 3,
    bonus: 1,
    prod: 0.85,
  },
  {
    id: 2,
    name: 'Mistr',
    text: 'Plné hospodářství, přepady a načasování podle světla.',
    every: 10,
    workers: 46,
    bases: 4,
    micro: 2,
    first: 200,
    wave: 22,
    lab: 9,
    bonus: 1,
    prod: 1,
  },
  {
    id: 3,
    name: 'Velmistr',
    text: 'Jako Mistr, ale těží o 30 % víc. Přiznaná nefér výhoda.',
    every: 6,
    workers: 50,
    bases: 5,
    micro: 2,
    first: 180,
    wave: 24,
    lab: 9,
    bonus: 1.3,
    prod: 1,
  },
];
// Plány: [stavba, kolik jich má být, od jakého využitého zázemí]
const PLANS = {
  hut: {
    vyrovnany: [
      ['kotelna', 1, 9],
      ['kovarna', 1, 11],
      ['jimka', 1, 13],
      ['kovarna', 2, 17],
      ['pec', 2, 22],
      ['rysovna', 1, 27],
      ['valcovna', 1, 28],
      ['jimka', 3, 34],
      ['valcovna', 2, 44],
      ['kovarna', 3, 48],
      ['pec', 3, 58],
      ['dok', 1, 62],
      ['jimka', 5, 66],
      ['valcovna', 3, 76],
      ['pec', 4, 90],
    ],
    spech: [
      ['kotelna', 1, 9],
      ['kovarna', 1, 10],
      ['kovarna', 2, 12],
      ['jimka', 1, 16],
      ['kovarna', 3, 20],
      ['valcovna', 1, 26],
      ['pec', 2, 30],
      ['rysovna', 1, 34],
      ['valcovna', 2, 44],
      ['jimka', 3, 46],
      ['pec', 3, 60],
      ['dok', 1, 66],
      ['valcovna', 3, 76],
    ],
    hospodar: [
      ['kotelna', 1, 9],
      ['pec', 2, 15],
      ['kovarna', 1, 16],
      ['jimka', 1, 19],
      ['kovarna', 2, 24],
      ['valcovna', 1, 30],
      ['rysovna', 1, 32],
      ['jimka', 3, 36],
      ['valcovna', 2, 42],
      ['pec', 3, 48],
      ['kovarna', 4, 54],
      ['dok', 1, 62],
      ['jimka', 5, 64],
      ['valcovna', 4, 76],
      ['pec', 4, 86],
    ],
  },
  priliv: {
    vyrovnany: [
      ['polyp', 1, 9],
      ['lihen', 1, 11],
      ['vak', 1, 14],
      ['utes', 2, 19],
      ['lihen', 2, 21],
      ['hlubina', 1, 28],
      ['perlorodka', 1, 30],
      ['vak', 3, 36],
      ['hlubina', 2, 42],
      ['lihen', 3, 46],
      ['utes', 3, 52],
      ['vir', 1, 56],
      ['vak', 5, 62],
      ['hlubina', 3, 72],
      ['vir', 2, 80],
      ['utes', 4, 88],
    ],
    spech: [
      ['polyp', 1, 9],
      ['lihen', 1, 10],
      ['lihen', 2, 12],
      ['lihen', 3, 18],
      ['utes', 2, 24],
      ['vak', 1, 26],
      ['hlubina', 1, 32],
      ['perlorodka', 1, 36],
      ['vak', 3, 42],
      ['utes', 3, 54],
      ['hlubina', 2, 54],
      ['vir', 1, 62],
      ['vir', 2, 80],
    ],
    hospodar: [
      ['polyp', 1, 9],
      ['utes', 2, 14],
      ['lihen', 1, 15],
      ['vak', 1, 18],
      ['lihen', 2, 24],
      ['utes', 3, 32],
      ['hlubina', 1, 32],
      ['vak', 3, 36],
      ['perlorodka', 1, 38],
      ['vir', 1, 48],
      ['lihen', 4, 52],
      ['vak', 5, 58],
      ['hlubina', 3, 66],
      ['vir', 2, 72],
      ['utes', 4, 84],
    ],
  },
  chor: {
    vyrovnany: [
      ['majak', 1, 9],
      ['zkusebna', 1, 11],
      ['kalich', 1, 13],
      ['zkusebna', 2, 18],
      ['klenba', 2, 22],
      ['ladirna', 1, 27],
      ['kur', 1, 29],
      ['kalich', 3, 33],
      ['zkusebna', 3, 42],
      ['kur', 2, 48],
      ['klenba', 3, 56],
      ['rozeta', 1, 58],
      ['kalich', 5, 62],
      ['zkusebna', 4, 72],
      ['rozeta', 2, 80],
      ['klenba', 4, 90],
    ],
    spech: [
      ['majak', 1, 9],
      ['zkusebna', 1, 10],
      ['zkusebna', 2, 12],
      ['kalich', 1, 16],
      ['zkusebna', 3, 22],
      ['ladirna', 1, 28],
      ['klenba', 2, 30],
      ['kur', 1, 38],
      ['kalich', 3, 42],
      ['rozeta', 1, 56],
      ['klenba', 3, 60],
      ['kur', 2, 66],
      ['rozeta', 2, 80],
    ],
    hospodar: [
      ['majak', 1, 9],
      ['klenba', 2, 15],
      ['zkusebna', 1, 16],
      ['kalich', 1, 19],
      ['zkusebna', 2, 25],
      ['kur', 1, 32],
      ['kalich', 3, 34],
      ['ladirna', 1, 36],
      ['klenba', 3, 46],
      ['rozeta', 1, 48],
      ['zkusebna', 4, 54],
      ['kalich', 5, 60],
      ['rozeta', 2, 70],
      ['kur', 2, 74],
      ['klenba', 4, 86],
    ],
  },
};
// Složení vojska: podíly podle fáze (raná, střední, pozdní)
const MIX = {
  hut: [
    { nytar: 5, topic: 2.2 },
    { nytar: 5, topic: 2.2, beran: 1.6, houfnice: 1.2, magnet: 0.5 },
    { nytar: 4, topic: 1.8, beran: 1.7, houfnice: 1.6, magnet: 0.6, vzducholod: 0.7, vyhen: 0.7 },
  ],
  priliv: [
    { hejno: 4, jezovka: 3 },
    { hejno: 4, jezovka: 4, zelva: 1.3, pistolnice: 1.7, sirena: 0.4 },
    { hejno: 3, jezovka: 4, zelva: 1.5, pistolnice: 2, sirena: 0.5, manta: 1.6, leviatan: 0.6 },
  ],
  chor: [
    { tenor: 3, sopran: 2 },
    { tenor: 3, sopran: 3, fuga: 1.2, kanon: 1, kantor: 0.4 },
    { tenor: 3, sopran: 3, fuga: 1.2, kanon: 1.2, kantor: 0.5, flazolet: 1.4, requiem: 0.6 },
  ],
};
const LAB = {
  hut: ['hlaven', 'utok1', 'pist', 'pancir1', 'odpich'],
  priliv: ['proud', 'utok1', 'pancir1', 'solna', 'hlas'],
  chor: ['tah', 'utok1', 'kvinta', 'lesk1', 'partitura'],
};

export class AI {
  constructor(W, p, diff = 1) {
    this.W = W;
    this.p = p;
    p.ai = this;
    this.F = p.F;
    this.D = DIFFS[diff];
    p.bonus = this.D.bonus * (p.bonus || 1);
    this.R = rng((W.opt.seed ?? 7) * 131 + p.id * 977 + 13);
    const styles = ['vyrovnany', 'vyrovnany', 'spech', 'hospodar'];
    this.style = W.opt.style || (diff === 0 ? 'vyrovnany' : this.R.pick(styles));
    this.plan = PLANS[p.faction][this.style];
    this.known = new Map();
    this.home = { ...W.map.starts[p.start] };
    this.state = 'home';
    this.waveN = 0;
    this.stateT = 0;
    this.harass = new Set();
    this.guardT = 0;
    this.off = p.id * 3;
    this.hurtT = -99;
    this.waitLight = 0;
    this.enemyAir = 0;
    this.pausedT = 0;
    this.scoutT = 0;
  }
  cmd(ids, c) {
    return command(this.W, this.p.id, ids, c);
  }
  mine(type) {
    const o = [];
    for (const u of this.W.units) if (!u.dead && u.owner === this.p.id && u.type === type) o.push(u);
    return o;
  }
  step() {
    const { W, p } = this;
    if (!p.alive || W.over) return;
    const k = W.tick + this.off;
    if (k % 20 === 0) this.look();
    if (k % this.D.every === 0) this.economy();
    if (k % 10 === 5) this.army();
    if (this.D.micro && k % (this.D.micro > 1 ? 7 : 16) === 3) this.micro();
  }
  /** Zapamatuje si, co je právě vidět. */
  look() {
    const { W, p } = this;
    let air = 0,
      val = 0;
    const comp = {};
    this.us = [];
    this.ws = [];
    this.bs = [];
    for (const u of W.units) {
      if (u.dead) continue;
      if (u.owner === p.id) {
        if (!u.script) (u.def.worker ? this.ws : this.us).push(u);
      } else if (!W.ally(u.owner, p.id) && W.fog.sees(p.team, u)) {
        const v = u.def.cost[0] + u.def.cost[1];
        if (!u.def.worker) {
          val += v;
          comp[u.type] = (comp[u.type] || 0) + v;
          if (u.def.air) air += v;
        }
      }
    }
    {
      const dt = W.t - (this.seenT ?? W.t);
      this.seenT = W.t;
      this.seen = Math.max(val, (this.seen || 0) * Math.exp(-dt / 95));
    }
    if (val > 200) this.enemyAir += (air / val - this.enemyAir) * 0.12;
    if (val > 150) {
      const C = (this.comp ||= {});
      for (const t in C) C[t] *= 0.94;
      for (const t in comp) C[t] = (C[t] || 0) + 0.06 * (comp[t] / val);
    }
    for (const b of W.builds) {
      if (b.dead) continue;
      if (b.owner === p.id) this.bs.push(b);
      else if (!W.ally(b.owner, p.id) && W.fog.sees(p.team, b))
        this.known.set(b.id, {
          id: b.id,
          x: b.x,
          z: b.z,
          type: b.type,
          hq: !!b.def.hq,
          tower: !!b.def.tower,
          owner: b.owner,
          t: W.t,
        });
    }
    for (const [id, k] of this.known)
      if (!W.get(id) && W.fog.seesCell(p.team, k.x, k.z)) this.known.delete(id);
      else if (!W.get(id) && W.t - k.t > 60) this.known.delete(id);
  }
  hqs() {
    return this.bs.filter((b) => b.def.hq);
  }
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
    const sup = p.supUsed,
      wq = this.queued(F.worker),
      aSup = (this.us || []).reduce((q, u) => q + u.def.sup, 0),
      due = Math.max(0, (W.t - 130) / 60) * 5.4,
      thin = D.id > 1 && aSup < Math.min(40, due);
    // zkušený soupeř rozšiřuje hospodářství jen pod ochranou vojska
    const want = Math.min(
      D.workers,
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
    // plán staveb
    let save = null;
    const done = (t) => this.bs.filter((b) => b.type === t).length + this.planned(t);
    for (const [type, n, at] of this.plan) {
      if (done(type) >= n) continue;
      const d = BUILDINGS[type];
      if (d.hq && (done(type) >= D.bases || (thin && done(type) >= 2))) continue;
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
      if (p.J < d.cost[0] || p.R + 25 >= d.cost[1]) save = d.cost;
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
            }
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
  }
  queued(type) {
    let n = 0;
    for (const b of this.bs) for (const q of b.queue) if (q.type === type) n++;
    return n;
  }
  /** Stavby, na které už někdo jde, ale ještě nestojí. */
  planned(type) {
    let n = 0;
    for (const u of this.ws || []) for (const o of [u.order, ...u.queue]) if (o.t === 'build' && o.type === type) n++;
    return n;
  }
  buildingNow(type) {
    return this.bs.filter((b) => b.type === type && !b.ready).length + this.planned(type);
  }
  freeWell() {
    const { W } = this;
    for (const h of this.hqs())
      if (h.ready) for (const w of W.wells) if (!w.taken && hyp(w.x - h.x, w.z - h.z) < 11) return w;
    return null;
  }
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
    for (const b of prod) {
      if (b.queue.length >= (p.J > 500 ? 2 : 1)) continue;
      if (this.R() > D.prod) continue;
      let best = null,
        bs = 1e9;
      for (const t of b.def.train) {
        if (!mix[t] || W.missing(p, UNITS[t])) continue;
        const d = UNITS[t],
          s = ((cnt[t] || 0) + 0.5) / ((n + 1) * (mix[t] / tot));
        const c = d.cost,
          res = danger ? 0 : save ? 0.75 : 0;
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
  }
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
      spot = { cx: Math.round(b.x - 2.5), cz: Math.round(b.z - 2.5) };
    } else if (d.well) {
      const w = this.freeWell();
      if (!w) return false;
      spot = { cx: w.cx, cz: w.cz };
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
  }
  nextBase() {
    const { W, p } = this;
    let best = null,
      bs = 1e9;
    const s = W.map.starts[p.start];
    for (const b of W.map.bases) {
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
      if (d < bs) {
        bs = d;
        best = b;
      }
    }
    return bs < 140 ? best : null;
  }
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
  }

  // ── vojsko ──
  power(us) {
    let v = 0;
    for (const u of us)
      v += (u.def.cost[0] + u.def.cost[1] * 1.1) * (0.35 + (0.65 * (u.hp + u.lesk)) / (u.hpMax + u.leskMax));
    return v;
  }
  enemiesNear(x, z, r) {
    const { W, p } = this,
      o = [];
    W.near(x, z, r, (e) => {
      if (e.owner >= 0 && !W.ally(e.owner, p.id) && hyp(e.x - x, e.z - z) < r + e.r && W.fog.sees(p.team, e)) o.push(e);
    });
    return o;
  }
  rallyPoint() {
    const { W } = this,
      hq = this.hqs().filter((b) => b.ready);
    const c = { x: W.map.w / 2, z: W.map.h / 2 };
    if (!hq.length) return this.home;
    const f = hq.sort((a, b) => hyp(a.x - c.x, a.z - c.z) - hyp(b.x - c.x, b.z - c.z))[0],
      l = hyp(c.x - f.x, c.z - f.z) || 1,
      k = Math.min(9, l * 0.4);
    const i = W.nav.nearestFree(f.x + ((c.x - f.x) / l) * k, f.z + ((c.z - f.z) / l) * k, W.mainComp(f), 2);
    return i < 0 ? this.home : { x: (i % W.map.w) + 0.5, z: ((i / W.map.w) | 0) + 0.5 };
  }
  target() {
    const { W, p } = this,
      c = this.center || this.home;
    let best = null,
      bs = 1e9;
    for (const k of this.known.values()) {
      const s =
        hyp(k.x - c.x, k.z - c.z) + (k.hq ? -14 : 0) + (k.tower ? 6 : 0) + (this.known.size > 6 && !k.hq ? 8 : 0);
      if (s < bs) {
        bs = s;
        best = k;
      }
    }
    if (best) return best;
    const seen = (b) => (this.checked && this.checked[b.x + '_' + b.z]) || 0;
    const l = [
      ...W.players
        .filter((o) => o.alive && !W.ally(o.id, p.id))
        .map((o) => W.map.starts[o.start])
        .filter(Boolean),
      ...W.map.bases,
    ]
      .filter((b) => !this.bs.some((q) => hyp(q.x - b.x, q.z - b.z) < 10))
      .sort((a, b) => seen(a) - seen(b) || (a.start === undefined ? -1 : 1));
    return l[0] || null;
  }
  army() {
    const { W, p, D } = this;
    if (!this.us) return;
    const all = this.us.filter((u) => !u.dead && !this.harass.has(u.id));
    this.checked = this.checked || {};
    this.squad = this.squad || new Set();
    for (const b of W.map.bases) if (W.fog.seesCell(p.team, b.x, b.z)) this.checked[b.x + '_' + b.z] = W.t;
    for (const id of this.squad) if (!W.get(id)) this.squad.delete(id);
    const mode = this.state,
      us = mode === 'home' ? all : all.filter((u) => this.squad.has(u.id)),
      rest = mode === 'home' ? [] : all.filter((u) => !this.squad.has(u.id));
    let cx = this.home.x,
      cz = this.home.z;
    if (us.length) {
      cx = median(us.map((u) => u.x));
      cz = median(us.map((u) => u.z));
      this.center = { x: cx, z: cz };
    }
    // obrana
    let worst = null,
      wv = 0;
    this.threat = 0;
    for (const b of this.bs) {
      if (b.dead || (W.tick / 10 + b.id) % 2 >= 1) continue;
      const e = this.enemiesNear(b.x, b.z, b.def.hq ? 13 : 8).filter((q) => q.kind === 'u');
      if (!e.length) continue;
      const v = this.power(e);
      if (v > wv) {
        wv = v;
        worst = e[0];
      }
    }
    if (worst) {
      this.threat = wv;
      this.defT = W.t;
      this.defAt = { x: worst.x, z: worst.z };
    }
    if (W.t - (this.defT || -99) < 4 && this.defAt) {
      const A = this.defAt,
        near = mode === 'home' ? us : [...rest, ...us.filter((u) => hyp(u.x - A.x, u.z - A.z) < 26)];
      if (W.t > this.guardT) {
        this.guardT = W.t + 1.5;
        const l = near.filter((u) => !(u.tgt && W.get(u.tgt)) && u.order.t !== 'cast');
        if (l.length)
          this.cmd(
            l.map((u) => u.id),
            { t: 'amove', x: A.x, z: A.z }
          );
        // velký útok na základnu: vojsko v poli se vrátí, když není skoro u cíle
        if (
          mode === 'attack' &&
          this.threat > this.power(near) * 1.2 &&
          this.tgt &&
          hyp(cx - this.tgt.x, cz - this.tgt.z) > 26 &&
          hyp(cx - A.x, cz - A.z) < 70
        ) {
          this.state = 'home';
          this.squad.clear();
        }
      }
      this.workersDefend(wv, all);
      if (mode === 'home') return;
    }
    if (this.fled && W.t > this.fled.t) {
      if (this.fled.tree) this.cmd(this.fled.ids, { t: 'gather', id: this.fled.tree });
      this.fled = null;
    }
    const pow = this.power(us),
      sup = us.reduce((q, u) => q + u.def.sup, 0),
      r = this.rallyPoint();
    const idle = (mode === 'home' ? us : rest).filter(
      (u) => u.order.t === 'idle' && hyp(u.x - r.x, u.z - r.z) > 9 && u.def.speed
    );
    if (idle.length && W.tick % 40 < 10)
      this.cmd(
        idle.map((u) => u.id),
        { t: 'amove', x: r.x, z: r.z }
      );
    if (mode === 'home') {
      const need = Math.min(D.wave + this.waveN * (D.id ? 7 : 3), p.cap * 0.55),
        full = p.supUsed > p.cap * 0.93;
      // bez dělníků už nic nepřibude a oslabeného soupeře je škoda nechat dýchat
      const last = W.t > 150 && !this.ws.length && !this.bs.some((b) => b.def.hq && b.queue.length),
        easy = pow > 250 && W.players.some((o) => o.alive && o.shown && !W.ally(o.id, p.id));
      const ready =
        ((last || easy) && us.length > 0) ||
        ((sup >= need || full) &&
          (W.t > D.first * (this.style === 'spech' ? 0.7 : this.style === 'hospodar' ? 1.3 : 1) || full) &&
          (full || W.t > (this.atkAt ?? -1e9) + (D.gap || 0)));
      if (ready) {
        const t = this.target();
        if (!t) return;
        if (D.id > 0 && !full && !last && !easy) {
          // načasování podle světla
          const eta = hyp(t.x - cx, t.z - cz) / 2.6,
            L = W.light.at(t.x, t.z, W.t + eta),
            k = like(p.faction) - (D.id > 1 && t.owner !== undefined ? like(W.players[t.owner].faction) : 0),
            good = !k || (k > 0 ? L > 0.6 : L < 0.4);
          if (D.id > 1 && this.seen > pow * 0.92) {
            this.waitArmy = (this.waitArmy || 0) + 0.5;
            if (this.waitArmy < 60) return;
          }
          this.waitArmy = 0;
          if (!good) {
            this.waitLight += 0.5;
            if (this.waitLight < (D.id > 1 ? 70 : 35)) return;
          }
        }
        this.waitLight = 0;
        this.state = 'attack';
        this.stateT = W.t;
        this.waveN++;
        this.tgt = t;
        this.atkAt = W.t;
        let sq = us;
        // Učeň posílá malé vlny a zbytek nechá doma, aby se hráč stihl učit
        if (D.gap && !full && !last && !easy) {
          let q = 0;
          sq = [...us]
            .sort((a, b) => hyp(a.x - r.x, a.z - r.z) - hyp(b.x - r.x, b.z - r.z))
            .filter((u) => (q += u.def.sup) <= need + 1);
          if (!sq.length) sq = us;
        }
        this.startPow = this.power(sq);
        this.squad = new Set(sq.map((u) => u.id));
        this.regT = W.t + 12;
        this.ordT = 0;
      }
      if (D.micro > 1 && W.t > 240 && W.tick % 100 < 10) this.raid(us);
    } else if (mode === 'attack') {
      if (!us.length || pow < this.startPow * 0.2) {
        this.squad.clear();
        this.state = 'home';
        return;
      }
      const e = this.enemiesNear(cx, cz, 13),
        ev =
          this.power(e.filter((q) => q.kind === 'u' && !q.def.worker)) +
          e.filter((q) => q.kind === 'b' && q.def.tower && q.ready).length * 140;
      const near = this.power(us.filter((u) => hyp(u.x - cx, u.z - cz) < 14));
      this.startPow = Math.max(this.startPow, pow);
      if (D.id > 0 && this.ws.length && ev > near * (D.id > 1 ? 1.6 : 2.2) && W.t - this.stateT > 6) {
        this.retreat(us);
        return;
      }
      const t = this.target();
      if (!t) {
        this.state = 'home';
        this.squad.clear();
        return;
      }
      this.tgt = t;
      const far = us.filter((u) => hyp(u.x - cx, u.z - cz) > 11),
        d = hyp(t.x - cx, t.z - cz);
      if (W.t > (this.ordT || 0)) {
        this.ordT = W.t + 2.5;
        const free = us.filter((u) => !(u.tgt && W.get(u.tgt)) && u.order.t !== 'cast' && u.order.t !== 'move');
        if (D.id > 0 && far.length > us.length * 0.3 && d > 18 && !e.length && W.t > this.regT) {
          this.regT = W.t + 16;
          this.ordT = W.t + 5;
          this.cmd(
            us.map((u) => u.id),
            { t: 'amove', x: cx, z: cz }
          );
        } else if (free.length)
          this.cmd(
            free.map((u) => u.id),
            { t: 'amove', x: t.x, z: t.z }
          );
      }
      // posily chodí po skupinách
      const rs = rest.reduce((q, u) => q + u.def.sup, 0);
      if (!D.gap && rs >= Math.max(10, D.wave * 0.7) && W.t - (this.defT || -99) > 8) {
        for (const u of rest) this.squad.add(u.id);
        this.cmd(
          rest.map((u) => u.id),
          { t: 'amove', x: cx, z: cz }
        );
      }
    } else if (mode === 'retreat') {
      if (hyp(cx - r.x, cz - r.z) < 12 || W.t - this.stateT > 25 || !us.length) {
        this.state = 'home';
        this.squad.clear();
      }
    }
    for (const id of this.harass) {
      const u = W.get(id);
      if (!u) {
        this.harass.delete(id);
        continue;
      }
      if (u.hp + u.lesk < (u.hpMax + u.leskMax) * 0.42 && u.order.t !== 'move') {
        this.cmd([id], { t: 'move', x: this.home.x, z: this.home.z });
        this.harass.delete(id);
      } else if (u.order.t === 'idle') {
        if (hyp(u.x - this.home.x, u.z - this.home.z) < 20) this.harass.delete(id);
        else {
          const w = this.enemiesNear(u.x, u.z, 14).filter((q) => q.def.worker)[0];
          if (w) this.cmd([id], { t: 'amove', x: w.x, z: w.z });
          else this.cmd([id], { t: 'move', x: this.home.x, z: this.home.z });
        }
      }
    }
  }
  retreat(us) {
    const r = this.rallyPoint();
    this.state = 'retreat';
    this.stateT = this.W.t;
    this.cmd(
      us.map((u) => u.id),
      { t: 'move', x: r.x, z: r.z }
    );
  }
  /** Malý přepad na dělníky. */
  raid(us) {
    if (this.harass.size) return;
    const fast = us
      .filter((u) => ['manta', 'flazolet', 'fuga', 'hejno', 'vzducholod'].includes(u.type) && u.hp > u.hpMax * 0.8)
      .slice(0, 4);
    if (fast.length < 3 || us.length < 10) return;
    const hq = [...this.known.values()].filter((k) => k.hq);
    if (!hq.length) return;
    const h = this.R.pick(hq),
      t = this.W.treesNear(h.x, h.z, 10)[3];
    if (!t) return;
    for (const u of fast) this.harass.add(u.id);
    this.cmd(
      fast.map((u) => u.id),
      { t: 'move', x: t.x, z: t.z }
    );
  }
  workersDefend(v, us) {
    const { W, D } = this;
    if (D.id === 0 || !this.ws.length || W.t < (this.wdT || 0)) return;
    this.wdT = W.t + 1;
    const a = this.defAt,
      near = this.ws.filter((u) => hyp(u.x - a.x, u.z - a.z) < 7);
    if (!near.length) return;
    const my = this.power(us.filter((u) => hyp(u.x - a.x, u.z - a.z) < 14)),
      e = this.enemiesNear(a.x, a.z, 8).filter((q) => q.kind === 'u');
    if (
      my < v * 0.4 &&
      e.length <= 3 &&
      e.every((q) => !q.def.air && (!q.def.w || q.def.w.kind !== 'cone')) &&
      near.length >= e.length * 3
    ) {
      this.cmd(
        near.slice(0, e.length * 4).map((u) => u.id),
        { t: 'attack', id: e[0].id }
      );
      this.fled = {
        t: W.t + 5,
        ids: near.map((u) => u.id),
        tree: (W.treesNear(this.home.x, this.home.z, 11)[0] || {}).id,
      };
      return;
    }
    if (my < v * 0.7) {
      const oth = this.hqs().filter((h) => h.ready && hyp(h.x - a.x, h.z - a.z) > 20)[0],
        t = oth && W.treesNear(oth.x, oth.z, 10)[0];
      if (t)
        this.cmd(
          near.map((u) => u.id),
          { t: 'gather', id: t.id }
        );
    }
  }
  onHurt(t, src) {
    if (!src || src.owner === this.p.id) return;
    this.hurtT = this.W.t;
    if (t.def.worker) {
      if (this.W.t - (this.raidT || -99) > 20) {
        this.raids = (this.raids || 0) + 1;
        this.raidT = this.W.t;
        this.raidAt = { x: t.x, z: t.z };
      }
    }
  }
  micro() {
    const { W, p, D } = this;
    if (!this.us) return;
    for (const u of this.us) {
      if (u.dead || u.stun > 0 || u.charm) continue;
      if (u.def.abil && u.order.t !== 'cast' && !u.casting) this.useAbility(u);
      if (D.micro < 2 || !u.def.w || (u.def.air && !u.def.strafe)) continue;
      const w = u.def.w,
        hurt = W.t - u.hurtT < 1;
      if (
        hurt &&
        u.hp + u.lesk < (u.hpMax + u.leskMax) * 0.28 &&
        u.def.cost[0] >= 75 &&
        w.range > 2 &&
        u.order.t !== 'move' &&
        W.t > (u.backT || 0)
      ) {
        const h = W.get(u.hitBy);
        if (h) {
          const l = hyp(u.x - h.x, u.z - h.z) || 1;
          u.backT = W.t + 4;
          this.cmd([u.id], {
            t: 'move',
            x: clamp(u.x + ((u.x - h.x) / l) * 6, 2, W.map.w - 2),
            z: clamp(u.z + ((u.z - h.z) / l) * 6, 2, W.map.h - 2),
          });
          this.cmd([u.id], { t: 'amove', x: u.x, z: u.z, queue: true });
        }
      } else if (
        (u.type === 'sopran' || u.type === 'jezovka' || u.type === 'nytar') &&
        u.cd > 0.35 &&
        u.order.t === 'amove' &&
        W.t > (u.kiteT || 0)
      ) {
        let m = null;
        W.near(u.x, u.z, 2.4, (e) => {
          if (
            !m &&
            e.kind === 'u' &&
            e.owner >= 0 &&
            !W.ally(e.owner, p.id) &&
            e.def.w &&
            e.def.w.range < 2.5 &&
            e.def.speed < speedGuess(u) * 1.25 &&
            edgeDist(u, e) < 1.8
          )
            m = e;
        });
        if (m) {
          u.kiteT = W.t + 0.9;
          const l = hyp(u.x - m.x, u.z - m.z) || 1,
            o = u.order,
            X = clamp(u.x + ((u.x - m.x) / l) * 2.2, 2, W.map.w - 2),
            Z = clamp(u.z + ((u.z - m.z) / l) * 2.2, 2, W.map.h - 2);
          this.cmd([u.id], { t: 'move', x: X, z: Z });
          this.cmd([u.id], { t: 'amove', x: o.x, z: o.z, queue: true });
        }
      }
    }
  }
  useAbility(u) {
    const { W } = this;
    for (const a of u.def.abil) {
      if (!abilityReady(W, u, a)) continue;
      const A = ABILITIES[a],
        es = this.enemiesNear(u.x, u.z, (A.range || A.r) + 1.5).filter((e) => e.kind === 'u' && !e.def.worker);
      if (a === 'souzvuk') {
        const l = this.us.filter((q) => q.leskMax && hyp(q.x - u.x, q.z - u.z) < A.r);
        const gap = l.reduce((s, q) => s + Math.min(70, q.leskMax - q.lesk), 0);
        if (gap > 190 && es.length) {
          this.cmd([u.id], { t: 'cast', a, x: u.x, z: u.z });
          return;
        }
        continue;
      }
      if (es.length < 1) continue;
      if (a === 'pritahnout' || a === 'vabeni') {
        const t = es
          .filter((e) => !e.def.tags.includes('obr') && !e.charm && e.stun <= 0 && (a === 'vabeni' || !e.def.air))
          .sort((x, y) => val(y) - val(x))[0];
        if (t && val(t) >= 150) {
          this.cmd([u.id], { t: 'cast', a, id: t.id, x: t.x, z: t.z });
          return;
        }
      } else if (a === 'zpev') {
        if (es.filter((e) => hyp(e.x - u.x, e.z - u.z) < A.r).length >= 4) {
          this.cmd([u.id], { t: 'cast', a, x: u.x, z: u.z });
          return;
        }
      } else if (a === 'mlha') {
        const l = this.us.filter((q) => q !== u && hyp(q.x - u.x, q.z - u.z) < 7 && W.t - q.hurtT < 2);
        if (l.length >= 4) {
          const x = l.reduce((s, q) => s + q.x, 0) / l.length,
            z = l.reduce((s, q) => s + q.z, 0) / l.length;
          this.cmd([u.id], { t: 'cast', a, x, z });
          return;
        }
      } else {
        let b = null,
          bn = 0;
        const r = A.r || 2;
        for (const e of es) {
          if (hyp(e.x - u.x, e.z - u.z) > A.range + 1 || (a !== 'ticho' && e.def.air)) continue;
          let n = 0;
          for (const o of es) if (hyp(o.x - e.x, o.z - e.z) < r + 0.3) n += val(o) / 100;
          if (n > bn) {
            bn = n;
            b = e;
          }
        }
        if (b && bn >= (a === 'ticho' ? 4 : 3)) {
          this.cmd([u.id], { t: 'cast', a, x: b.x, z: b.z });
          return;
        }
      }
    }
  }
}
/** Kdo má rád světlo (+1) a kdo tmu (-1). */
const like = (f) => (f === 'chor' ? 1 : f === 'priliv' ? -1 : 0);
const median = (a) => {
  const s = a.sort((x, y) => x - y);
  return s[s.length >> 1];
};
const val = (u) => u.def.cost[0] + u.def.cost[1];
const speedGuess = (u) => u.def.speed;

// Soupeř. Hraje stejnými příkazy jako člověk a vidí jen to, co vidí jeho vojsko.
import { rng } from '../core/math.js';
import { command } from './commands.js';
import { DIFFS, plan } from './ai_plany.js';
import { AiVojsko } from './ai_vojsko.js';
import { AiObrana } from './ai_obrana.js';
import { AiPodpora } from './ai_podpora.js';
import { AiHospodarstvi } from './ai_hospodarstvi.js';
import { AiVyroba } from './ai_vyroba.js';
import { AiVysadek } from './ai_vysadek.js';
import { AiZver } from './ai_zver.js';

export { DIFFS } from './ai_plany.js';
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
    const st = W.opt.style, // měření zadává otevření všem, nebo každému zvlášť
      losem = diff === 0 ? 'vyrovnany' : this.R.pick(styles),
      // závod o rudu vyhrává hospodářství, v jatkách se s vojskem neotálí
      cil = diff ? { ruda: 'hospodar', jatka: losem === 'hospodar' ? 'vyrovnany' : losem }[W.opt.druh] : null;
    this.style = (Array.isArray(st) ? st[p.id] : st) || cil || losem;
    // chuť k útoku: jednou vyrazí dřív s menším vojskem, podruhé později s větším (Rekrut vždy stejně)
    this.chut = diff ? this.R.range(0.8, 1.25) : 1;
    // které ze svých osvědčených vojsk bude stavět, dokud neuvidí, co má nepřítel
    this.vkus = this.R.range(0, 1);
    this.plan = plan(p.F, this.style, this.D);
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
    if (k % 10 === 8) this.ukryj();
    if (this.D.micro && k % (this.D.micro > 1 ? 7 : 16) === 3) this.micro();
  }
  /** Zapamatuje si, co je právě vidět. */
  look() {
    const { W, p } = this;
    let val = 0;
    const comp = {};
    this.us = [];
    this.ws = [];
    this.bs = [];
    this.nosice = []; // transportéry se do síly vojska nepočítají a řídí je ai_vysadek.js
    for (const u of W.units) {
      if (u.dead || u.zv) continue;
      if (u.owner === p.id) {
        if (!u.script) (u.def.worker ? this.ws : u.def.naklad ? this.nosice : this.us).push(u);
      } else if (!W.ally(u.owner, p.id) && W.fog.sees(p.team, u)) {
        const v = u.def.cost[0] + u.def.cost[1];
        if (!u.def.worker) {
          val += v;
          comp[u.type] = (comp[u.type] || 0) + v;
        }
      }
    }
    {
      const dt = W.t - (this.seenT ?? W.t);
      this.seenT = W.t;
      this.seen = Math.max(val, (this.seen || 0) * Math.exp(-dt / 95));
    }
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
          tower: !!(b.def.tower || b.def.posadka),
          owner: b.owner,
          t: W.t,
        });
    }
    this.zverKolem();
    for (const [id, k] of this.known)
      if (!W.get(id) && W.fog.seesCell(p.team, k.x, k.z)) this.known.delete(id);
      else if (!W.get(id) && W.t - k.t > 60) this.known.delete(id);
  }
  hqs() {
    return this.bs.filter((b) => b.def.hq);
  }
}
Object.assign(AI.prototype, AiVojsko, AiObrana, AiPodpora, AiHospodarstvi, AiVyroba, AiVysadek, AiZver);

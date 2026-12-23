// Soupeř: vojsko. Kam táhnout, kdy ustoupit, nájezdy, obrana dělníků, ovládání jednotek v boji, schopnosti.
import { ABILITIES } from '../data/units.js';
import { hyp, clamp } from '../core/math.js';
import { edgeDist } from './combat.js';
import { abilityReady } from './schopnosti.js';
import { like, median, val, speedGuess } from './ai_odhad.js';
import { poradi } from './druhy.js';
import { volno } from './posadka.js';

/** Metody třídy AI (this = soupeř). */
export const AiVojsko = {
  power(us) {
    let v = 0;
    for (const u of us)
      v += (u.def.cost[0] + u.def.cost[1] * 1.1) * (0.35 + (0.65 * (u.hp + u.lesk)) / (u.hpMax + u.leskMax));
    return v;
  },
  enemiesNear(x, z, r) {
    const { W, p } = this,
      o = [];
    W.near(x, z, r, (e) => {
      if (e.owner >= 0 && !W.ally(e.owner, p.id) && hyp(e.x - x, e.z - z) < r + e.r && W.fog.sees(p.team, e)) o.push(e);
    });
    return o;
  },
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
  },
  target() {
    const { W, p } = this,
      c = this.center || this.home;
    let best = null,
      bs = 1e9;
    for (const k of this.known.values()) {
      const s =
        hyp(k.x - c.x, k.z - c.z) +
        (k.hq ? (W.opt.druh === 'srdce' ? -60 : -14) : 0) +
        (k.tower ? 6 : 0) +
        (this.known.size > 6 && !k.hq ? 8 : 0);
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
  },
  /** Hra na skóre: +1 jeho tým jasně vede, −1 jasně prohrává. Skóre vidí na panelu úkolu i člověk. */
  naskok() {
    const l = this.D.id ? poradi(this.W) : [];
    if (l.length < 2) return 0;
    const my = l.find((q) => q.team === this.p.team).skore,
      jini = l.find((q) => q.team !== this.p.team).skore;
    return my > jini * 1.2 + 300 ? 1 : jini > my * 1.2 + 300 ? -1 : 0;
  },
  /** V cizí základně bez obránců jdou první na řadu dělníci: bez nich soupeř další vojsko nepostaví. */
  lovTezare(us, cx, cz) {
    const { W, p } = this,
      kde = [],
      // kdo střílí na jednotku nebo věž, toho nechá být; stavby počkají
      volni = us.filter((u) => {
        const t = u.tgt && W.get(u.tgt);
        return (
          u.def.w && u.order.t !== 'cast' && hyp(u.x - cx, u.z - cz) < 14 && !(t && (t.kind === 'u' || t.def.tower))
        );
      });
    if (!volni.length) return false;
    W.near(cx, cz, 19, (e) => {
      if (e.kind === 'u' && e.def.worker && !e.dead && !W.ally(e.owner, p.id) && W.fog.sees(p.team, e)) kde.push(e);
    });
    if (kde.length < 2) {
      // nikoho nevidí: k ložiskům u nejbližší známé základny
      let h = null,
        hd = 32;
      for (const k of this.known.values()) {
        const d = hyp(k.x - cx, k.z - cz);
        if (k.hq && d < hd) {
          hd = d;
          h = k;
        }
      }
      const l = h ? W.treesNear(h.x, h.z, 10) : [];
      if (!l.length) return false;
      const x = l.reduce((q, t) => q + t.x, 0) / l.length,
        z = l.reduce((q, t) => q + t.z, 0) / l.length;
      if (hyp(x - cx, z - cz) < 6) return false;
      this.cmd(
        volni.map((u) => u.id),
        { t: 'move', x, z }
      );
      return true;
    }
    const komu = new Map();
    for (const u of volni) {
      let b = null,
        bd = 1e9;
      for (const e of kde) {
        const d = hyp(e.x - u.x, e.z - u.z) + (komu.get(e)?.length || 0) * 1.5;
        if (d < bd) {
          bd = d;
          b = e;
        }
      }
      komu.set(b, [...(komu.get(b) || []), u.id]);
    }
    for (const [e, ids] of komu) this.cmd(ids, { t: 'attack', id: e.id });
    return true;
  },
  /** Malá skupina prohlédne nejbližší zahalené místo. Co je uvnitř, soupeř neví. */
  pruzkum(us) {
    const { W, p } = this,
      v = this.vyp;
    if (v) {
      const ids = v.ids.filter((id) => W.get(id));
      if (v.m.open && !v.konec) {
        v.konec = W.t + (v.m.k === 'hnizdo' ? 25 : 7);
        const h = this.home,
          d = hyp(h.x - v.m.x, h.z - v.m.z) || 1;
        if (v.m.k === 'past')
          this.cmd(ids, { t: 'move', x: v.m.x + ((h.x - v.m.x) / d) * 11, z: v.m.z + ((h.z - v.m.z) / d) * 11 });
      }
      if (!ids.length || (v.konec && W.t > v.konec) || W.t - v.t > 80) {
        for (const id of v.ids) this.harass.delete(id);
        this.vyp = null;
        this.vypT = W.t + 45;
      }
      return;
    }
    if (W.t < (this.vypT ?? 130) || W.tick % 40 >= 10) return;
    const bojove = us.filter((u) => u.def.w && !u.def.tags.includes('obr') && u.order.t === 'idle'),
      sup = bojove.reduce((q, u) => q + u.def.sup, 0),
      chci = 7 + Math.min(9, W.t / 70);
    if (sup < chci * 1.4) return;
    let m = null,
      bd = 70;
    for (const q of W.mista) {
      if (q.open) continue;
      const d = hyp(q.x - this.home.x, q.z - this.home.z);
      let e = 1e9;
      for (const o of W.players)
        if (o.alive && !W.ally(o.id, p.id)) {
          const s = W.map.starts[o.start];
          e = Math.min(e, hyp(q.x - s.x, q.z - s.z));
        }
      if (d < e + 4 && d < bd) {
        bd = d;
        m = q;
      }
    }
    if (!m) return;
    let n = 0;
    const l = bojove
      .sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z))
      .filter((u) => (n += u.def.sup) <= chci + 1);
    this.vyp = { ids: l.map((u) => u.id), m, t: W.t, konec: 0 };
    for (const u of l) this.harass.add(u.id);
    this.cmd(this.vyp.ids, { t: 'amove', x: m.x, z: m.z });
  },
  /** Bunkry se obsadí pěšími, kteří zrovna stojí doma; dokud je vojska málo, nikdo se do nich nezavírá. */
  posadky(doma, n) {
    if (n < 9) return;
    for (const b of this.bs) {
      const m = volno(b) - doma.filter((u) => u.order.t === 'nastup' && u.order.id === b.id).length;
      if (!(m > 0)) continue;
      const l = doma
        .filter((u) => u.def.pesi && u.order.t === 'idle' && hyp(u.x - b.x, u.z - b.z) < 26)
        .sort((x, y) => hyp(x.x - b.x, x.z - b.z) - hyp(y.x - b.x, y.z - b.z))
        .slice(0, m);
      if (l.length)
        this.cmd(
          l.map((u) => u.id),
          { t: 'nastup', id: b.id }
        );
    }
  },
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
    if (W.tick % 40 < 10) this.posadky(mode === 'home' ? us : rest, us.length);
    if (mode === 'home') {
      const rush = this.style === 'spech' && this.waveN < 2 ? 0.58 : 1, // spěch nečeká na plné vojsko
        naskok = this.naskok(), // kdo na skóre prohrává, vyrazí dřív a na světlo nečeká; kdo vede, šetří vojsko
        need = Math.min((D.wave + this.waveN * (D.id ? 7 : 3)) * this.chut * rush * (1 + naskok * 0.3), p.cap * 0.55),
        full = p.supUsed > p.cap * 0.93;
      // bez dělníků už nic nepřibude a oslabeného soupeře je škoda nechat dýchat
      const last = W.t > 150 && !this.ws.length && !this.bs.some((b) => b.def.hq && b.queue.length),
        easy = pow > 250 && W.players.some((o) => o.alive && o.shown && !W.ally(o.id, p.id));
      const ready =
        ((last || easy) && us.length > 0) ||
        ((sup >= need || full) &&
          (W.t > D.first * this.chut * (this.style === 'spech' ? 0.7 : this.style === 'hospodar' ? 1.3 : 1) || full) &&
          (full || W.t > (this.atkAt ?? -1e9) + (D.gap || 0)));
      if (ready) {
        const t = this.target();
        if (!t) return;
        if (D.id > 0 && !full && !last && !easy && naskok >= 0) {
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
        // Rekrut posílá malé vlny a zbytek nechá doma, aby se hráč stihl učit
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
      if (D.id > 0 && W.mista.length) this.pruzkum(us);
    } else if (mode === 'attack') {
      if (!us.length || pow < this.startPow * 0.2) {
        this.squad.clear();
        this.state = 'home';
        return;
      }
      const e = this.enemiesNear(cx, cz, 13),
        ev =
          this.power(e.filter((q) => q.kind === 'u' && !q.def.worker)) +
          e.filter((q) => q.kind === 'b' && q.def.tower && q.ready).length * 140 +
          e.filter((q) => q.def.posadka && q.ready).length * 230; // kolik jich je uvnitř, soupeř neví, počítá se skoro plným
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
        if (D.id > 1 && ev < near * 0.55 && this.lovTezare(us, cx, cz)) return;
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
  },
  retreat(us) {
    const r = this.rallyPoint();
    this.state = 'retreat';
    this.stateT = this.W.t;
    this.cmd(
      us.map((u) => u.id),
      { t: 'move', x: r.x, z: r.z }
    );
  },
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
  },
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
  },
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
  },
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
  },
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
  },
};

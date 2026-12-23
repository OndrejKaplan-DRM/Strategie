// Soupeř: ovládání jednotek v boji, schopnosti, posádky bunkrů a radar.
import { ABILITIES } from '../data/schopnosti.js';
import { hyp, clamp } from '../core/math.js';
import { edgeDist } from './cile.js';
import { abilityReady } from './schopnosti.js';
import { val, speedGuess } from './ai_odhad.js';
import { volno } from './posadka.js';

/** Metody třídy AI (this = soupeř). */
export const AiPodpora = {
  /** Radar: před útokem prohlédne cíl, v boji najde toho, kdo střílí z úkrytu. */
  radar(t) {
    const { W, p } = this,
      b = this.D.id > 0 && this.bs.find((q) => q.ready && q.def.sken && !(q.skenT > W.t));
    if (!b) return;
    if (!t)
      for (const id of this.squad) {
        const u = W.get(id),
          e = u && W.t - u.hurtT < 1 && W.get(u.hitBy);
        if (e && e.hidden && !W.fog.sees(p.team, e)) {
          t = e;
          break;
        }
      }
    if (t) this.cmd([b.id], { t: 'sken', x: t.x, z: t.z });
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

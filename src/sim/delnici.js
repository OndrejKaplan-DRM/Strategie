// Dělníci: těžba, zakládání a stavění, opravy a návrat k práci.
import { BUILDINGS } from '../data/buildings.js';
import { clamp, hyp, turn } from '../core/math.js';
import { edgeDist } from './cile.js';
import { moveTo } from './pohyb.js';
import { canPlace } from './place.js';
import { next, setIdle, stuck } from './rozkazy.js';

const CARRY = 5,
  MINE_T = 2.3,
  REPAIR = { b: 9, u: 6 };

/** Volný stroj Molotu si sám najde v okolí něco k opravě. */
export function autoRepair(W, u) {
  if (u.def.f !== 'hut' || W.t < u.acqT) return;
  u.acqT = W.t + 0.8;
  let best = null,
    bd = 7;
  W.near(u.x, u.z, 7, (e) => {
    if (e.owner !== u.owner || e === u || e.hp >= e.hpMax - 1) return;
    if (e.kind === 'b' ? !e.ready && e.builders > 3 : !e.def.tags.includes('stroj')) return;
    const d = edgeDist(u, e);
    if (d < bd) {
      bd = d;
      best = e;
    }
  });
  if (best) {
    u.order = { t: best.kind === 'b' && !best.ready ? 'construct' : 'repair', id: best.id, auto: true };
    u.navT = 0;
  }
}

/** Nejbližší hotová hlavní stavba hráče (bez udání ten, komu jednotka patří). */
export function nearestDrop(W, u, owner = u.owner) {
  let best = null,
    bd = 1e9;
  for (const b of W.builds)
    if (!b.dead && b.ready && b.owner === owner && b.def.hq) {
      const d = hyp(b.x - u.x, b.z - u.z);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
  return best;
}
/** Dojde až ke stavbě nebo ložisku; true, když už stojí vedle. */
export function goAdj(W, u, e, gap) {
  if (edgeDist(u, e) <= gap) {
    u.dvx = u.dvz = 0;
    return true;
  }
  const cx = clamp(u.x, e.x - e.size / 2, e.x + e.size / 2),
    cz = clamp(u.z, e.z - e.size / 2, e.z + e.size / 2);
  moveTo(W, u, cx, cz, 0.05, 'e' + e.id, () => W.nav.ringCells(e.cx, e.cz, e.size, e.size));
  return false;
}
export function doGather(W, u, o) {
  let tr = W.get(o.res);
  if (u.gs === 2) {
    // cesta domů
    const h = nearestDrop(W, u);
    if (!h) {
      u.dvx = u.dvz = 0;
      return;
    }
    if (goAdj(W, u, h, 0.45)) {
      const p = W.players[u.owner],
        g = u.carry * p.bonus * (p.F.vytez || 1);
      p.J += g;
      p.stat.J += g;
      u.carry = 0;
      u.gs = 0;
      u.navT = 0;
      W.emit({ e: 'drop', id: u.id, owner: u.owner, x: h.x, z: h.z });
      if (u.queue.length) {
        next(W, u);
        return;
      }
    }
    return;
  }
  if (!tr || tr.kind !== 't' || tr.amt < 1) {
    const l = W.treesNear(tr ? tr.x : u.x, tr ? tr.z : u.z, 12)
      .filter((t) => t.amt >= CARRY)
      .sort((a, b) => a.mine - b.mine)[0];
    if (!l) {
      if (u.carry) u.gs = 2;
      else next(W, u);
      return;
    }
    o.res = l.id;
    tr = l;
    u.navT = 0;
    u.gs = 0;
  }
  tr.mine++;
  if (u.gs === 0) {
    if (goAdj(W, u, tr, 0.5)) {
      if (u.carry >= CARRY) {
        u.gs = 2;
        u.navT = 0;
        return;
      }
      // u ložiska těží jeden, ostatní čekají v pořadí, jak přišli
      const wa = u.waitA || 0,
        first = !(tr.wqT > W.t - 0.15) || tr.wq === u.id || wa > tr.wqA;
      if ((tr.busyT > W.t && tr.busy !== u.id) || !first) {
        u.waitT = (u.waitT || 0) + 0.05;
        u.waitA = wa + 0.05;
        if (first) {
          tr.wq = u.id;
          tr.wqA = u.waitA;
          tr.wqT = W.t;
        }
        if (u.waitA > 2.6) {
          const alt = W.treesNear(u.x, u.z, 9)
            .filter((t) => t !== tr && t.amt >= CARRY && (t.mine0 || 0) < (tr.mine0 || 0) - 1)
            .sort((a, b) => (a.mine0 || 0) - (b.mine0 || 0))[0];
          if (alt) {
            u.waitA = u.waitT = 0;
            o.res = alt.id;
            u.navT = 0;
            return;
          }
        }
        if (u.waitT > 0.35) {
          u.waitT = 0;
          const alt = W.treesNear(tr.x, tr.z, 8).filter((t) => t !== tr && !(t.busyT > W.t) && t.amt >= CARRY)[0];
          if (alt && (alt.mine0 || 0) <= (tr.mine0 || 0)) {
            o.res = alt.id;
            u.navT = 0;
          }
        }
        return;
      }
      u.gs = 1;
      u.mineT = MINE_T;
      u.waitT = u.waitA = 0;
    }
  }
  if (u.gs === 1) {
    u.dvx = u.dvz = 0;
    tr.busy = u.id;
    tr.busyT = W.t + 0.12;
    u.mineT -= 0.05;
    u.face = turn(u.face, Math.atan2(tr.x - u.x, tr.z - u.z), 0.5);
    if (u.mineT <= 0) {
      const g = Math.min(CARRY, tr.amt);
      tr.amt -= g;
      u.carry = g;
      u.gs = 2;
      u.navT = 0;
      W.emit({ e: 'chip', x: tr.x, z: tr.z, id: tr.id });
    }
  }
}
export function doBuild(W, u, o) {
  const d = BUILDINGS[o.type],
    p = W.players[u.owner];
  const spot = {
    x: o.cx + d.size / 2,
    z: o.cz + d.size / 2,
    r: d.size / 2,
    size: d.size,
    cx: o.cx,
    cz: o.cz,
    kind: 'b',
  };
  if (edgeDist(u, spot) > 0.7) {
    const cx = clamp(u.x, o.cx, o.cx + d.size),
      cz = clamp(u.z, o.cz, o.cz + d.size);
    moveTo(W, u, cx, cz, 0.05, 'c' + o.cx + '_' + o.cz + '_' + d.size, () =>
      W.nav.ringCells(o.cx, o.cz, d.size, d.size)
    );
    if (stuck(W, u, edgeDist(u, spot)) > 6) next(W, u);
    return;
  }
  const why = canPlace(W, p, o.type, o.cx, o.cz, u.id);
  if (why) {
    if (p.human) W.emit({ e: 'msg', owner: p.id, text: why });
    next(W, u);
    return;
  }
  if (!o.paid) {
    if (!W.pay(p, d.cost)) {
      W.emit({ e: 'poor', owner: p.id });
      next(W, u);
      return;
    }
  }
  o.paid = null;
  const b = W.addBuilding(o.type, u.owner, o.cx, o.cz, 0.001);
  W.emit({ e: 'placed', id: b.id, owner: u.owner, x: b.x, z: b.z, type: o.type });
  if (d.f === 'hut') {
    u.order = { t: 'construct', id: b.id };
    u.navT = 0;
  } else {
    u.dvx = u.dvz = 0;
    if (u.queue.length) next(W, u);
    else backToWork(W, u);
  }
}
/** Po dokončení práce se dělník vrátí k rudě. */
export function backToWork(W, u) {
  if (u.queue.length) {
    next(W, u);
    return;
  }
  const h = nearestDrop(W, u);
  const t = W.treesNear(h ? h.x : u.x, h ? h.z : u.z, 13).sort((a, b) => a.mine - b.mine)[0];
  if (t && hyp(t.x - u.x, t.z - u.z) < 30) {
    u.order = { t: 'gather', res: t.id };
    u.gs = u.carry ? 2 : 0;
    u.navT = 0;
  } else setIdle(u);
}
export function doConstruct(W, u, o) {
  const b = W.get(o.id);
  if (!b || b.ready) {
    if (b && b.def.well === undefined && b.def.hq) {
      const t = W.treesNear(b.x, b.z, 11)[0];
      if (t && !u.queue.length) {
        u.order = { t: 'gather', res: t.id };
        u.gs = 0;
        return;
      }
    }
    backToWork(W, u);
    return;
  }
  if (goAdj(W, u, b, 0.55)) {
    b.builders++;
    u.face = turn(u.face, Math.atan2(b.x - u.x, b.z - u.z), 0.5);
    u.work = W.t;
  }
}
export function doRepair(W, u, o) {
  const b = W.get(o.id);
  if (!b || b.hp >= b.hpMax || b.owner !== u.owner) {
    if (o.auto) setIdle(u);
    else backToWork(W, u);
    return;
  }
  if (b.kind === 'b' && !b.ready) {
    u.order = { t: 'construct', id: b.id };
    return;
  }
  const ok =
    b.kind === 'b'
      ? goAdj(W, u, b, 0.55)
      : edgeDist(u, b) < 0.6
        ? ((u.dvx = u.dvz = 0), true)
        : (moveTo(W, u, b.x, b.z, b.r + u.r + 0.4), false);
  if (ok) {
    if (b.repT !== W.tick) {
      b.repT = W.tick;
      b.repN = 0;
    }
    if (b.repN++ < 4) b.hp = Math.min(b.hpMax, b.hp + REPAIR[b.kind] * 0.05);
    u.face = turn(u.face, Math.atan2(b.x - u.x, b.z - u.z), 0.5);
    u.work = W.t;
  }
}

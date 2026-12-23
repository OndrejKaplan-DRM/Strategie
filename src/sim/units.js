// Jednotky: jeden krok simulace. Každý rozkaz má v tabulce ROZKAZY svou funkci, pohyb těles řeší telesa.js.
import { hyp } from '../core/math.js';
import { engage } from './combat.js';
import { acquire, canHit, edgeDist, weaponRange } from './cile.js';
import { moveTo } from './pohyb.js';
import { castAbility } from './schopnosti.js';
import { autoRepair, doBuild, doConstruct, doGather, doRepair } from './delnici.js';
import { canFight, next, setIdle, stuck } from './rozkazy.js';
import { cekej, doNabirej, doNastup, doVyloz } from './preprava.js';
import { telesa } from './telesa.js';
import { doOchoc, doZver } from './zver.js';

function doIdle(W, u) {
  const d = u.def;
  if (u.zv) return doZver(W, u);
  if (d.worker) {
    autoRepair(W, u);
    return;
  }
  if (d.naklad) return cekej(W, u);
  if (!canFight(u)) return;
  let t = u.tgt && W.get(u.tgt);
  if (W.t >= u.acqT) {
    u.acqT = W.t + 0.3 + u.seed * 0.15;
    t = acquire(W, u, Math.max(weaponRange(W, u) + 2.2, 6.5));
    u.tgt = t ? t.id : 0;
    if (!t && W.t - u.hurtT < 1.5 && u.hitBy) {
      const h = W.get(u.hitBy);
      if (h && canHit(u, h) && W.fog.sees(W.players[u.owner].team, h)) {
        u.tgt = h.id;
        t = h;
      }
    }
  }
  if (t && hyp(t.x - u.gx, t.z - u.gz) < 13) engage(W, u, t);
  else {
    u.tgt = 0;
    if (hyp(u.x - u.gx, u.z - u.gz) > 1.6) moveTo(W, u, u.gx, u.gz, 0.7);
    else u.dvx = u.dvz = 0;
  }
}

function doMove(W, u, o, fight) {
  if (fight) {
    if (canFight(u)) {
      let t = u.tgt && W.get(u.tgt);
      if (t && (!W.fog.sees(W.players[u.owner].team, t) || edgeDist(u, t) > weaponRange(W, u) + 6)) t = null;
      if (W.t >= u.acqT) {
        u.acqT = W.t + 0.3 + u.seed * 0.15;
        const n = acquire(W, u, Math.max(weaponRange(W, u) + 1.5, 7), t);
        t = n;
      }
      u.tgt = t ? t.id : 0;
      if (t) {
        u.prog = 1e9;
        u.progT = W.t;
        engage(W, u, t);
        return;
      }
    } else if (!u.def.w && W.t >= u.acqT) {
      // podpora se drží za vojskem
      u.acqT = W.t + 0.4;
      u.halt = false;
      const team = W.players[u.owner].team;
      W.near(u.x, u.z, 7.5, (e) => {
        if (!u.halt && e.owner >= 0 && !W.ally(e.owner, u.owner) && W.fog.sees(team, e)) u.halt = true;
      });
    }
    if (!u.def.w && u.halt) {
      u.dvx = u.dvz = 0;
      return;
    }
  }
  const gx = o.sx ?? o.x,
    gz = o.sz ?? o.z;
  const d = hyp(o.x - u.x, o.z - u.z);
  const near = d < 7 || o.sx === undefined;
  const done = near ? moveTo(W, u, gx, gz, u.def.air ? 0.5 : 0.18 + u.r * 0.2) : moveTo(W, u, o.x, o.z, 0.5, o.key);
  if (done) {
    u.arrK = o.key;
    next(W, u);
    return;
  }
  const w = stuck(W, u, hyp(gx - u.x, gz - u.z));
  const crowd = (o.n || 1) > 1 ? 0.6 + Math.sqrt(o.n) * 0.55 : 0.9;
  if ((w > 0.7 && hyp(gx - u.x, gz - u.z) < crowd) || w > 9) {
    if (w <= 9) u.arrK = o.key;
    next(W, u);
    return;
  }
  // kdo se u cíle dotkne někoho, kdo už dorazil, je taky na místě a nekrouží kolem
  if (w > 0.6 && o.key && d < 3 + crowd * 2.2 && W.tick % 4 === (u.id & 3)) {
    let hit = false;
    W.near(u.x, u.z, u.r + 0.9, (e) => {
      if (
        !hit &&
        e !== u &&
        e.kind === 'u' &&
        e.owner === u.owner &&
        e.arrK === o.key &&
        e.order.t === 'idle' &&
        hyp(e.x - u.x, e.z - u.z) < u.r + e.r + 0.35
      )
        hit = true;
    });
    if (hit) {
      u.arrK = o.key;
      next(W, u);
    }
  }
}

/** Stojí na místě a střílí jen po tom, na co odtud dosáhne. */
function doHold(W, u) {
  u.dvx = u.dvz = 0;
  if (!canFight(u)) return;
  if (W.t >= u.acqT) {
    u.acqT = W.t + 0.25;
    const t = acquire(W, u, weaponRange(W, u));
    u.tgt = t ? t.id : 0;
  }
  const t = u.tgt && W.get(u.tgt);
  if (t && edgeDist(u, t) <= weaponRange(W, u) + 0.05) engage(W, u, t, true);
  else u.tgt = 0;
}
function doPatrol(W, u, o) {
  const g = o.back
    ? { x: o.x0, z: o.z0, key: 'p' + W.nav.idx(o.x0, o.z0) }
    : { x: o.x, z: o.z, key: 'p' + W.nav.idx(o.x, o.z) };
  const t0 =
    canFight(u) && W.t >= u.acqT
      ? ((u.acqT = W.t + 0.3), acquire(W, u, Math.max(weaponRange(W, u) + 1.5, 7)))
      : u.tgt && W.get(u.tgt);
  u.tgt = t0 ? t0.id : 0;
  if (t0 && canFight(u) && edgeDist(u, t0) < 12) engage(W, u, t0);
  else if (moveTo(W, u, g.x, g.z, 0.8, g.key)) {
    o.back = !o.back;
    u.navT = 0;
  }
}
/** Útok na vybraný cíl; když zmizí v mlze, dojde se podívat na místo, kde byl naposled vidět. */
function doAttack(W, u, o) {
  const t = W.get(o.id),
    team = W.players[u.owner].team;
  if (!t || !canHit(u, t) || (!W.fog.sees(team, t) && t.kind !== 'b')) {
    if (t && canHit(u, t) && o.lx !== undefined && !moveTo(W, u, o.lx, o.lz, 1)) return;
    if (u.queue.length) next(W, u);
    else setIdle(u);
    return;
  }
  o.lx = t.x;
  o.lz = t.z;
  if (canFight(u)) engage(W, u, t);
  else moveTo(W, u, t.x, t.z, t.r + u.r + 4);
}
function doFollow(W, u, o) {
  const t = W.get(o.id);
  if (t) moveTo(W, u, t.x, t.z, t.r + u.r + 1.6);
  else next(W, u);
}
const ROZKAZY = {
  idle: doIdle,
  hold: doHold,
  move: (W, u, o) => doMove(W, u, o, false),
  amove: (W, u, o) => doMove(W, u, o, true),
  patrol: doPatrol,
  attack: doAttack,
  follow: doFollow,
  gather: doGather,
  build: doBuild,
  construct: doConstruct,
  repair: doRepair,
  nastup: doNastup,
  nabirej: doNabirej,
  vyloz: doVyloz,
  ochoc: doOchoc,
  cast(W, u, o) {
    if (castAbility(W, u, o)) next(W, u);
  },
};

/** Omráčení, zpomalení, omámení a náprah. Vrací true, když jednotka v tomhle kroku o rozkazu nerozhoduje. */
function zaneprazdnena(W, u, dt) {
  if (u.stun > 0) {
    u.stun -= dt;
    u.dvx = u.dvz = 0;
    u.wind = 0;
    return true;
  }
  if (u.slow > 0) u.slow -= dt;
  if (u.mute > 0) u.mute -= dt;
  if (u.enMax && u.en < u.enMax) u.en = Math.min(u.enMax, u.en + dt * 0.85);
  if (u.charm) {
    u.charm.t -= dt;
    const s = W.get(u.charm.id);
    if (!s || u.charm.t <= 0) {
      u.charm = null;
      u.navT = 0;
    } else {
      u.wind = 0;
      moveTo(W, u, s.x, s.z, 1.3);
      u.dvx *= 0.8;
      u.dvz *= 0.8;
      return true;
    }
  }
  // náprah a salvu dořeší combat.js
  if (u.wind > 0 || u.volley) {
    u.dvx = u.dvz = 0;
    return true;
  }
  return false;
}
export function stepUnits(W, dt) {
  for (const t of W.trees) {
    t.mine0 = t.mine;
    t.mine = 0;
  }
  for (const u of W.units) {
    if (u.dead) continue;
    u.px = u.x;
    u.pz = u.z;
    u.pface = u.face;
    if (zaneprazdnena(W, u, dt)) continue;
    const rozkaz = ROZKAZY[u.order.t];
    if (rozkaz) rozkaz(W, u, u.order);
    else setIdle(u);
  }
  telesa(W, dt);
}

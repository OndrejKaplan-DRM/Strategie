// Chování jednotek: rozkazy, pohyb, těžba, stavění, opravy, kolize.
import { BUILDINGS } from '../data/buildings.js';
import { clamp, hyp, turn, wrapA } from '../core/math.js';
import { engage, acquire, weaponRange, edgeDist, canHit, castAbility } from './combat.js';
import { canPlace } from './place.js';

const CARRY = 5,
  MINE_T = 2.3;
const REPAIR = { b: 9, u: 6 };

export function setIdle(u) {
  u.order = { t: 'idle' };
  u.gx = u.x;
  u.gz = u.z;
  u.dvx = u.dvz = 0;
  u.tgt = 0;
  u.wind = 0;
}
/** Zahodí rozkazy a vrátí zaplacené, ale nezaložené stavby. */
export function dropOrders(W, u) {
  for (const o of [u.order, ...u.queue])
    if (o && o.paid) {
      W.refund(W.players[u.owner], o.paid);
      o.paid = null;
    }
  u.queue.length = 0;
}
function next(W, u) {
  const o = u.order;
  if (o.paid) {
    W.refund(W.players[u.owner], o.paid);
    o.paid = null;
  }
  if (u.queue.length) {
    u.order = u.queue.shift();
    u.navT = 0;
    u.prog = 1e9;
    u.progT = W.t;
    u.tgt = 0;
    u.gs = 0;
  } else setIdle(u);
}
export function speedOf(W, u) {
  const p = W.players[u.owner],
    d = u.def;
  let s = d.speed;
  if (d.f === 'priliv') {
    s *= 1 + 0.14 * (u.lit ? 0 : 1 - W.light.at(u.x, u.z));
    if (!d.air && p.tech.has('proud')) s *= 1.15;
  }
  if (u.type === 'beran' && p.tech.has('pist')) s *= 1.15;
  if ((u.type === 'tenor' || u.type === 'fuga') && p.tech.has('kvinta')) s *= 1.15;
  if (u.slow > 0) s *= 0.55;
  else if (u.jed > 0) s *= 0.72;
  return s;
}
const rad = (u) => Math.min(u.r, 0.49);
const need = (u) => (u.r > 0.6 ? 2 : 1);

/** Pohyb k bodu. Vrací true, když je jednotka do vzdálenosti stop. */
export function moveTo(W, u, x, z, stop, key, goals) {
  const dx = x - u.x,
    dz = z - u.z,
    d = Math.sqrt(dx * dx + dz * dz);
  if (d <= stop) {
    u.dvx = u.dvz = 0;
    return true;
  }
  if (u.setup > 0) {
    u.setup -= 0.05 / 0.45;
    u.dvx = u.dvz = 0;
    if (u.setup > 0) return false;
    u.setup = 0;
  }
  let tx = x,
    tz = z;
  if (!u.def.air) {
    if (W.t >= u.navT) {
      u.navT = W.t + 0.22 + u.seed * 0.1;
      if (d < 18 && W.nav.los(u.x, u.z, x, z, rad(u))) {
        u.wx = x;
        u.wz = z;
      } else {
        const f = W.nav.field(key || 'p' + W.nav.idx(x, z), goals || (() => [safeGoal(W, u, x, z)]), need(u));
        const o = { x, z };
        if (W.nav.waypoint(u.x, u.z, rad(u), f, o)) {
          u.wx = o.x;
          u.wz = o.z;
        } else {
          u.wx = x;
          u.wz = z;
        }
      }
    }
    tx = u.wx;
    tz = u.wz;
    if (hyp(tx - u.x, tz - u.z) < 0.4) u.navT = 0;
  }
  const ex = tx - u.x,
    ez = tz - u.z,
    l = Math.sqrt(ex * ex + ez * ez) || 1,
    s = speedOf(W, u) * (u.def.air || d > 1.2 ? 1 : 0.75);
  u.dvx = (ex / l) * s;
  u.dvz = (ez / l) * s;
  return false;
}
function safeGoal(W, u, x, z) {
  const nav = W.nav,
    c = nav.comp[nav.idx(u.x, u.z)],
    i = nav.idx(x, z);
  if (nav.clear[i] && (c < 0 || nav.comp[i] === c)) return i;
  const f = nav.nearestFree(x, z, c);
  return f >= 0 ? f : i;
}
/** Hlídá, jestli se jednotka k cíli blíží. Vrací dobu bez pokroku v s. */
function stuck(W, u, d) {
  if (d < u.prog - 0.12) {
    u.prog = d;
    u.progT = W.t;
  }
  return W.t - u.progT;
}
export const canFight = (u) => !!u.def.w && !u.charm && u.mute <= 0;

function doIdle(W, u) {
  const d = u.def;
  if (d.worker) {
    autoRepair(W, u);
    return;
  }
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
function autoRepair(W, u) {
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

function nearestDrop(W, u) {
  let best = null,
    bd = 1e9;
  for (const b of W.builds)
    if (!b.dead && b.ready && b.owner === u.owner && b.def.hq) {
      const d = hyp(b.x - u.x, b.z - u.z);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
  return best;
}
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
function doGather(W, u, o) {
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
        g = u.carry * p.bonus;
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
function doBuild(W, u, o) {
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
function doConstruct(W, u, o) {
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
function doRepair(W, u, o) {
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
    if (u.stun > 0) {
      u.stun -= dt;
      u.dvx = u.dvz = 0;
      u.wind = 0;
      continue;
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
        continue;
      }
    }
    if (u.wind > 0) {
      u.dvx = u.dvz = 0;
      continue;
    } // náprah dořeší combat
    if (u.volley) {
      u.dvx = u.dvz = 0;
      continue;
    }
    const o = u.order;
    switch (o.t) {
      case 'idle':
        doIdle(W, u);
        break;
      case 'hold':
        u.dvx = u.dvz = 0;
        if (canFight(u)) {
          if (W.t >= u.acqT) {
            u.acqT = W.t + 0.25;
            const t = acquire(W, u, weaponRange(W, u));
            u.tgt = t ? t.id : 0;
          }
          const t = u.tgt && W.get(u.tgt);
          if (t && edgeDist(u, t) <= weaponRange(W, u) + 0.05) engage(W, u, t, true);
          else u.tgt = 0;
        }
        break;
      case 'move':
        doMove(W, u, o, false);
        break;
      case 'amove':
        doMove(W, u, o, true);
        break;
      case 'patrol': {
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
        break;
      }
      case 'attack': {
        const t = W.get(o.id),
          team = W.players[u.owner].team;
        if (!t || !canHit(u, t) || (!W.fog.sees(team, t) && t.kind !== 'b')) {
          if (t && canHit(u, t) && o.lx !== undefined && !moveTo(W, u, o.lx, o.lz, 1)) break;
          if (u.queue.length) next(W, u);
          else {
            setIdle(u);
          }
          break;
        }
        o.lx = t.x;
        o.lz = t.z;
        if (canFight(u)) engage(W, u, t);
        else moveTo(W, u, t.x, t.z, t.r + u.r + 4);
        break;
      }
      case 'follow': {
        const t = W.get(o.id);
        if (!t) {
          next(W, u);
          break;
        }
        moveTo(W, u, t.x, t.z, t.r + u.r + 1.6);
        break;
      }
      case 'gather':
        doGather(W, u, o);
        break;
      case 'build':
        doBuild(W, u, o);
        break;
      case 'construct':
        doConstruct(W, u, o);
        break;
      case 'repair':
        doRepair(W, u, o);
        break;
      case 'cast': {
        const r = castAbility(W, u, o);
        if (r) next(W, u);
        break;
      }
      default:
        setIdle(u);
    }
  }
  physics(W, dt);
}

function physics(W, dt) {
  const { nav, map } = W,
    mw = map.w,
    mh = map.h;
  for (const u of W.units) {
    if (u.dead) continue;
    const air = u.def.air,
      k = Math.min(1, (air ? 3.2 : u.r > 0.6 ? 5 : 11) * dt);
    if (u.push) {
      u.vx = u.push.x;
      u.vz = u.push.z;
      u.push.t -= dt;
      if (u.push.t <= 0) u.push = null;
    } else {
      u.vx += (u.dvx - u.vx) * k;
      u.vz += (u.dvz - u.vz) * k;
    }
    const v = Math.sqrt(u.vx * u.vx + u.vz * u.vz);
    u.speed = v;
    if (v < 0.03) {
      u.vx = u.vz = 0;
      u.still += dt;
    } else {
      u.x += u.vx * dt;
      u.z += u.vz * dt;
      if (v > 0.3) u.still = 0;
    }
    if (W.t - u.atkT < 0.6) u.still = 0;
    if (v > 0.25 && !u.push && W.t - u.atkT > 0.35 && !(u.wind > 0))
      u.face = turn(u.face, Math.atan2(u.vx, u.vz), (u.r > 1 ? 2.6 : u.r > 0.6 ? 5 : 11) * dt);
  }
  // odtlačování
  const H = W.hash,
    bw = W.bw,
    bh = W.bh;
  for (const a of W.units) {
    if (a.dead) continue;
    const air = !!a.def.air,
      ga = a.order.t === 'gather' && a.gs !== 9;
    const cx = clamp((a.x / 4) | 0, 0, bw - 1),
      cz = clamp((a.z / 4) | 0, 0, bh - 1);
    const moving = a.dvx * a.dvx + a.dvz * a.dvz > 0.05;
    for (let j = Math.max(0, cz - 1); j <= Math.min(bh - 1, cz + 1); j++)
      for (let i = Math.max(0, cx - 1); i <= Math.min(bw - 1, cx + 1); i++) {
        const l = H[j * bw + i];
        for (let q = 0; q < l.length; q++) {
          const b = l[q];
          if (b === a || b.dead || b.kind !== 'u' || !!b.def.air !== air) continue;
          const gb = b.order.t === 'gather';
          if (ga && gb) continue;
          const dx = b.x - a.x,
            dz = b.z - a.z,
            R = (a.r + b.r) * (air ? 0.9 : 0.96),
            d2 = dx * dx + dz * dz;
          if (d2 < R * R) {
            if (b.id < a.id) continue; // dvojici řešíme jednou
            const d = Math.sqrt(d2) || 0.01,
              ov = R - d,
              nx = dx / d,
              nz = dz / d;
            let ma = a.r * a.r,
              mb = b.r * b.r;
            if (a.setup > 0) ma *= 30;
            if (b.setup > 0) mb *= 30;
            const friend = a.owner === b.owner;
            if (friend && ga !== gb) {
              if (ga) mb *= 0.15;
              else ma *= 0.15;
            }
            const bm = b.dvx * b.dvx + b.dvz * b.dvz > 0.05;
            if (friend) {
              if (moving && !bm) mb *= 0.7;
              else if (bm && !moving) ma *= 0.7;
            }
            if (a.wind > 0 || W.t - a.atkT < 0.5) ma *= 4;
            if (b.wind > 0 || W.t - b.atkT < 0.5) mb *= 4;
            const s = Math.min(ov, 0.22) * (air ? 0.25 : 0.55),
              t = ma + mb;
            a.x -= nx * s * (mb / t);
            a.z -= nz * s * (mb / t);
            b.x += nx * s * (ma / t);
            b.z += nz * s * (ma / t);
          }
          // obcházení stojících
          if (!air && moving && !ga && b.speed < 0.6 && d2 < (R + 0.55) * (R + 0.55)) {
            const sp = Math.sqrt(a.dvx * a.dvx + a.dvz * a.dvz),
              fx = a.dvx / sp,
              fz = a.dvz / sp,
              dot = fx * dx + fz * dz;
            if (dot > 0.25 * Math.sqrt(d2)) {
              if (W.t > a.sideT) {
                a.side = fx * dz - fz * dx > 0 ? 1 : -1;
                a.sideT = W.t + 0.45;
              }
              const s = sp * 0.62 * dt;
              a.x += fz * a.side * s;
              a.z += -fx * a.side * s;
            }
          }
        }
      }
  }
  // zdi a okraj
  for (const u of W.units) {
    if (u.dead) continue;
    if (u.def.air) {
      u.x = clamp(u.x, 1.5, mw - 1.5);
      u.z = clamp(u.z, 1.5, mh - 1.5);
      continue;
    }
    // u zdi se velká jednotka přitiskne, aby prošla každou uličkou, kterou jí cesta nabídne
    const cx = u.x | 0,
      cz = u.z | 0,
      r = u.r > 0.6 && nav.clear[cz * mw + cx] > 1 ? 0.7 : Math.min(u.r, 0.45);
    for (let pass = 0; pass < 2; pass++)
      for (let j = cz - 1; j <= cz + 1; j++)
        for (let i = cx - 1; i <= cx + 1; i++) {
          if (i < 0 || j < 0 || i >= mw || j >= mh) continue;
          const k = j * mw + i;
          if (nav.clear[k]) continue;
          const nx = clamp(u.x, i, i + 1),
            nz = clamp(u.z, j, j + 1),
            dx = u.x - nx,
            dz = u.z - nz,
            d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          if (d2 < 1e-6) {
            // střed je uvnitř překážky
            const f = nav.nearestFree(u.x, u.z);
            if (f >= 0) {
              const fx = (f % mw) + 0.5,
                fz = ((f / mw) | 0) + 0.5,
                l = hyp(fx - u.x, fz - u.z) || 1;
              u.x += ((fx - u.x) / l) * 0.3;
              u.z += ((fz - u.z) / l) * 0.3;
            }
          } else {
            const d = Math.sqrt(d2);
            u.x = nx + (dx / d) * r;
            u.z = nz + (dz / d) * r;
          }
        }
    u.x = clamp(u.x, 1, mw - 1);
    u.z = clamp(u.z, 1, mh - 1);
  }
}
export { wrapA };

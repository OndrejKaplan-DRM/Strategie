// Jediná cesta, kterou hráč i soupeř ovládají hru.
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { UPGRADES } from '../data/upgrades.js';
import { hyp } from '../core/math.js';
import { dropOrders, setIdle } from './units.js';
import { canPlace } from './place.js';

const give = (W, u, o, queue) => {
  if (queue && u.order.t !== 'idle') {
    if (u.queue.length < 14) u.queue.push(o);
    else if (o.paid) W.refund(W.players[u.owner], o.paid);
    return;
  }
  dropOrders(W, u);
  u.order = o;
  u.arrK = null;
  u.navT = 0;
  u.tgt = 0;
  u.prog = 1e9;
  u.progT = W.t;
  u.charging = null;
  u.casting = 0;
  u.halt = false;
  if (o.t === 'gather') u.gs = u.carry >= 4.9 ? 2 : 0;
  if (o.t !== 'attack' && u.wind > 0 && o.t !== 'amove') u.wind = 0;
};
/** Rozdělí místa kolem cíle tak, aby se skupina nemačkala na jeden bod. */
export function slots(W, us, x, z) {
  const g = us.filter((u) => !u.def.air),
    a = us.filter((u) => u.def.air),
    out = new Map();
  for (const l of [g, a]) {
    if (!l.length) continue;
    if (l.length === 1) {
      out.set(l[0].id, { x, z });
      continue;
    }
    let mx = 0,
      mz = 0;
    for (const u of l) {
      mx += u.x;
      mz += u.z;
    }
    mx /= l.length;
    mz /= l.length;
    const rmax = Math.max(...l.map((u) => u.r)),
      gap = Math.max(0.8, (l.reduce((s, u) => s + u.r, 0) / l.length) * 2.15);
    const ang = Math.atan2(x - mx, z - mz),
      ca = Math.cos(ang),
      sa = Math.sin(ang);
    // řady kolmo ke směru pochodu, bojovníci zblízka vpředu, dělostřelectvo a podpora vzadu
    const rank = (u) =>
      (u.def.support ? 3 : !u.def.w ? 3 : u.def.w.range > 8 ? 2.5 : u.def.w.range > 3 ? 1.5 : 0) +
      (u.r > 0.7 && u.def.w && u.def.w.range < 3 ? -0.3 : 0);
    const lat = (u) => (u.x - mx) * ca - (u.z - mz) * sa;
    const s = [...l].sort((p, q) => rank(p) - rank(q) || lat(p) - lat(q)),
      cols = Math.max(2, Math.ceil(Math.sqrt(l.length * 1.9))),
      rows = Math.ceil(l.length / cols);
    for (let r = 0; r < rows; r++) {
      const row = s.slice(r * cols, r * cols + cols).sort((p, q) => lat(p) - lat(q));
      row.forEach((u, i) => {
        const ox = (i - (row.length - 1) / 2) * gap,
          oz = ((rows - 1) / 2 - r) * gap * (rmax > 1 ? 1.15 : 1);
        out.set(u.id, { x: x + ox * ca + oz * sa, z: z - ox * sa + oz * ca });
      });
    }
  }
  return out;
}
export function command(W, pid, ids, c) {
  const p = W.players[pid];
  if (!p || !p.alive) return false;
  const ents = ids.map((i) => W.get(i)).filter((e) => e && e.owner === pid),
    us = ents.filter((e) => e.kind === 'u'),
    bs = ents.filter((e) => e.kind === 'b');
  const q = !!c.queue,
    nav = W.nav;
  switch (c.t) {
    case 'move':
    case 'amove':
    case 'patrol': {
      const sl = slots(W, us, c.x, c.z),
        key = 'p' + nav.idx(c.x, c.z);
      for (const u of us) {
        const s = sl.get(u.id);
        let sx = s.x,
          sz = s.z;
        if (!u.def.air) {
          const i = nav.idx(sx, sz),
            cc = nav.comp[nav.idx(u.x, u.z)];
          if (!nav.clear[i] || (cc >= 0 && nav.comp[i] !== cc)) {
            const f = nav.nearestFree(sx, sz, cc);
            if (f >= 0) {
              sx = (f % W.map.w) + 0.5;
              sz = ((f / W.map.w) | 0) + 0.5;
            }
          }
        } else {
          sx = Math.min(W.map.w - 2, Math.max(2, sx));
          sz = Math.min(W.map.h - 2, Math.max(2, sz));
        }
        const gather = c.t === 'amove' && u.def.worker && !c.force;
        give(
          W,
          u,
          c.t === 'patrol'
            ? { t: 'patrol', x: sx, z: sz, x0: u.x, z0: u.z }
            : { t: gather ? 'move' : c.t, x: c.x, z: c.z, sx, sz, key, n: us.length },
          q
        );
      }
      break;
    }
    case 'stop':
      for (const u of us) {
        dropOrders(W, u);
        setIdle(u);
      }
      break;
    case 'hold':
      for (const u of us) {
        dropOrders(W, u);
        setIdle(u);
        u.order = { t: 'hold' };
      }
      break;
    case 'attack': {
      const t = W.get(c.id);
      if (!t) break;
      for (const u of us) {
        if (!u.def.w) give(W, u, { t: 'follow', id: t.id }, q);
        else give(W, u, { t: 'attack', id: t.id, lx: t.x, lz: t.z }, q);
      }
      break;
    }
    case 'follow':
      for (const u of us) if (u.id !== c.id) give(W, u, { t: 'follow', id: c.id }, q);
      break;
    case 'gather': {
      const r = W.get(c.id);
      if (!r) break;
      const l = W.treesNear(r.x, r.z, 7);
      us.filter((u) => u.def.worker).forEach((u, i) =>
        give(
          W,
          u,
          {
            t: 'gather',
            res:
              i === 0 || !l.length
                ? r.id
                : [...l].sort(
                    (a, b) =>
                      a.mine0 + (a.pick || 0) - b.mine0 - (b.pick || 0) ||
                      hyp(a.x - r.x, a.z - r.z) - hyp(b.x - r.x, b.z - r.z)
                  )[i % l.length].id,
          },
          q
        )
      );
      break;
    }
    case 'return':
      for (const u of us)
        if (u.def.worker && u.carry > 0) {
          give(W, u, { t: 'gather', res: u.order.res || 0 }, q);
          u.gs = 2;
        }
      break;
    case 'repair': {
      const b = W.get(c.id);
      if (!b) break;
      for (const u of us)
        if (u.type === 'kovar') give(W, u, { t: b.kind === 'b' && !b.ready ? 'construct' : 'repair', id: b.id }, q);
      break;
    }
    case 'build': {
      const d = BUILDINGS[c.type];
      if (!d || d.f !== p.faction) return false;
      const m = W.missing(p, d);
      if (m) {
        note(W, p, 'Nejdřív postav: ' + m + '.');
        return false;
      }
      const why = canPlace(W, p, c.type, c.cx, c.cz, us[0] ? us[0].id : 0);
      if (why) {
        note(W, p, why);
        return false;
      }
      if (!W.pay(p, d.cost)) {
        W.emit({ e: 'poor', owner: pid, J: p.J < d.cost[0] });
        return false;
      }
      if (d.f === 'priliv' && !d.hq) {
        const b = W.addBuilding(c.type, pid, c.cx, c.cz, 0.001);
        W.emit({ e: 'placed', id: b.id, owner: pid, x: b.x, z: b.z, type: c.type });
        return true;
      }
      const w = us
        .filter((u) => u.def.worker)
        .sort((a, b) => hyp(a.x - c.cx, a.z - c.cz) - hyp(b.x - c.cx, b.z - c.cz));
      if (!w.length) {
        W.refund(p, d.cost);
        return false;
      }
      give(W, w[0], { t: 'build', type: c.type, cx: c.cx, cz: c.cz, paid: d.cost }, q || w[0].order.t === 'build');
      W.emit({ e: 'plan', owner: pid, type: c.type, cx: c.cx, cz: c.cz });
      return true;
    }
    case 'cast':
      for (const u of us)
        if (u.def.abil && u.def.abil.includes(c.a)) {
          give(W, u, { t: 'cast', a: c.a, x: c.x, z: c.z, id: c.id }, q);
          if (c.one) break;
        }
      break;
    case 'train': {
      const d = UNITS[c.type],
        l = bs.filter((b) => b.ready && b.def.train && b.def.train.includes(c.type));
      if (!l.length) return false;
      const m = W.missing(p, d);
      if (m) {
        note(W, p, 'Chybí výzkum: ' + m + '.');
        return false;
      }
      const b = l.sort((a, z) => a.queue.length - z.queue.length)[0];
      if (b.queue.length >= 5) {
        note(W, p, 'Fronta je plná.');
        return false;
      }
      if (p.supUsed + d.sup > p.supMax && !b.queue.length) {
        W.emit({ e: 'nosup', owner: pid });
        if (p.human) return false;
      }
      if (!W.pay(p, d.cost)) {
        W.emit({ e: 'poor', owner: pid, J: p.J < d.cost[0] });
        return false;
      }
      b.queue.push({ kind: 'u', type: c.type, t: 0, total: d.time, cost: d.cost });
      return true;
    }
    case 'research': {
      const d = UPGRADES[c.id],
        b = bs.find((e) => e.ready && e.def.lab);
      if (!b || p.tech.has(c.id)) return false;
      p.res = p.res || new Set();
      if (p.res.has(c.id)) return false;
      if (d.req && !p.done[d.req]) {
        note(W, p, 'Nejdřív postav: ' + BUILDINGS[d.req].name + '.');
        return false;
      }
      const m = W.missing(p, d);
      if (m) {
        note(W, p, 'Chybí výzkum: ' + m + '.');
        return false;
      }
      if (b.queue.length >= 3) {
        note(W, p, 'Fronta je plná.');
        return false;
      }
      if (!W.pay(p, d.cost)) {
        W.emit({ e: 'poor', owner: pid, J: p.J < d.cost[0] });
        return false;
      }
      p.res.add(c.id);
      b.queue.push({ kind: 'r', type: c.id, t: 0, total: d.time, cost: d.cost });
      return true;
    }
    case 'cancel': {
      for (const b of bs) {
        if (!b.ready) {
          W.refund(p, b.def.cost, 0.75);
          b.dead = true;
          b.gone = true;
          for (let z = b.cz; z < b.cz + b.size; z++)
            for (let x = b.cx; x < b.cx + b.size; x++) W.nav.dyn[z * W.map.w + x] = 0;
          W.navDirty = true;
          if (b.well) W.ents.get(b.well).taken = 0;
          W.deadAny = true;
          W.emit({ e: 'cancel', x: b.x, z: b.z, id: b.id });
        } else if (b.queue.length) {
          const i = c.i === undefined ? b.queue.length - 1 : c.i,
            k = b.queue[i];
          if (!k) continue;
          b.queue.splice(i, 1);
          W.refund(p, k.cost);
          if (k.kind === 'u' && k.go) p.supUsed -= UNITS[k.type].sup;
          if (k.kind === 'r') p.res.delete(k.type);
        }
      }
      break;
    }
    case 'rally':
      for (const b of bs) if (b.def.train) b.rally = { x: c.x, z: c.z, id: c.id || 0 };
      break;
    case 'raze':
      for (const e of ents) W.kill(e, null);
      break;
    default:
      return false;
  }
  return true;
}
function note(W, p, text) {
  if (p.human) W.emit({ e: 'msg', owner: p.id, text });
}
/** Právě dostupné vylepšení v řadě (utok1 → utok2). */
export function labItems(W, p, def) {
  return (def.lab || []).map((id) => {
    let k = id;
    while (p.tech.has(k) && UPGRADES[k].next) k = UPGRADES[k].next;
    return k;
  });
}

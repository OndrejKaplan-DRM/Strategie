// Jediná cesta, kterou hráč i soupeř ovládají hru.
import { UNITS } from '../data/units.js';
import { BUILDINGS } from '../data/buildings.js';
import { UPGRADES } from '../data/upgrades.js';
import { clamp, hyp } from '../core/math.js';
import { dropOrders, setIdle } from './rozkazy.js';
import { canPlace } from './place.js';
import { rozdel, smiDovnitr, volno, vystup } from './posadka.js';
import { pristani, vysad } from './preprava.js';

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
/** Odmítnutý rozkaz: člověku se řekne proč. */
function ne(W, p, text) {
  if (p.human) W.emit({ e: 'msg', owner: p.id, text });
  return false;
}
/** Zaplatí, nebo ohlásí, co chybí. */
function zaplat(W, p, cost) {
  if (W.pay(p, cost)) return true;
  W.emit({ e: 'poor', owner: p.id, J: p.J < cost[0] });
  return false;
}
/** Místo jednotky v sestavě: dosažitelné pole, u letců kus od okraje mapy. */
function misto(W, u, s) {
  const { nav, map } = W;
  if (u.def.air) return [Math.min(map.w - 2, Math.max(2, s.x)), Math.min(map.h - 2, Math.max(2, s.z))];
  const i = nav.idx(s.x, s.z),
    cc = nav.comp[nav.idx(u.x, u.z)];
  if (!nav.clear[i] || (cc >= 0 && nav.comp[i] !== cc)) {
    const f = nav.nearestFree(s.x, s.z, cc);
    if (f >= 0) return [(f % map.w) + 0.5, ((f / map.w) | 0) + 0.5];
  }
  return [s.x, s.z];
}
function pochod({ W, us, c, q }) {
  const sl = slots(W, us, c.x, c.z),
    key = 'p' + W.nav.idx(c.x, c.z);
  for (const u of us) {
    const [sx, sz] = misto(W, u, sl.get(u.id)),
      delnik = c.t === 'amove' && u.def.worker && !c.force; // dělník do útoku nejde, jen se přesune
    give(
      W,
      u,
      c.t === 'patrol'
        ? { t: 'patrol', x: sx, z: sz, x0: u.x, z0: u.z }
        : { t: delnik ? 'move' : c.t, x: c.x, z: c.z, sx, sz, key, n: us.length },
      q
    );
  }
}
function zastav({ W, us, c }) {
  for (const u of us) {
    dropOrders(W, u);
    setIdle(u);
    if (c.t === 'hold') u.order = { t: 'hold' };
  }
}
/** Dělníci se rozdělí po okolních ložiskách, první jde na to vybrané. */
function tez({ W, us, c, q }) {
  const r = W.get(c.id);
  if (!r) return;
  const l = W.treesNear(r.x, r.z, 7);
  us.filter((u) => u.def.worker).forEach((u, i) => {
    const kam =
      i === 0 || !l.length
        ? r
        : [...l].sort(
            (a, b) =>
              a.mine0 + (a.pick || 0) - b.mine0 - (b.pick || 0) || hyp(a.x - r.x, a.z - r.z) - hyp(b.x - r.x, b.z - r.z)
          )[i % l.length];
    give(W, u, { t: 'gather', res: kam.id }, q);
  });
}
/** Pro krotké zvíře jde ten, kdo je nejblíž, a pak se vrátí ke své práci. */
function ochoc({ W, us, c, q }) {
  const a = W.get(c.id);
  if (a?.def.zver !== 'krotka') return false;
  const u = us.filter((e) => !e.def.air).sort((x, y) => hyp(x.x - a.x, x.z - a.z) - hyp(y.x - a.x, y.z - a.z))[0];
  if (!u) return false;
  const dal = !q && u.order.t === 'gather' && !u.queue.length ? u.order.res : 0;
  give(W, u, { t: 'ochoc', id: a.id }, q);
  if (dal) give(W, u, { t: 'gather', res: dal }, true);
}
function postav({ W, p, pid, us, c, q }) {
  const d = BUILDINGS[c.type];
  if (!d || d.f !== p.faction) return false;
  const m = W.missing(p, d);
  if (m) return ne(W, p, 'Nejdřív postav: ' + m + '.');
  const why = canPlace(W, p, c.type, c.cx, c.cz, us[0] ? us[0].id : 0);
  if (why) return ne(W, p, why);
  if (!zaplat(W, p, d.cost)) return false;
  if (d.f === 'priliv' && !d.hq) {
    // stavby kolonie rostou samy
    const b = W.addBuilding(c.type, pid, c.cx, c.cz, 0.001);
    W.emit({ e: 'placed', id: b.id, owner: pid, x: b.x, z: b.z, type: c.type });
    return true;
  }
  const w = us.filter((u) => u.def.worker).sort((a, b) => hyp(a.x - c.cx, a.z - c.cz) - hyp(b.x - c.cx, b.z - c.cz));
  if (!w.length) {
    W.refund(p, d.cost);
    return false;
  }
  give(W, w[0], { t: 'build', type: c.type, cx: c.cx, cz: c.cz, paid: d.cost }, q || w[0].order.t === 'build');
  W.emit({ e: 'plan', owner: pid, type: c.type, cx: c.cx, cz: c.cz });
  return true;
}
function vycvic({ W, p, pid, bs, c }) {
  const d = UNITS[c.type],
    l = bs.filter((b) => b.ready && b.def.train && b.def.train.includes(c.type));
  if (!l.length) return false;
  const m = W.missing(p, d);
  if (m) return ne(W, p, 'Chybí výzkum: ' + m + '.');
  const b = l.sort((a, z) => a.queue.length - z.queue.length)[0];
  if (b.queue.length >= 5) return ne(W, p, 'Fronta je plná.');
  if (p.supUsed + d.sup > p.supMax && !b.queue.length) {
    W.emit({ e: 'nosup', owner: pid });
    if (p.human) return false;
  }
  if (!zaplat(W, p, d.cost)) return false;
  b.queue.push({ kind: 'u', type: c.type, t: 0, total: d.time, cost: d.cost });
  return true;
}
function zkoumej({ W, p, bs, c }) {
  const d = UPGRADES[c.id],
    b = bs.find((e) => e.ready && e.def.lab);
  if (!b || p.tech.has(c.id)) return false;
  p.res = p.res || new Set();
  if (p.res.has(c.id)) return false;
  if (d.req && !p.done[d.req]) return ne(W, p, 'Nejdřív postav: ' + BUILDINGS[d.req].name + '.');
  const m = W.missing(p, d);
  if (m) return ne(W, p, 'Chybí výzkum: ' + m + '.');
  if (b.queue.length >= 3) return ne(W, p, 'Fronta je plná.');
  if (!zaplat(W, p, d.cost)) return false;
  p.res.add(c.id);
  b.queue.push({ kind: 'r', type: c.id, t: 0, total: d.time, cost: d.cost });
  return true;
}
/** Zruší rozestavěnou stavbu (vrátí tři čtvrtiny ceny), nebo položku z fronty (vrátí všechno). */
function zrus({ W, p, bs, c }) {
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
}
/** Transportéry naberou vojsko: vybranou jednotku, všechny kolem bodu, nebo pozemní jednotky ze stejného výběru. */
function naloz({ W, p, us, c, q }) {
  const N = us.filter((u) => u.def.naklad);
  if (!N.length) return false;
  const t = c.id && W.get(c.id),
    bod = c.x !== undefined ? c : N[0],
    kolem = (u) => u.owner === p.id && hyp(u.x - bod.x, u.z - bod.z) < 4.5 + u.r;
  let l = (t ? [t] : c.x !== undefined ? W.units.filter(kolem) : us).filter((u) => smiDovnitr(N[0], u));
  // dělníky bere jen tehdy, když tam nikdo jiný není
  if (l.some((u) => !u.def.worker)) l = l.filter((u) => !u.def.worker);
  if (!l.length) return ne(W, p, 'Tady není koho naložit.');
  const mist = new Map(N.map((n) => [n, volno(n)])),
    kdo = new Map(N.map((n) => [n, []])),
    dal = (a, b) => hyp(a.x - b.x, a.z - b.z);
  for (const u of l.sort((a, b) => dal(a, bod) - dal(b, bod))) {
    const n = N.filter((e) => u.def.sup <= mist.get(e)).sort((a, b) => dal(a, u) - dal(b, u))[0];
    if (!n) continue;
    mist.set(n, mist.get(n) - u.def.sup);
    kdo.get(n).push(u.id);
  }
  let k = 0;
  for (const [n, ids] of kdo)
    if (ids.length) {
      give(W, n, { t: 'nabirej', ids }, q);
      k++;
    }
  return k > 0 || ne(W, p, 'Na palubě už není místo.');
}
/** Transportéry vysadí vojsko: na zadaném místě, bez něj tam, kde právě jsou. */
function vyloz({ W, p, us, c, q }) {
  const N = us.filter((u) => u.def.naklad && (u.uv.length || (q && u.order.t === 'nabirej')));
  if (!N.length) return ne(W, p, 'Na palubě nikdo není.');
  if (c.x === undefined) {
    for (const n of N) give(W, n, { t: 'vyloz' }, q);
    return true;
  }
  if (pristani(W, c.x, c.z) < 0) return ne(W, p, 'Tady vysadit nejde.');
  const sl = slots(W, N, c.x, c.z);
  for (const n of N) {
    const m = misto(W, n, sl.get(n.id)),
      [x, z] = pristani(W, ...m) < 0 ? [c.x, c.z] : m;
    give(W, n, { t: 'vyloz', x, z }, q);
  }
  return true;
}
/** Rozkazy podle jména. Co nevrátí nic, platí za provedené; false = rozkaz neprošel. */
const PRIKAZY = {
  move: pochod,
  amove: pochod,
  patrol: pochod,
  stop: zastav,
  hold: zastav,
  attack({ W, us, bs, c, q }) {
    const t = W.get(c.id);
    if (!t) return;
    for (const b of bs) if (b.def.posadka) b.cil = t.id;
    for (const u of us)
      give(W, u, u.def.w ? { t: 'attack', id: t.id, lx: t.x, lz: t.z } : { t: 'follow', id: t.id }, q);
  },
  follow({ W, us, c, q }) {
    for (const u of us) if (u.id !== c.id) give(W, u, { t: 'follow', id: c.id }, q);
  },
  gather: tez,
  ochoc,
  return({ W, us, q }) {
    for (const u of us)
      if (u.def.worker && u.carry > 0) {
        give(W, u, { t: 'gather', res: u.order.res || 0 }, q);
        u.gs = 2;
      }
  },
  repair({ W, us, c, q }) {
    const b = W.get(c.id);
    if (!b) return;
    for (const u of us)
      if (u.type === 'kovar') give(W, u, { t: b.kind === 'b' && !b.ready ? 'construct' : 'repair', id: b.id }, q);
  },
  /** Vojsko nastoupí do bunkru nebo transportéru. Na koho v bunkru nezbude místo, ten se postaví před něj. */
  nastup({ W, p, us, c, q }) {
    const b = W.get(c.id);
    if (!b?.uv || b.owner !== p.id) return false;
    if (!volno(b)) return ne(W, p, `${b.def.name}: všechna místa jsou obsazená.`);
    const { dovnitr, zbytek } = rozdel(
      W,
      us.filter((u) => u !== b),
      b
    );
    for (const u of dovnitr) give(W, u, { t: 'nastup', id: b.id }, q);
    if (b.kind === 'u') return dovnitr.length > 0 || ne(W, p, 'Tahle jednotka se na palubu nevejde.');
    if (zbytek.length) pochod({ W, us: zbytek, c: { t: 'move', x: b.x, z: b.z + b.size / 2 + 1.6 }, q });
    return dovnitr.length > 0;
  },
  naloz,
  vyloz,
  /** Pustí ven všechny, nebo jen i-tého. */
  vystup({ W, p, us, bs, c }) {
    for (const b of bs) vystup(W, b, c.i);
    if (c.i === undefined) return bs.length > 0 || vyloz({ W, p, us, c, q: false });
    for (const n of us) if (n.uv?.[c.i] && !vysad(W, n, c.i)) return ne(W, p, 'Tady vysadit nejde.');
  },
  /** Radar: na pár vteřin ukáže kus mapy kdekoli, i s tím, co v něm číhá. Dovnitř zahalených míst nevidí ani on. */
  sken({ W, p, pid, bs, c }) {
    const l = bs.filter((b) => b.ready && b.def.sken),
      b = l.find((q) => !(q.skenT > W.t));
    if (!l.length) return false;
    if (!b) return ne(W, p, `Radar se přebíjí ještě ${Math.ceil(Math.min(...l.map((q) => q.skenT)) - W.t)} s.`);
    const { r, time, cd } = b.def.sken,
      x = clamp(c.x, 1, W.map.w - 1),
      z = clamp(c.z, 1, W.map.h - 1);
    b.skenT = W.t + cd;
    W.zones.push({ t: 'eye', sken: 1, id: W.nextId++, owner: pid, x, z, r, time, total: time });
    W.emit({ e: 'sken', id: b.id, owner: pid, x, z, r });
    return true;
  },
  build: postav,
  cast({ W, us, c, q }) {
    for (const u of us)
      if (u.def.abil && u.def.abil.includes(c.a)) {
        give(W, u, { t: 'cast', a: c.a, x: c.x, z: c.z, id: c.id }, q);
        if (c.one) break;
      }
  },
  train: vycvic,
  research: zkoumej,
  cancel: zrus,
  rally({ bs, c }) {
    for (const b of bs) if (b.def.train) b.rally = { x: c.x, z: c.z, id: c.id || 0 };
  },
  raze({ W, ents }) {
    for (const e of ents) W.kill(e, null);
  },
};
/** Provede rozkaz hráče pid pro jednotky a stavby ids. Vrací, jestli prošel. */
export function command(W, pid, ids, c) {
  const p = W.players[pid],
    prikaz = PRIKAZY[c.t];
  if (!p || !p.alive || !prikaz) return false;
  const ents = ids.map((i) => W.get(i)).filter((e) => e && e.owner === pid && !e.v),
    us = ents.filter((e) => e.kind === 'u'),
    bs = ents.filter((e) => e.kind === 'b');
  return prikaz({ W, p, pid, ents, us, bs, c, q: !!c.queue }) !== false;
}
/** Právě dostupné vylepšení v řadě (utok1 → utok2). Co úroveň zakazuje, je v seznamu prázdné, aby ostatní zůstala na svých místech. */
export function labItems(W, p, def) {
  const smi = (k) => k && !p.ban?.has(k);
  return (def.lab || []).map((id) => {
    let k = smi(id) ? id : '';
    while (p.tech.has(k) && smi(UPGRADES[k].next)) k = UPGRADES[k].next;
    return k;
  });
}

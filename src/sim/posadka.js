// Posádka v bunkru: pěší stroje nastoupí dovnitř a střílejí ze střílen o kus dál. Dokud bunkr stojí, nic je netrefí.
// Kdo je uvnitř, není ve W.units, ale ve W.uvnitr a v b.uv své stavby. Mapa, výběr, mlha ani cizí míření o něm proto nevědí.
import { hyp } from '../core/math.js';
import { acquire, edgeDist, targetable, weaponRange } from './cile.js';
import { strike } from './combat.js';
import { goAdj } from './delnici.js';
import { dropOrders, next, setIdle } from './rozkazy.js';

/** Kolik míst je v bunkru volných. */
export const volno = (b) => (b && b.def.posadka && b.ready && !b.dead ? b.def.posadka - b.uv.length : 0);
export const smiDovnitr = (u) => u.kind === 'u' && !!u.def.pesi && !u.dead && !u.v;

export function vstup(W, u, b) {
  dropOrders(W, u);
  W.units = W.units.filter((e) => e !== u);
  W.uvnitr.push(u);
  b.uv.push(u);
  Object.assign(u, { v: b.id, x: b.x, z: b.z, px: b.x, pz: b.z, r: b.size / 2, order: { t: 'uvnitr' } });
  Object.assign(u, { vx: 0, vz: 0, dvx: 0, dvz: 0, wind: 0, tgt: 0, acqT: 0, stun: 0, slow: 0, push: null });
  // kdo šel nebo střílel po něm, má teď před sebou bunkr
  for (const l of [W.units, W.builds])
    for (const e of l) {
      if (e.tgt === u.id) e.tgt = 0;
      if (e.order?.id === u.id && e.order.t !== 'cast') e.order.id = b.id;
    }
  for (const s of W.shots) if (s.tid === u.id) s.tid = b.id;
  W.emit({ e: 'nastup', id: u.id, b: b.id, owner: u.owner, x: b.x, z: b.z, type: u.type });
}
/** Vystoupí všichni, nebo jen i-tý. Rozestoupí se před bunkrem, na stranu, kam míří (jinak ke kameře). */
export function vystup(W, b, i) {
  if (!b.uv?.length) return;
  const l = i === undefined ? b.uv.splice(0) : b.uv.splice(i, 1),
    a0 = b.uvA ?? 0;
  l.forEach((u, k) => {
    W.uvnitr = W.uvnitr.filter((e) => e !== u);
    u.v = 0;
    u.r = u.def.r;
    const a = a0 + (k - (l.length - 1) / 2) * 0.62,
      d = b.size / 2 + u.r + 0.35,
      m = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
    u.x = b.x + (Math.sin(a) * d) / m;
    u.z = b.z + (Math.cos(a) * d) / m;
    if (W.nav.isBlocked(W.nav.idx(u.x, u.z))) W.uvolni(u);
    u.px = u.x;
    u.pz = u.z;
    u.face = u.pface = a;
    setIdle(u);
    u.queue.length = 0;
    u.still = 0;
    W.units.push(u);
    W.emit({ e: 'vystup', id: u.id, b: b.id, owner: u.owner, x: u.x, z: u.z, type: u.type });
  });
}
export function doNastup(W, u, o) {
  const b = W.get(o.id);
  if (!volno(b) || b.owner !== u.owner || !u.def.pesi) next(W, u);
  else if (goAdj(W, u, b, 0.75)) vstup(W, u, b);
}

/** Střelba posádky. Hráč může bunkru určit cíl (b.cil), jinak si každý vybírá sám. */
export function stepPosadka(W, dt) {
  if (!W.uvnitr.length) return;
  for (const b of W.builds) {
    if (b.dead || !b.uv?.length) continue;
    const cil = b.cil && W.get(b.cil);
    if (!cil) b.cil = 0;
    for (const u of b.uv) {
      if (u.cd > 0) u.cd -= dt;
      const w = u.def.w;
      if (b.mute > 0 || u.def.worker || !w) {
        u.wind = 0;
        continue;
      }
      if (u.wind > 0) {
        u.wind -= dt;
        if (u.wind <= 0) {
          u.wind = 0;
          strike(W, u, W.get(u.windTgt));
        }
        continue;
      }
      const R = weaponRange(W, u),
        jde = (t) => t && edgeDist(u, t) <= R && targetable(W, u, t);
      let t = u.tgt && W.get(u.tgt);
      if (!jde(t)) t = null;
      if (jde(cil)) t = cil;
      else if (W.t >= u.acqT) {
        u.acqT = W.t + 0.25;
        t = acquire(W, u, R, t);
      }
      u.tgt = t ? t.id : 0;
      if (!t) continue;
      u.face = u.pface = b.uvA = Math.atan2(t.x - b.x, t.z - b.z);
      if (u.cd > 0) continue;
      u.atkT = b.atkT = W.t;
      u.windTgt = t.id;
      W.emit({ e: 'atk', id: u.id, tid: t.id, x: b.x, z: b.z, type: u.type, w: w.kind });
      if (w.wind > 0) u.wind = w.wind;
      else strike(W, u, t);
    }
  }
}
/** Rozdělí pěší do volných míst: nejbližší dovnitř, na koho nezbude, ten zůstane před bunkrem. */
export function rozdel(W, us, b) {
  let n = volno(b);
  for (const u of W.units) if (u.order.t === 'nastup' && u.order.id === b.id && !us.includes(u)) n--;
  const p = us.filter(smiDovnitr).sort((x, y) => hyp(x.x - b.x, x.z - b.z) - hyp(y.x - b.x, y.z - b.z));
  return { dovnitr: p.slice(0, Math.max(0, n)), zbytek: us.filter((u) => !p.slice(0, Math.max(0, n)).includes(u)) };
}

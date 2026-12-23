// Posádka v bunkru: pěší stroje nastoupí dovnitř a střílejí ze střílen o kus dál. Dokud bunkr stojí, nic je netrefí.
// Kdo je uvnitř, není ve W.units, ale ve W.uvnitr a v b.uv své stavby. Mapa, výběr, mlha ani cizí míření o něm proto nevědí.
// Stejně se počítá i vojsko na palubě transportéru, jeho let a výsadek jsou v preprava.js.
import { hyp } from '../core/math.js';
import { acquire, edgeDist, targetable, weaponRange } from './cile.js';
import { strike } from './combat.js';
import { dropOrders, setIdle } from './rozkazy.js';

/** Kolik míst jednotka zabere: v bunkru každá jedno, v transportéru podle zázemí. */
const zabere = (b, u) => (b.def.naklad ? u.def.sup : 1);
/** Kolik míst je v bunkru nebo transportéru volných. */
export const volno = (b) =>
  b?.uv && !b.dead && (b.kind === 'u' || b.ready)
    ? (b.def.posadka || b.def.naklad) - b.uv.reduce((s, u) => s + zabere(b, u), 0)
    : 0;
/** Smí tahle jednotka dovnitř? Do bunkru jen pěší, do transportéru každá pozemní kromě kolosů. */
export const smiDovnitr = (b, u) =>
  u.kind === 'u' &&
  !u.dead &&
  !u.v &&
  !u.posledni &&
  (b.def.naklad ? !u.def.air && !u.def.tags.includes('obr') : !!u.def.pesi);
export const vejde = (b, u) => smiDovnitr(b, u) && zabere(b, u) <= volno(b);

export function vstup(W, u, b) {
  dropOrders(W, u);
  W.units = W.units.filter((e) => e !== u);
  W.uvnitr.push(u);
  b.uv.push(u);
  Object.assign(u, { v: b.id, x: b.x, z: b.z, px: b.x, pz: b.z, order: { t: 'uvnitr' } });
  Object.assign(u, { vx: 0, vz: 0, dvx: 0, dvz: 0, wind: 0, tgt: 0, acqT: 0, stun: 0, slow: 0, push: null });
  Object.assign(u, { setup: 0, charging: null, volley: null, casting: 0, charm: null });
  if (b.kind === 'b') u.r = b.size / 2;
  // kdo šel nebo střílel po něm, má teď před sebou bunkr nebo stroj, do kterého nastoupil; střela na zem ale letoun netrefí
  for (const l of [W.units, W.builds])
    for (const e of l) {
      if (e.tgt === u.id) e.tgt = 0;
      if (e.order?.id === u.id && e.order.t !== 'cast') e.order.id = b.id;
    }
  for (const s of W.shots) if (s.tid === u.id) s.tid = b.kind === 'b' ? b.id : 0;
  W.emit({ e: 'nastup', id: u.id, b: b.id, owner: u.owner, x: b.x, z: b.z, type: u.type });
}
/** Společný konec pobytu uvnitř: jednotka se vrátí na mapu na zadané místo a čeká na rozkaz. */
export function ven(W, u, b, x, z, face, tise) {
  W.uvnitr = W.uvnitr.filter((e) => e !== u);
  Object.assign(u, { v: 0, r: u.def.r, x, z });
  if (W.nav.isBlocked(W.nav.idx(x, z))) W.uvolni(u);
  u.px = u.x;
  u.pz = u.z;
  u.face = u.pface = face;
  setIdle(u);
  u.queue.length = 0;
  u.still = 0;
  W.units.push(u);
  if (!tise) W.emit({ e: 'vystup', id: u.id, b: b.id, owner: u.owner, x: u.x, z: u.z, type: u.type });
}
/** Vystoupí všichni, nebo jen i-tý. Rozestoupí se před bunkrem, na stranu, kam míří (jinak ke kameře). */
export function vystup(W, b, i) {
  if (!b.uv?.length) return;
  const l = i === undefined ? b.uv.splice(0) : b.uv.splice(i, 1),
    a0 = b.uvA ?? 0;
  l.forEach((u, k) => {
    const a = a0 + (k - (l.length - 1) / 2) * 0.62,
      d = b.size / 2 + u.def.r + 0.35,
      m = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
    ven(W, u, b, b.x + (Math.sin(a) * d) / m, b.z + (Math.cos(a) * d) / m, a);
  });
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
/** Rozdělí jednotky do volných míst: nejbližší dovnitř, na koho nezbude, ten zůstane venku. */
export function rozdel(W, us, b) {
  let n = volno(b);
  for (const u of W.units) if (u.order.t === 'nastup' && u.order.id === b.id && !us.includes(u)) n -= zabere(b, u);
  const dovnitr = us
    .filter((u) => smiDovnitr(b, u))
    .sort((x, y) => hyp(x.x - b.x, x.z - b.z) - hyp(y.x - b.x, y.z - b.z))
    .filter((u) => zabere(b, u) <= n && ((n -= zabere(b, u)), true));
  return { dovnitr, zbytek: us.filter((u) => !dovnitr.includes(u)) };
}

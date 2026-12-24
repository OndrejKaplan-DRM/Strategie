// Výběr cílů: vzdálenost okrajů, dostřel i s výzkumem, kdo na koho smí a koho si jednotka vybere sama.
import { SMYSLY } from '../data/zver.js';
import { hyp } from '../core/math.js';

/** Vzdálenost okrajů. Stavby se počítají jako čtverce. */
export function edgeDist(a, b) {
  if (b.kind !== 'u') {
    const h = b.size / 2,
      dx = Math.max(0, Math.abs(a.x - b.x) - h),
      dz = Math.max(0, Math.abs(a.z - b.z) - h);
    return Math.max(0, Math.sqrt(dx * dx + dz * dz) - (a.kind === 'u' ? a.r : a.r));
  }
  return Math.max(0, hyp(a.x - b.x, a.z - b.z) - b.r - a.r);
}
/** Který výzkum prodlouží dostřel; o kolik, to má jednotka u sebe (dostrel). */
const PRODLOUZI = { nytar: 'hlaven', sopran: 'tah', kanon: 'tah' };
/** Komu dálkoměr prodlouží dostřel. */
const DALEKO = new Set(['houfnice', 'vyhen', 'baterie']);
/** O kolik dál se střílí ze střílny bunkru. */
export const STRILNA = 1;
export function weaponRange(W, e) {
  const w = e.def.w;
  if (!w) return 0;
  let r = w.range;
  const t = W.players[e.owner].tech;
  if (t.has(PRODLOUZI[e.type])) r += e.def.dostrel;
  if (DALEKO.has(e.type) && t.has('dalkomer')) r += 1;
  return e.v ? r + STRILNA : r; // ze střílny bunkru se střílí dál
}
export function canHit(a, t) {
  const w = a.def.w;
  if (!w || t.dead || t.kind === 't' || t.kind === 'w') return false;
  if (t.kind === 'u' && t.def.air) return !!w.air;
  return !w.jenVzduch;
}
export function targetable(W, a, t) {
  return (
    !t.posledni && !W.ally(a.owner, t.owner) && t.owner >= 0 && canHit(a, t) && W.fog.sees(W.players[a.owner].team, t)
  );
}

/** Vojáci si sami nevšímají neškodné zvěře. Benthos ani dravců, dokud po něm nejdou. */
const neskodne = (W, u, e) =>
  e.def.zver !== 'drava' ||
  (!SMYSLY[W.players[u.owner].faction].drav && !(W.stada.find((s) => s.id === e.zv.s)?.zlT > W.t));
export function acquire(W, u, range, cur) {
  const w = u.def.w;
  let best = null,
    bs = 1e9;
  const team = W.players[u.owner].team;
  W.near(u.x, u.z, range + u.r, (e) => {
    if (e.owner === u.owner || e.owner < 0 || e.inv || !canHit(u, e) || W.ally(u.owner, e.owner)) return;
    if (e.zv && neskodne(W, u, e)) return;
    const d = edgeDist(u, e);
    if (d > range) return;
    if (w.min && d < w.min) return;
    let s = d;
    if (e.kind === 'b') s += (e.def.tower && e.ready) || e.uv?.length ? 0.8 : 8;
    else {
      if (e.def.worker) s += 1.6;
      else if (!e.def.w) s += u.r < 0.7 ? 0.2 : 0.8;
      s -= 1.4 * (1 - e.hp / e.hpMax);
      if (e.tgt === u.id) s -= 0.8;
      if (e.charm || e.def.support) s += 0.5;
    }
    if (w.bonus)
      for (const k in w.bonus)
        if (e.def.tags.includes(k)) {
          s -= 1.3;
          break;
        }
    if (cur && e === cur) s -= 1.2;
    if (s < bs && W.fog.sees(team, e)) {
      bs = s;
      best = e;
    }
  });
  return best;
}

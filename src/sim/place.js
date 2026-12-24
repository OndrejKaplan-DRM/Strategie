// Pravidla umístění staveb: co nejde (canPlace) a čeho by hráč později litoval (vyhrada).
import { BUILDINGS } from '../data/buildings.js';
import { UNITS } from '../data/units.js';
import { SMYSLY } from '../data/zver.js';
import { TAU, hyp } from '../core/math.js';

/** Vrací '' když se smí stavět, jinak důvod česky. */
export function canPlace(W, p, type, cx, cz, ignore = 0) {
  const d = BUILDINGS[type],
    s = d.size,
    m = W.map,
    w = m.w;
  if (cx < 2 || cz < 2 || cx + s > w - 2 || cz + s > m.h - 2) return 'Sem se stavba nevejde.';
  if (d.well) {
    const q = W.wells.find((e) => e.cx === cx && e.cz === cz);
    if (!q) return 'Musí stát na heliovém průduchu.';
    if (q.taken) return 'Průduch už je obsazený.';
  } else {
    let lo = 1e9,
      hi = -1e9;
    for (let z = cz; z < cz + s; z++)
      for (let x = cx; x < cx + s; x++) {
        const i = z * w + x;
        if (W.fog.veil[i]) return 'Tohle místo je zahalené.';
        if (W.nav.isBlocked(i) || !m.flat[i]) return 'Tady je terén nerovný nebo obsazený.';
        const h = m.lev[i];
        if (h < lo) lo = h;
        if (h > hi) hi = h;
      }
    if (lo !== hi) return 'Tady je terén nerovný nebo obsazený.';
    for (const q of W.wells)
      if (cx < q.cx + 3 && cx + s > q.cx && cz < q.cz + 3 && cz + s > q.cz) return 'Průduch musí zůstat volný.';
    if (d.hq)
      for (const t of W.trees)
        if (Math.abs(t.x - (cx + s / 2)) < s / 2 + 2.3 && Math.abs(t.z - (cz + s / 2)) < s / 2 + 2.3)
          return 'Příliš blízko krystalů.';
    // k volnému průduchu a k živým krystalům musí zůstat přístup, jinak by o ně hráč přišel
    for (const q of W.wells)
      if (!q.taken && zazdi(W, q, cx, cz, s)) return 'Průduch by zůstal zazděný a nešlo by na něm stavět.';
    for (const t of W.trees) if (t.amt > 5 && zazdi(W, t, cx, cz, s)) return 'Krystaly by zůstaly zazděné.';
  }
  const x = cx + s / 2,
    z = cz + s / 2;
  if (!W.opt.reveal && p.human && !W.fog.exp[p.team][(z | 0) * w + (x | 0)]) return 'Sem ještě nevidíš.';
  if (
    d.f === 'priliv' &&
    !d.hq &&
    !W.builds.some(
      (b) => !b.dead && b.ready && b.owner === p.id && b.def.reef && hyp(b.x - x, b.z - z) < b.def.reef + s / 2 - 0.5
    )
  )
    return 'Kolonie sem ještě nedorostla.';
  for (const u of W.units) {
    // zvěř stavbě uhne sama; dravec jen tomu, koho nechává být
    if (u.dead || u.def.air || u.id === ignore || u.owner === p.id) continue;
    if (u.zv && (u.def.zver !== 'drava' || !SMYSLY[p.faction].drav)) continue;
    if (Math.abs(u.x - x) < s / 2 + u.r * 0.7 && Math.abs(u.z - z) < s / 2 + u.r * 0.7)
      return u.zv ? 'Místo hlídá dravec.' : 'Stojí tam cizí jednotka.';
  }
  if (d.train && !d.hq && !W.open(p, cx, cz, s) && d.train.some((t) => !UNITS[t].air))
    return 'Odsud by se jednotky nikam nedostaly.';
  return '';
}
/** Vzala by stavba místu (průduchu, krystalům) poslední pole, ze kterého se k němu dá dojít? */
function zazdi(W, t, cx, cz, s) {
  const N = W.nav,
    k = t.size;
  if (cx > t.cx + k || cx + s < t.cx || cz > t.cz + k || cz + s < t.cz) return false; // nedotýká se
  let ted = 0,
    pak = 0;
  for (let z = t.cz - 1; z <= t.cz + k; z++)
    for (let x = t.cx - 1; x <= t.cx + k; x++) {
      if (x >= t.cx && x < t.cx + k && z >= t.cz && z < t.cz + k) continue;
      if (!N.clear[N.idx(x, z)]) continue;
      ted++;
      if (x < cx || x >= cx + s || z < cz || z >= cz + s) pak++;
    }
  return ted > 0 && pak === 0;
}
/** Úseky, po kterých chodí dělníci: od hlavních staveb hráče ke krystalům kolem. */
export function cestyDelniku(W, p) {
  const l = [];
  for (const h of W.builds)
    if (!h.dead && h.owner === p.id && h.def.hq)
      for (const t of W.trees) if (t.amt > 5 && hyp(t.x - h.x, t.z - h.z) < 11) l.push([h.x, h.z, t.x, t.z]);
  return l;
}
/** Zatarasila by stavba průchod? Porovná volná pole po obvodu: než stála, šlo mezi nimi projít poblíž, potom už ne. */
function zatarasi(W, cx, cz, s) {
  const N = W.nav,
    R = 7,
    x0 = cx - R,
    z0 = cz - R,
    n = s + R * 2,
    v = new Uint8Array(n * n),
    volne = (x, z) => x > 0 && z > 0 && x < N.w - 1 && z < N.h - 1 && N.clear[z * N.w + x] > 0,
    obvod = [];
  for (let z = cz - 1; z <= cz + s; z++)
    for (let x = cx - 1; x <= cx + s; x++)
      if ((x < cx || x >= cx + s || z < cz || z >= cz + s) && volne(x, z)) obvod.push([x, z]);
  if (obvod.length < 2) return false;
  const st = [obvod[0]];
  v[(obvod[0][1] - z0) * n + obvod[0][0] - x0] = 1;
  while (st.length) {
    const [x, z] = st.pop();
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const X = x + a,
        Z = z + b;
      if (X < x0 || Z < z0 || X >= x0 + n || Z >= z0 + n) continue;
      const i = (Z - z0) * n + X - x0;
      if (v[i] || (X >= cx && X < cx + s && Z >= cz && Z < cz + s) || !volne(X, Z)) continue;
      v[i] = 1;
      st.push([X, Z]);
    }
  }
  return obvod.some(([x, z]) => !v[(z - z0) * n + x - x0]);
}
/** Stavět se tu smí, ale hráč by toho mohl litovat. Vrací '' nebo důvod. */
export function vyhrada(W, p, type, cx, cz) {
  const d = BUILDINGS[type],
    s = d.size,
    x = cx + s / 2,
    z = cz + s / 2;
  if (d.well) return '';
  if (!d.hq)
    for (const [ax, az, bx, bz] of cestyDelniku(W, p))
      if (segDist(x, z, ax, az, bx, bz) < s / 2 + 0.45) return 'Bude stát dělníkům v cestě ke krystalům.';
  for (const q of W.wells)
    if (!q.taken && cx <= q.cx + 3 && cx + s >= q.cx && cz <= q.cz + 3 && cz + s >= q.cz)
      return 'Těsně u průduchu. Nech místo pro příjezd k němu.';
  if (zatarasi(W, cx, cz, s)) return 'Zatarasí průchod mezi překážkami.';
  return '';
}
/** Najde místo pro stavbu poblíž bodu (pro soupeře a rychlé stavění). gap = volný okraj. */
export function findSpot(W, p, type, x, z, rnd, opt = {}) {
  const d = BUILDINGS[type],
    s = d.size,
    m = W.map,
    gap = opt.gap ?? (d.tower ? 0 : 1);
  if (d.well) {
    const q = W.wells.filter((e) => !e.taken).sort((a, b) => hyp(a.x - x, a.z - z) - hyp(b.x - x, b.z - z))[0];
    return q && hyp(q.x - x, q.z - z) < (opt.max || 16) ? { cx: q.cx, cz: q.cz } : null;
  }
  const trees = W.trees.filter((t) => hyp(t.x - x, t.z - z) < 20),
    wells = W.wells.filter((t) => hyp(t.x - x, t.z - z) < 20);
  const hqs = W.builds.filter((b) => b.def.hq && b.owner === p.id && !b.dead);
  let best = null,
    bs = 1e9;
  const max = opt.max || 16,
    min = opt.min || 0;
  for (let k = 0; k < (opt.tries || 220); k++) {
    const a = rnd() * TAU,
      r = min + (max - min) * Math.sqrt(rnd());
    const cx = Math.round(x + Math.cos(a) * r - s / 2),
      cz = Math.round(z + Math.sin(a) * r - s / 2);
    let sc = Math.abs(r - (opt.want ?? (min + max) / 2.6)) + rnd() * 1.5;
    if (sc >= bs) continue;
    if (canPlace(W, p, type, cx, cz)) continue;
    // okraj musí být průchozí, aby základna nezarostla
    let bad = false;
    for (let j = cz - gap; j < cz + s + gap && !bad; j++)
      for (let i = cx - gap; i < cx + s + gap; i++) {
        if (i < 1 || j < 1 || i >= m.w - 1 || j >= m.h - 1 || W.nav.isBlocked(j * m.w + i)) {
          bad = true;
          break;
        }
      }
    if (bad) continue;
    const X = cx + s / 2,
      Z = cz + s / 2;
    // nestavět do cesty mezi ložiskem a hlavní stavbou
    for (const h of hqs) {
      for (const t of trees) {
        if (hyp(t.x - h.x, t.z - h.z) > 12) continue;
        if (segDist(X, Z, h.x, h.z, t.x, t.z) < s / 2 + 1.1) {
          bad = true;
          break;
        }
      }
      if (!bad)
        for (const t of wells)
          if (hyp(t.x - h.x, t.z - h.z) < 12 && segDist(X, Z, h.x, h.z, t.x, t.z) < s / 2 + 0.6) bad = true;
      if (bad) break;
    }
    if (bad) continue;
    if (opt.score) sc += opt.score(X, Z);
    if (sc < bs) {
      bs = sc;
      best = { cx, cz };
    }
  }
  return best;
}
export function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax,
    vz = bz - az,
    t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1)));
  return hyp(px - ax - vx * t, pz - az - vz * t);
}

// Přeprava vzduchem: transportér (def.naklad) nabere pozemní vojsko, doletí s ním kamkoli a vysadí ho.
// Palubu vede posadka.js: kdo letí, je ve W.uvnitr a v c.uv svého transportéru, ne ve W.units.
import { hyp } from '../core/math.js';
import { goAdj } from './delnici.js';
import { moveTo } from './pohyb.js';
import { vejde, ven, vstup, vystup, volno } from './posadka.js';
import { dropOrders, next, stuck } from './rozkazy.js';

const NASTUP = 0.28, // s mezi dvěma, kdo nastupují
  VYSADEK = 0.42, // s mezi dvěma, kdo seskakují
  DOSAH = 3, // o kolik polí od stroje smí jednotka dopadnout
  KOUT = 40; // menší kus průchozí země je past, tam se nevysazuje

/** Nejbližší pole, kam jde z bodu vysadit. Vrací index, nebo -1. */
export function pristani(W, x, z) {
  const { nav, map } = W,
    cx = Math.floor(x),
    cz = Math.floor(z);
  let best = -1,
    bd = 1e9;
  for (let Z = Math.max(1, cz - DOSAH); Z <= Math.min(map.h - 2, cz + DOSAH); Z++)
    for (let X = Math.max(1, cx - DOSAH); X <= Math.min(map.w - 2, cx + DOSAH); X++) {
      const i = Z * map.w + X,
        d = hyp(X + 0.5 - x, Z + 0.5 - z);
      if (d >= bd || d > DOSAH || !nav.clear[i] || (nav.velikost?.[nav.comp[i]] ?? KOUT) < KOUT) continue;
      bd = d;
      best = i;
    }
  return best;
}
/** Kam dopadne k-tý v pořadí: spirála u dveří stroje (def.dvere: vpředu +, vzadu −), vždy na stejném kusu země jako pole f. */
function dopadne(W, c, f, k) {
  const { nav, map } = W,
    comp = nav.comp[f],
    stred = (i) => [(i % map.w) + 0.5, ((i / map.w) | 0) + 0.5],
    o = c.def.dvere || 0,
    volne = ([x, z]) => nav.clear[nav.idx(x, z)] && nav.comp[nav.idx(x, z)] === comp,
    [x0, z0] =
      [
        [c.x + Math.sin(c.face) * o, c.z + Math.cos(c.face) * o],
        [c.x, c.z],
      ].find(volne) || stred(f),
    a = c.face + k * 2.4,
    d = k ? 0.5 + 0.42 * Math.sqrt(k) : 0,
    x = x0 + Math.sin(a) * d,
    z = z0 + Math.cos(a) * d,
    n = volne([x, z]) ? -1 : nav.nearestFree(x, z, comp);
  if (n < 0 && volne([x, z])) return [x, z];
  return stred(n >= 0 ? n : f);
}
/** Vysadí i-tého z paluby. Vrací false, když pod strojem není kam. */
export function vysad(W, c, i = 0) {
  const u = c.uv[i],
    f = u ? pristani(W, c.x, c.z) : -1;
  if (f < 0) return false;
  c.uv.splice(i, 1);
  c.vyl = (c.vyl || 0) + 1;
  c.rampT = W.t;
  ven(W, u, c, ...dopadne(W, c, f, c.vyl - 1), c.face);
  u.dopT = W.t;
  return true;
}

/** Jednotka jde nastoupit: do bunkru až ke zdi, do transportéru pod něj. */
export function doNastup(W, u, o) {
  const c = W.get(o.id);
  if (!c || c.owner !== u.owner || !vejde(c, u)) next(W, u);
  else if (c.kind === 'b') {
    if (goAdj(W, u, c, 0.75)) vstup(W, u, c);
  } else if (hyp(c.x - u.x, c.z - u.z) > c.r + u.r + 0.3) {
    // stroj se hýbe: zdálky stačí mířit na čtverec, ve kterém právě je, cesta se pak nepočítá pořád znovu
    const d = hyp(c.x - u.x, c.z - u.z),
      m = (v) => (d > 8 ? Math.floor(v / 4) * 4 + 2 : v);
    moveTo(W, u, m(c.x), m(c.z), 0.1);
    if (stuck(W, u, d) > 12) next(W, u);
  } else {
    u.dvx = u.dvz = 0;
    c.rampT = W.t;
    if (W.t < (c.nalT || 0)) return;
    c.nalT = W.t + NASTUP;
    c.vyl = 0;
    vstup(W, u, c);
  }
}
const ceka = (c, u) => u && !u.v && u.order.t === 'nastup' && u.order.id === c.id;
/** Přiblíží se k tomu, kdo na něj čeká nejblíž. Vrací false, když nečeká nikdo. */
function vstric(W, c, l) {
  let b = null,
    bd = 1e9;
  for (const u of l) {
    const d = ceka(c, u) ? hyp(u.x - c.x, u.z - c.z) : 1e9;
    if (d < bd) {
      bd = d;
      b = u;
    }
  }
  if (!b) return false;
  if (bd > c.r + b.r) moveTo(W, c, b.x, b.z, 0.2);
  else c.dvx = c.dvz = 0;
  return true;
}
/** Stojící transportér letí naproti vojsku, které do něj dostalo rozkaz nastoupit. */
export function cekej(W, c) {
  if (W.tick % 5 === c.id % 5) c.jdou = W.units.filter((u) => u.owner === c.owner && ceka(c, u)).map((u) => u.id);
  if (
    c.jdou?.length &&
    vstric(
      W,
      c,
      c.jdou.map((i) => W.get(i))
    )
  ) {
    c.gx = c.x;
    c.gz = c.z;
  } else c.dvx = c.dvz = 0;
}
/** Rozkaz naložit: na začátku pošle vybrané k nástupu, pak je oblétává, dokud nejsou všichni na palubě. */
export function doNabirej(W, c, o) {
  if (!o.on) {
    o.on = 1;
    for (const id of o.ids) {
      const u = W.get(id);
      if (!u || !vejde(c, u)) continue;
      dropOrders(W, u);
      Object.assign(u, { order: { t: 'nastup', id: c.id }, navT: 0, tgt: 0, wind: 0, prog: 1e9, progT: W.t });
    }
  }
  if (
    !volno(c) ||
    !vstric(
      W,
      c,
      o.ids.map((i) => W.get(i))
    )
  )
    next(W, c);
}
/** Rozkaz vyložit: doletí nad místo, zabrzdí a vysazuje jednoho po druhém. Bez místa vyloží tam, kde je. */
export function doVyloz(W, c, o) {
  if (!c.uv.length) return next(W, c);
  if (!o.tu) {
    if (o.x !== undefined && !moveTo(W, c, o.x, o.z, 0.35)) return;
    o.tu = 1;
    c.vyl = 0;
  }
  c.dvx = c.dvz = 0;
  c.rampT = W.t;
  if (c.speed > 1 || W.t < (c.nalT || 0)) return;
  c.nalT = W.t + VYSADEK;
  for (let n = c.def.naraz ? c.uv.length : 1; n > 0; n--)
    if (!vysad(W, c)) {
      if (W.players[c.owner].human) W.emit({ e: 'msg', owner: c.owner, text: 'Tady vysadit nejde.' });
      return next(W, c);
    }
}

/** Co se děje s vojskem za letu: letí s sebou, dobíjí zbraně a energii, v loděnce se hojí a v krychli si obnoví štít. */
export function stepPreprava(W, dt) {
  if (!W.uvnitr.length) return;
  for (const c of W.units) {
    if (c.dead || !c.uv?.length) continue;
    const klid = W.t - c.hurtT > 2.5;
    for (const u of c.uv) {
      u.x = u.px = c.x;
      u.z = u.pz = c.z;
      if (u.cd > 0) u.cd -= dt;
      if (u.en < u.enMax) u.en = Math.min(u.enMax, u.en + dt * 0.85);
      if (!klid) continue;
      if (c.def.hoji) u.hp = Math.min(u.hpMax, u.hp + dt * (1.6 + u.hpMax * 0.012));
      if (c.def.nabiji) u.lesk = Math.min(u.leskMax, u.lesk + dt * (6 + u.leskMax * 0.05));
    }
  }
}
/** Konec stavby nebo stroje, který někoho nese. Bunkr posádku pustí, transportér padá i s vojskem; jen Dural nouzově dosedne. */
export function opust(W, e, by) {
  if (e.kind === 'b') return vystup(W, e);
  const f = pristani(W, e.x, e.z),
    zije = e.def.nouzove && f >= 0;
  e.uv.splice(0).forEach((u, k) => {
    ven(W, u, e, ...(f >= 0 ? dopadne(W, e, f, k) : [e.x, e.z]), e.face + k * 2.4, !zije);
    if (zije) {
      u.hp = Math.max(1, u.hp * 0.5);
      u.stun = 0.9;
      u.dopT = W.t;
    } else {
      u.sNosicem = e.id;
      W.kill(u, by);
    }
  });
}

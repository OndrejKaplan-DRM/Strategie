// Zvěř: kde na mapě žije a jak se chová. Houfy prchají před otřesy, krotká zvířata přivyknou a nosí iridium, dravci hlídají ložiska.
// Rozhoduje se po stádech několikrát za sekundu, hýbe se po kusech v každém kroku. Všechno je ve stavu světa jako prostá data.
import { SMYSLY, ZVER } from '../data/zver.js';
import { TAU, hyp } from '../core/math.js';
import { canHit, edgeDist } from './cile.js';
import { engage } from './combat.js';
import { goAdj, nearestDrop } from './delnici.js';
import { obrazy } from './mapgen.js';
import { moveTo } from './pohyb.js';
import { next, stuck } from './rozkazy.js';

const HOUF = 5, // kolik kusů má plaché stádo
  PAR = 2, // a kolik krotkých zvířat žije u každé základny
  UTEK = 10, // jak daleko houf odběhne, v polích
  KLID = 14, // za kolik sekund bez rušení se zase vrátí domů
  DALEKO = 15, // dál od doupěte dravec kořist nehoní (stádo může mít méně: s.dal)
  POKOJ = 18, // tak daleko od startů a prvních dalších ložisek musí doupě být, aby dravci nežrali dělníky při práci
  VZTEK = 12; // s, po které si dravec pamatuje, kdo na něj zaútočil
/** Kolik iridia přinese krotké zvíře najednou a jak dlouho se mezitím pase. */
export const NESE = 8,
  PASTVA = 15;

// ── rozmístění ──
function volne(W, x, z, comp, r) {
  const { nav, map, fog } = W;
  if (x < 3 || z < 3 || x > map.w - 3 || z > map.h - 3) return false;
  const c = nav.idx(x, z);
  if (nav.clear[c] < r || nav.comp[c] !== comp || fog.veil[c]) return false;
  return !W.trees.some((t) => hyp(t.x - x, t.z - z) < 2) && !W.wells.some((t) => hyp(t.x - x, t.z - z) < 3);
}
/** Nejbližší místo, kde má stádo kolem sebe volno a kam se od základny dá dojít. */
function najdi(W, x, z, comp, r) {
  for (let d = 0; d <= 8; d += 0.8)
    for (let i = 0, n = d ? 14 : 1; i < n; i++) {
      const a = (i / n) * TAU,
        X = x + Math.cos(a) * d,
        Z = z + Math.sin(a) * d;
      if (volne(W, X, Z, comp, r)) return [X, Z];
    }
  return null;
}
function oblast(W, b) {
  const f = W.nav.nearestFree(b.x, b.z);
  return f < 0 ? -1 : W.nav.comp[f];
}
/** Založí stádo druhu t kolem bodu. */
export function stado(W, t, x, z, n) {
  const N = W.players.find((p) => p.neutral),
    s = { id: W.nextId++, t, x, z, hx: x, hz: z, n, ids: [], plasT: -99, utT: 0, zlT: -99, zlob: -1 };
  W.stada.push(s);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + s.id,
      r = t === 'eunice' ? 2.3 : 0.6 + 0.28 * i,
      u = W.addUnit(t, N.id, x + Math.cos(a) * r, z + Math.sin(a) * r);
    if (W.nav.isBlocked(W.nav.idx(u.x, u.z))) W.uvolni(u);
    // s = stádo, x z = kam jde, k = jakým krokem, T = kdy zase vyrazí, pan = komu nosí, f = nese domů
    u.zv = { s: s.id, x: u.x, z: u.z, k: 0.35, T: 0, pan: -1, f: 0 };
    u.gx = u.x;
    u.gz = u.z;
    s.ids.push(u.id);
  }
  return s;
}
/**
 * Rozmístí zvěř souměrně podle základen: krotký pár u každého startu, houf u nejbližšího dalšího ložiska, dravci u všech
 * ostatních a na neobsazených startech. Nesouměrné mapy misí zvěř nemají.
 */
export function zalozZver(W) {
  const { def, biome } = W.map,
    D = ZVER[biome];
  if (!D || def.sym === 1) return;
  const O = obrazy(def),
    hraji = new Set(W.players.filter((p) => !p.neutral).map((p) => p.start)),
    start = def.bases.find((b) => b.start),
    dal = def.bases
      .filter((b) => !b.start)
      .map((b) => ({
        b,
        d: Math.min(...O.map((f) => f(b.x, b.z)).map(([x, z]) => hyp(x - start.x, z - start.z))),
      }))
      .sort((a, b) => a.d - b.d || a.b.x - b.b.x);
  const doma = [start, dal[0]?.b].filter(Boolean).flatMap((b) => O.map((f) => f(b.x, b.z))),
    odDomova = (p, b) =>
      Math.min(...doma.filter(([x, z]) => hyp(x - b.x, z - b.z) > 1).map(([x, z]) => hyp(x - p[0], z - p[1])));
  const kolem = (b, kdo, vzdal, uhel, r) => {
    const c = oblast(W, b),
      misto = (u) => najdi(W, b.x + Math.cos(b.ang + u) * vzdal, b.z + Math.sin(b.ang + u) * vzdal, c, r);
    let p = misto(uhel);
    if (p && b !== start && odDomova(p, b) < POKOJ)
      p = [0.5, -0.5, 1, 0]
        .map((q) => misto(uhel + q * Math.PI))
        .reduce((a, q) => (q && odDomova(q, b) > odDomova(a, b) ? q : a), p);
    if (!p) return;
    // těžaře u prvního dalšího ložiska dravci nechají být, i když je doupě hned vedle
    const dosah = Math.min(DALEKO, Math.max(6, odDomova(p, b) - 7));
    O.forEach((f, k) => {
      if (b.once && k >= b.once) return;
      const q = f(...p),
        [t, n] = kdo(k),
        i = W.nav.idx(...q);
      if (!W.nav.clear[i]) return;
      const s = stado(W, D[t], q[0], q[1], n);
      if (t === 'drava') s.dal = dosah;
    });
  };
  // čísla startů jdou po obrazech stejně, jak je zakládá mapgen
  kolem(start, (k) => (hraji.has(k) ? ['krotka', PAR] : ['drava', 3]), 8.3, 2.1, 2);
  dal.forEach(({ b }, i) => kolem(b, () => (i ? ['drava', i > 1 ? 3 : 2] : ['placha', HOUF]), i ? 3 : 5, Math.PI, 2));
}

// ── chování stád ──
const clenove = (W, s) => {
  const l = [];
  for (const id of s.ids) {
    const u = W.get(id);
    if (u) l.push(u);
  }
  return l;
};
const hrac = (W, e) => {
  const p = e.owner >= 0 ? W.players[e.owner] : null;
  return p && !p.neutral ? p : null;
};
/** Popojde kousek vedle, ale jen tam, kam je přímo vidět, aby se kvůli pastvě nehledala cesta přes půl mapy. */
function popojdi(W, u, x, z, r) {
  const v = u.zv,
    a = W.rand() * TAU,
    d = r * Math.sqrt(W.rand()),
    X = x + Math.cos(a) * d,
    Z = z + Math.sin(a) * d;
  v.T = W.t + 2.5 + W.rand() * 6;
  v.k = 0.35;
  if (W.nav.clear[W.nav.idx(X, Z)] > 1 && W.nav.los(u.x, u.z, X, Z, 0.4)) {
    v.x = X;
    v.z = Z;
  }
}
/** Kam před hrozbou uhnout: co nejrovněji od ní, na volné místo, kam se dá běžet přímo. */
function kudyPryc(W, x, z, h) {
  const a0 = Math.atan2(z - h.z, x - h.x);
  for (const d of [UTEK, UTEK * 0.6])
    for (let i = 0; i < 9; i++) {
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.36,
        X = x + Math.cos(a) * d,
        Z = z + Math.sin(a) * d,
        c = W.nav.idx(X, Z);
      if (X > 3 && Z > 3 && X < W.map.w - 3 && Z < W.map.h - 3 && W.nav.clear[c] > 1 && W.nav.los(x, z, X, Z, 0.4))
        return [X, Z];
    }
  return null;
}
function rozutec(W, s, us, h, x, z) {
  if (W.t < s.utT) return;
  const p = kudyPryc(W, x, z, h);
  s.utT = W.t + 1.3;
  if (!p) return;
  [s.x, s.z] = p;
  us.forEach((u, i) => {
    const a = i * 2.39996 + s.id,
      r = 0.5 + 0.3 * i;
    Object.assign(u.zv, { x: p[0] + Math.cos(a) * r, z: p[1] + Math.sin(a) * r, k: 1, T: W.t + 4 + W.rand() * 3 });
    u.navT = 0;
  });
}
/** Nový domov: nejbližší volné místo, kam se dá dojít a kde kolem nikdo nestaví. */
function odtahni(W, s, x, z) {
  const comp = W.nav.comp[W.nav.idx(x, z)];
  let bd = 1e9;
  for (let i = 0; i < 24; i++) {
    const X = 4 + W.rand() * (W.map.w - 8),
      Z = 4 + W.rand() * (W.map.h - 8),
      d = hyp(X - s.hx, Z - s.hz);
    if (d < 12 || d > bd || !volne(W, X, Z, comp, 2) || W.builds.some((b) => hyp(b.x - X, b.z - Z) < 14)) continue;
    bd = d;
    s.nx = X;
    s.nz = Z;
  }
  if (bd < 1e9) [s.hx, s.hz] = [s.nx, s.nz];
}
function plache(W, s, us) {
  let x = 0,
    z = 0,
    h = null,
    bd = 1e9;
  for (const u of us) {
    x += u.x / us.length;
    z += u.z / us.length;
    if (W.t - u.hurtT < 0.5) h = W.get(u.hitBy) || h;
  }
  if (!h)
    W.near(x, z, 10, (e) => {
      const p = hrac(W, e);
      if (!p || (e.kind === 'u' && e.def.air)) return;
      const d = hyp(e.x - x, e.z - z) - e.r;
      if (d < (e.kind === 'b' ? 3 : SMYSLY[p.faction].plach) && d < bd) {
        bd = d;
        h = e;
      }
    });
  if (h) {
    const znovu = W.t - s.plasT > 12;
    if (znovu) W.emit({ e: 'splaseno', x, z, t: s.t, by: h.owner });
    s.plasT = W.t;
    rozutec(W, s, us, h, x, z);
    // u domova je pořád někdo: napotřetí houf odtáhne na klidnější pastvu
    if (znovu && hyp(h.x - s.hx, h.z - s.hz) < 10 && (s.ruch = (s.ruch || 0) + 1) > 2) {
      s.ruch = 0;
      odtahni(W, s, x, z);
    }
    return;
  }
  if (W.t - s.plasT > KLID && (s.x !== s.hx || s.z !== s.hz)) {
    s.x = s.hx;
    s.z = s.hz;
    for (const u of us)
      Object.assign(u.zv, { x: s.x + (u.seed - 0.5) * 3, z: s.z + (((u.seed * 7) % 1) - 0.5) * 3, k: 0.6 });
  }
  for (const u of us) if (W.t > u.zv.T) popojdi(W, u, s.x, s.z, 2.4);
}
/** Krotké zvíře si zvykne na toho, kdo přijde nejblíž. Kdo si ho pak nehlídá, tomu ho může odvést soupeř. */
function krotke(W, s, us) {
  for (const u of us) {
    const v = u.zv,
      pan = v.pan >= 0 ? W.players[v.pan] : null;
    let kdo = null,
      bd = 1e9,
      hlidan = false;
    W.near(u.x, u.z, 7, (e) => {
      const p = hrac(W, e);
      if (!p || (e.kind === 'u' && e.def.air)) return;
      const d = edgeDist(u, e);
      if (pan && p.team === pan.team) hlidan ||= d < 5;
      else if (e.kind === 'u' && d < SMYSLY[p.faction].krot && d < bd) {
        bd = d;
        kdo = p;
      }
    });
    if (kdo && !hlidan && nearestDrop(W, u, kdo.id)) {
      const byl = v.pan;
      Object.assign(v, { pan: kdo.id, f: 1, k: 0.85 });
      u.navT = 0;
      W.emit({ e: 'privyklo', id: u.id, t: u.type, owner: kdo.id, byl, x: u.x, z: u.z });
    } else if (!pan && W.t > v.T) popojdi(W, u, s.x, s.z, 2.6);
  }
}
/** Kdo z vetřelců je dravci nejblíž. V noci si troufne o dvě pole dál. */
function korist(W, u, s) {
  const noc = (1 - W.light.at(u.x, u.z)) * 2,
    stoji = !u.def.speed;
  let best = null,
    bd = 1e9;
  W.near(u.x, u.z, 12, (e) => {
    const p = hrac(W, e);
    if (!p || e.kind !== 'u' || e.hidden || !canHit(u, e) || hyp(e.x - s.hx, e.z - s.hz) > (s.dal ?? DALEKO)) return;
    let R = SMYSLY[p.faction].drav;
    R = R && R + noc;
    if (s.zlT > W.t && s.zlob === p.team) R = Math.max(R, 10);
    if (stoji) R = R && u.def.w.range + 0.2;
    const d = edgeDist(u, e);
    if (d < R && d < bd) {
      bd = d;
      best = e;
    }
  });
  return best;
}
function drave(W, s, us) {
  let odkud = null;
  for (const u of us) if (W.t - u.hurtT < 0.5) odkud = W.get(u.hitBy) || odkud;
  const p = odkud && hrac(W, odkud);
  if (p) {
    if (s.zlT < W.t) W.emit({ e: 'dravec', x: us[0].x, z: us[0].z, t: s.t, owner: p.id });
    s.zlT = W.t + VZTEK;
    s.zlob = p.team;
  }
  for (const u of us) {
    const t = korist(W, u, s);
    if (t && !u.tgt && s.zlT < W.t) {
      W.emit({ e: 'dravec', x: u.x, z: u.z, t: s.t, owner: t.owner });
      s.zlT = W.t + VZTEK;
      s.zlob = W.players[t.owner].team;
    }
    u.tgt = t ? t.id : 0;
    if (t) continue;
    // na věž a letce nedosáhne: uteče z dostřelu, jinak se doma pomalu hojí
    if (p && !canHit(u, odkud)) rozutec(W, s, [u], odkud, u.x, u.z);
    else if (W.t > u.zv.T) popojdi(W, u, s.hx, s.hz, 2.2);
    if (W.t - u.hurtT > 6) u.hp = Math.min(u.hpMax, u.hp + 1.2);
  }
}
const CHOVANI = { placha: plache, krotka: krotke, drava: drave };
export function stepZver(W) {
  for (const s of W.stada) {
    if ((W.tick + s.id) % 8) continue;
    const us = clenove(W, s);
    if (us.length !== s.ids.length) s.ids = us.map((u) => u.id);
    if (us.length) CHOVANI[us[0].def.zver](W, s, us);
  }
}

// ── krok jednoho zvířete (místo rozkazu) ──
export function doZver(W, u) {
  const v = u.zv;
  if (u.def.zver === 'krotka' && v.pan >= 0) return nosic(W, u, v);
  const t = u.tgt && W.get(u.tgt);
  if (t) return engage(W, u, t);
  if (u.def.setup && u.setup > 0) u.setup = Math.max(0, u.setup - 0.05);
  if (hyp(v.x - u.x, v.z - u.z) > 0.4) moveTo(W, u, v.x, v.z, 0.35);
  else u.dvx = u.dvz = 0;
}
/** Pase se u krystalů svého pána, a když má v žaludku dost, dojde je vyvrhnout k hlavní stavbě. */
function nosic(W, u, v) {
  const h = nearestDrop(W, u, v.pan);
  if (!h) {
    v.pan = -1; // bez hlavní stavby zase zdivočí
    v.T = 0;
    return;
  }
  v.k = 0.85;
  if (v.f) {
    if (!goAdj(W, u, h, 0.5)) return;
    if (v.plny !== 0) {
      const p = W.players[v.pan];
      p.J += NESE;
      p.stat.J += NESE;
      W.emit({ e: 'dar', id: u.id, owner: p.id, x: u.x, z: u.z, J: NESE });
    }
    naPastvu(W, u, v, h);
  } else if (hyp(v.x - u.x, v.z - u.z) > 0.5) {
    if (moveTo(W, u, v.x, v.z, 0.45)) v.T = W.t + PASTVA;
    else if (stuck(W, u, hyp(v.x - u.x, v.z - u.z)) > 4) [v.x, v.z, v.T] = [u.x, u.z, W.t + PASTVA];
  } else {
    u.dvx = u.dvz = 0;
    if (!v.T) v.T = W.t + PASTVA;
    if (W.t < v.T) return;
    // spolkne krystaly z ložiska: iridium nevzniká z ničeho
    const t = W.get(v.lo);
    v.plny = t && t.amt >= NESE ? 1 : 0;
    if (v.plny) t.amt -= NESE;
    v.f = 1;
    u.navT = 0;
  }
}
function naPastvu(W, u, v, h) {
  const l = W.treesNear(h.x, h.z, 11).filter((t) => t.amt >= NESE),
    t = l[Math.floor(W.rand() * l.length)];
  Object.assign(v, { f: 0, T: 0, x: u.x, z: u.z, lo: t ? t.id : 0 });
  u.navT = 0;
  u.prog = 1e9;
  u.progT = W.t;
  if (!t) return;
  // raději z vnější strany ložiska, aby nepřekáželo dělníkům
  const a = Math.atan2(t.z - h.z, t.x - h.x);
  for (const q of [0, 0.9, -0.9, 1.8, -1.8, Math.PI]) {
    const x = t.x + Math.cos(a + q) * 1.35,
      z = t.z + Math.sin(a + q) * 1.35,
      c = W.nav.idx(x, z);
    if (W.nav.clear[c] && W.nav.comp[c] === W.nav.comp[W.nav.idx(u.x, u.z)]) {
      v.x = x;
      v.z = z;
      return;
    }
  }
}
/** Rozkaz: dojít ke krotkému zvířeti a počkat, až přivykne. */
export function doOchoc(W, u, o) {
  const a = W.get(o.id),
    pan = a?.zv?.pan ?? -1;
  if (!a || !a.zv || (pan >= 0 && W.players[pan].team === W.players[u.owner].team)) return next(W, u);
  const d = hyp(a.x - u.x, a.z - u.z);
  if (moveTo(W, u, a.x, a.z, a.r + u.r + 0.7) ? W.t - u.progT > 5 : stuck(W, u, d) > 8) next(W, u);
}
/** Zvíře padlo: kdo ho skolil, dostane, co mělo v žaludku. */
export function padlo(W, e, killer) {
  const s = W.stada.find((q) => q.id === e.zv.s);
  if (s) s.plasT = W.t;
  if (!killer) return;
  killer.J += e.def.dar;
  killer.stat.J += e.def.dar;
  W.emit({ e: 'dar', id: e.id, owner: killer.id, x: e.x, z: e.z, J: e.def.dar, lov: 1 });
}

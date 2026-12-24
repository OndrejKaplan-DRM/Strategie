// Zahalená místa a události partie. Co kde je a kdy co přijde, rozhoduje semínko, takže každá partie je jiná a záznam přesto sedí.
import { hurt } from './combat.js';
import { TAU, hyp } from '../core/math.js';

/** Co může mlha skrývat a jak často. */
const SANCE = { sklad: 3, kolos: 2.4, hnizdo: 3.4, vysilac: 1.8, zrcadlo: 1.8, past: 2 };
/** Opuštěné stroje a těla, která jde převzít (vždy z cizího národa). */
export const VRAKY = {
  hut: ['zelva', 'pistolnice', 'kanon', 'sopran'],
  priliv: ['houfnice', 'beran', 'kanon', 'magnet'],
  chor: ['houfnice', 'beran', 'zelva', 'pistolnice'],
};
const UDALOSTI = { meteor: 3, vypadek: 2, boure: 2 };
export const METEOR_ZA = 14; // s mezi varováním a dopadem
const vyber = (W, S, ne) => {
  const l = Object.entries(S).filter(([k]) => k !== ne);
  let r = W.rand() * l.reduce((a, [, v]) => a + v, 0);
  for (const [k, v] of l) if ((r -= v) <= 0) return k;
  return l[0][0];
};

/** Rozdělí obsah: souměrná místa mají stejný, nic se neopakuje víc než dvakrát a aspoň jedno hnízdo na mapě je. */
export function zalozMista(W, list) {
  const G = new Map(),
    pocet = {};
  let prvni = true;
  for (const q of list) {
    if (!G.has(q.g)) {
      let k = q.k || (prvni ? 'hnizdo' : vyber(W, SANCE));
      if (!q.k && (pocet[k] || 0) >= 2) k = vyber(W, SANCE, k);
      prvni = false;
      pocet[k] = (pocet[k] || 0) + 1;
      G.set(q.g, k);
    }
    const m = { id: W.nextId++, x: q.x, z: q.z, r: q.r, k: G.get(q.g), open: false, t: 0, seed: W.rand() };
    W.mista.push(m);
    zahal(W, m, 1);
  }
}
function zahal(W, m, v) {
  const { w, h } = W.map,
    F = W.fog.veil,
    R = Math.ceil(m.r);
  for (let z = -R; z <= R; z++)
    for (let x = -R; x <= R; x++) {
      const X = (m.x | 0) + x,
        Z = (m.z | 0) + z;
      if (X >= 0 && Z >= 0 && X < w && Z < h && x * x + z * z <= m.r * m.r) F[Z * w + X] = v;
    }
}

export function stepMista(W) {
  for (const m of W.mista) {
    if (!m.open) {
      let kdo = null;
      W.near(m.x, m.z, m.r, (e) => {
        if (!kdo && e.kind === 'u' && !W.players[e.owner].neutral && hyp(e.x - m.x, e.z - m.z) < m.r * 0.8) kdo = e;
      });
      if (kdo) otevri(W, m, kdo);
    } else if (m.bum && W.t >= m.bum) {
      m.bum = 0;
      vybuch(W, m.x, m.z, m.r * 0.95, 75);
      W.emit({ e: 'vybuch', x: m.x, z: m.z, r: m.r });
    } else if (m.hlida && m.hlida.every((id) => !W.get(id))) {
      // strážci padli: kořist má ten, kdo je teď nejblíž
      m.hlida = null;
      let b = null,
        bd = 14;
      for (const u of W.units) {
        const d = hyp(u.x - m.x, u.z - m.z);
        if (!u.dead && !W.players[u.owner].neutral && d < bd) {
          bd = d;
          b = u;
        }
      }
      if (b) odmena(W, m, b.owner, 200, 100);
    }
  }
}
function odmena(W, m, owner, J, R) {
  const p = W.players[owner];
  p.J += J;
  p.R += R;
  p.stat.J += J;
  p.stat.R += R;
  W.emit({ e: 'nalez', owner, x: m.x, z: m.z, k: m.k, J, R });
}
/** Předmět na místě zabere střed: čtverec 2 × 2 pole. */
function prekazka(W, m) {
  W.nav.stamp(Math.round(m.x) - 1, Math.round(m.z) - 1, 2, 2, 1);
  W.navDirty = true;
  for (const q of W.units) if (!q.dead && !q.def.air && W.nav.isBlocked(W.nav.idx(q.x, q.z))) W.uvolni(q);
}
function otevri(W, m, u) {
  const p = W.players[u.owner];
  m.open = true;
  m.t = W.t;
  m.by = u.owner;
  zahal(W, m, 0);
  if (m.k !== 'kolos' && m.k !== 'past') prekazka(W, m);
  W.emit({ e: 'misto', id: m.id, k: m.k, x: m.x, z: m.z, r: m.r, owner: u.owner });
  if (m.k === 'sklad') odmena(W, m, u.owner, 150, 60);
  else if (m.k === 'kolos') {
    const l = VRAKY[p.faction],
      t = l[Math.floor(m.seed * l.length)],
      n = W.addUnit(t, u.owner, m.x, m.z);
    n.hp = n.hpMax * 0.6;
    W.recount();
    W.emit({ e: 'nalez', owner: u.owner, x: m.x, z: m.z, k: m.k, id: n.id, type: t });
  } else if (m.k === 'hnizdo') {
    const N = W.players.find((q) => q.neutral);
    if (!N) return;
    m.hlida = [W.addUnit('strazce', N.id, m.x, m.z + 2.1).id];
    for (let i = 0; i < 2 + Math.min(6, Math.floor(W.t / 110)); i++) {
      const a = i * 2.4 + m.seed * 6;
      m.hlida.push(W.addUnit('hejno', N.id, m.x + Math.cos(a) * 2, m.z + Math.sin(a) * 2).id);
    }
    for (const id of m.hlida) W.uvolni(W.get(id));
  } else if (m.k === 'vysilac') {
    const oko = (x, z, r, time) =>
      W.zones.push({ t: 'eye', id: W.nextId++, owner: u.owner, x, z, r, time, total: time });
    oko(m.x, m.z, 13, 1e6);
    for (const q of W.players)
      if (!q.neutral && q.alive && q.team !== p.team && W.map.starts[q.start])
        oko(W.map.starts[q.start].x, W.map.starts[q.start].z, 13, 25);
  } else if (m.k === 'zrcadlo') W.light.body.push({ x: m.x, z: m.z, r: 10 });
  else if (m.k === 'past') m.bum = W.t + 2.6;
}
/** Výbuch bez pána: zraní všechny, ke kraji méně. */
function vybuch(W, x, z, r, dmg) {
  const nikdo = { id: 0, owner: -1, x, z, kind: 'z' };
  W.near(x, z, r, (e) => {
    const d = Math.max(0, hyp(e.x - x, e.z - z) - (e.r || 0));
    if (d < r && !(e.kind === 'u' && e.def.air)) hurt(W, e, dmg * (1 - 0.6 * (d / r)), nikdo, { pure: 1 });
  });
}

/** Jednou za pár minut se něco stane: meteorit s rudou, výpadek zrcadel nebo prachová bouře. */
export function stepUdalosti(W) {
  const U = W.ud,
    L = W.light;
  if (U.akt) {
    const a = U.akt;
    if (a.k === 'meteor' && W.t >= a.t1) dopad(W, a);
    if (a.k === 'vypadek') L.vypadek.k = Math.min(1, (W.t - a.t0) / 1.5, Math.max(0, (a.t1 - W.t) / 2.5));
    if (W.t >= a.t1) {
      if (a.k === 'vypadek') L.vypadek = null;
      if (a.k === 'boure') W.boure = 0;
      U.akt = null;
      U.next = W.t + 150 + W.rand() * 110;
    }
    return;
  }
  if (W.t < U.next) return;
  const k = (U.last = vyber(W, UDALOSTI, L.lock === null ? U.last : 'vypadek')),
    a = (U.akt = { k, t0: W.t, t1: W.t + 1 });
  if (k === 'meteor') {
    const c = mistoDopadu(W);
    if (!c) return;
    Object.assign(a, c, { t1: W.t + METEOR_ZA });
  } else if (k === 'vypadek') {
    a.v = W.rand() < 0.5 ? 0 : 1;
    a.t1 = W.t + 26;
    L.vypadek = { v: a.v, k: 0 };
  } else {
    a.t1 = W.t + 38;
    W.boure = 1;
  }
  W.emit({ e: 'udalost', k, x: a.x, z: a.z, v: a.v, za: a.t1 - W.t });
}
/** Meteorit padá tam, kam to mají všichni podobně daleko, kde nikdo nestaví a kde krystaly nezaberou místo pro základnu. */
export function mistoDopadu(W) {
  const { w, h, flat } = W.map,
    S = W.players.filter((p) => p.alive && !p.neutral).map((p) => W.map.starts[p.start]);
  let best = null,
    bs = 1e9;
  for (let i = 0; i < 60; i++) {
    const x = 8 + W.rand() * (w - 16),
      z = 8 + W.rand() * (h - 16),
      c = W.nav.idx(x, z);
    if (!flat[c] || W.nav.isBlocked(c) || W.fog.veil[c]) continue;
    const D = S.map((s) => hyp(s.x - x, s.z - z));
    if (Math.min(...D) < 20) continue;
    let bl = 0;
    for (const b of W.builds) if (!b.dead && hyp(b.x - x, b.z - z) < 9) bl += 30;
    for (const b of W.map.bases) if (hyp(b.x - x, b.z - z) < 8) bl += 60;
    const s = Math.max(...D) - Math.min(...D) + bl;
    if (s < bs) {
      bs = s;
      best = { x: Math.floor(x) + 0.5, z: Math.floor(z) + 0.5 };
    }
  }
  return best;
}
function dopad(W, a) {
  vybuch(W, a.x, a.z, 3.4, 120);
  for (let i = 0; i < 5; i++) {
    const g = (i / 5) * TAU + 0.4,
      r = i === 4 ? 0 : 1.9,
      x = Math.floor(a.x + Math.cos(g) * r),
      z = Math.floor(a.z + Math.sin(g) * r),
      c = z * W.map.w + x;
    if (W.map.flat[c] && !W.nav.isBlocked(c)) W.emit({ e: 'lozisko', id: W.addTree(x + 0.5, z + 0.5, 420).id });
  }
  for (const u of W.units) if (!u.dead && !u.def.air && W.nav.isBlocked(W.nav.idx(u.x, u.z))) W.uvolni(u);
  W.emit({ e: 'dopad', x: a.x, z: a.z, r: 3.4 });
}

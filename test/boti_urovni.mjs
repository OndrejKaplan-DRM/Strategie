// Boti, kteří ve zkouškách hrají úrovně za hráče. Dovednost k: 0,35 začátečník (jeden rozkaz za čtrnáct vteřin), 1 klidný hráč.
// Ve střední a plné úrovni hraje za hráče počítačový soupeř: k < 1 Důstojník, k = 1 Velitel, k > 1 Stratég.
// Rozkazy dávají přes `dej`: bez prohlížeče je to command(), ve stránce (test/scen/uroven.mjs) stejná cesta jako od myši.
import { AI } from '../src/sim/ai.js';
import { command } from '../src/sim/commands.js';
import { findSpot } from '../src/sim/place.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { hyp } from '../src/core/math.js';
import { styl } from '../src/game/mise/urovne.js';

const moje = (W, f) => W.units.filter((u) => !u.dead && u.owner === 0 && (!f || f(u))),
  delnici = (W) => moje(W, (u) => u.def.worker),
  vojsko = (W) => moje(W, (u) => !u.def.worker && u.def.w),
  stavby = (W, typ) => W.builds.filter((b) => !b.dead && b.owner === 0 && (!typ || b.type === typ)),
  cizi = (W) => W.builds.filter((b) => !b.dead && b.owner > 0 && !W.players[b.owner].neutral),
  ids = (l) => l.map((u) => u.id);

/** Jeden Karbid postaví stavbu poblíž místa. */
function postav(W, me, R, dej, typ, x, z) {
  const c = BUILDINGS[typ].cost;
  if (me.J < c[0] || me.R < c[1] || W.missing(me, BUILDINGS[typ])) return false;
  const s = findSpot(W, me, typ, x, z, R, { min: 5, max: 14, want: 8 }),
    w = delnici(W).filter((u) => u.order.t === 'gather' || u.order.t === 'idle')[0];
  return !!s && !!w && dej([w.id], { t: 'build', type: typ, ...s });
}

/** Karbid k vraku, který chce úkol `id`. Počítačový hráč ho nechá být (script), jinak by ho hned poslal zpátky těžit. */
function kVraku(W, M, id, dej) {
  const m = M.spots.find((q) => q.id === id);
  if (!m) return false;
  const u = W.get(M.sberac) || delnici(W).sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z))[0];
  if (!u) return false;
  M.sberac = u.id;
  u.script = true;
  if (u.order.t !== 'move' && hyp(u.x - m.x, u.z - m.z) > 2.6) dej([u.id], { t: 'move', x: m.x, z: m.z });
  return true;
}

/** Vojsko, jaké napovídá zadání; přepínač --kordity ho vymění za samé základní stroje. */
const KORDITY = globalThis.process?.argv.includes('--kordity') ? { nytar: 1 } : null,
  SMES = KORDITY || { nytar: 0.3, topic: 0.2, beran: 0.28, houfnice: 0.17, magnet: 0.05 };
/** S přepínačem --civky si hráč ve druhé úrovni dojde i pro nepovinný vrak: osm strojů napřed, Karbid za nimi. */
const CIVKY = globalThis.process?.argv.includes('--civky');
function proCivky(W, M) {
  const m = M.spots.find((q) => q.id === 'civ'),
    dej = (l, c) => command(W, 0, l, c);
  if (!m) {
    for (const i of [M.sberac, ...(M.parta || [])]) if (W.get(i)) W.get(i).script = false;
    M.parta = M.sberac = null;
    return;
  }
  const volni = vojsko(W).filter((u) => !u.script);
  if (!M.parta && volni.length >= 16) {
    M.parta = ids(volni.slice(0, 8));
    for (const i of M.parta) W.get(i).script = true;
    dej(M.parta, { t: 'amove', x: m.x, z: m.z - 3 });
  }
  if (M.parta && !W.units.some((u) => !u.dead && u.owner === 1 && hyp(u.x - m.x, u.z - m.z) < 12))
    kVraku(W, M, 'civ', dej);
}
/**
 * Za hráče hraje stejný soupeř jako proti němu; zákazy úrovně si vyškrtne z plánu. Dovednost pod 1 je klidný člověk: rozhoduje se po dvou
 * vteřinách, dílny mu občas stojí a vyrazí až s pořádným vojskem.
 */
const pocitac =
  (zmeny = {}, jaky = '', smes = null) =>
  (W, me, M, R, k) => {
    const ai = new AI(W, me, k < 1 ? 1 : k > 1 ? 3 : 2);
    if (jaky) styl(ai, jaky);
    ai.plan = ai.plan.filter(([typ]) => !me.ban?.has(typ));
    ai.D = { ...ai.D, ...(k < 1 && { every: 40, prod: 0.6 }), ...zmeny };
    if (smes)
      ai.slozeni = (druhy) => {
        const n = druhy.reduce((a, t) => a + (smes[t] || 0), 0) || 1;
        return Object.fromEntries(druhy.map((t) => [t, (smes[t] || 0) / n]));
      };
    me.human = false; // soupeř ložiska zná, ale člověku hra dovolí stavět jen tam, kam se už podíval
    return () => {
      ai.step();
      if (CIVKY && W.tick % 40 === 0) proCivky(W, M);
    };
  };

export const BOTI_UROVNI = {
  // drží se zadání: do setmění se brání a teprve potom vyrazí
  stredni: pocitac({ first: 420, wave: 30 }, 'vyrovnany', SMES),
  // na dlouhou cestu nevyráží s hrstkou strojů: první útok odrazí doma
  plna: pocitac({ first: 420, wave: 45 }, 'hospodar', KORDITY),
  /** Začátečník: dělá věci po jedné a v pořadí úkolů, vojsko posílá najednou, až je ho dost. */
  zakladni: (W, me, M, R, k, dej = (l, c) => command(W, 0, l, c)) => {
    let dal = 10 / k; // napřed si přečte zadání
    return () => {
      if (W.t < dal) return;
      dal = W.t + 5 / k;
      const h = stavby(W, 'pec')[0],
        ws = delnici(W),
        a = vojsko(W);
      if (!h) return;
      const n = (t) => stavby(W, t).length,
        rozest = stavby(W).find((b) => !b.ready),
        nic = ws.filter((u) => u.order.t === 'idle'),
        t = W.treesNear(h.x, h.z, 12);
      // co dělá i začátečník hned: pošle nečinné k práci a vojsko na toho, kdo útočí
      if (nic.length)
        dej(
          ids(nic),
          rozest ? { t: 'repair', id: rozest.id } : { t: 'gather', id: t[((W.tick / 20) % t.length) | 0].id }
        );
      else if (rozest && !ws.some((u) => u.order.t === 'construct' || u.order.t === 'build'))
        dej([ws[0].id], { t: 'repair', id: rozest.id });
      const utok = W.units.find((u) => !u.dead && u.owner > 0 && hyp(u.x - h.x, u.z - h.z) < 21);
      if (utok) {
        dej(ids(a), { t: 'amove', x: utok.x, z: utok.z });
        return;
      }
      if (W.over && kVraku(W, M, 'jim', dej)) return;
      M.jde ||= a.length >= 20;
      if (M.jde && a.length < 4) M.jde = false;
      const c = cizi(W);
      if (M.jde && c.length) {
        const b = c.sort((p, q) => hyp(p.x - a[0].x, p.z - a[0].z) - hyp(q.x - a[0].x, q.z - a[0].z))[0],
          stoji = a.filter((u) => u.order.t === 'idle' || u.order.t === 'move');
        if (stoji.length) {
          dej(ids(stoji), { t: 'amove', x: b.x, z: b.z + 3 });
          return;
        }
      }
      // jeden rozkaz pro hospodářství
      const stavi = ws.some((u) => u.order.t === 'build') || rozest;
      if (!stavi && !n('kotelna')) postav(W, me, R, dej, 'kotelna', h.x, h.z);
      else if (!stavi && (!n('kovarna') || (k > 0.8 && n('kovarna') < 2 && me.J > 300)))
        postav(W, me, R, dej, 'kovarna', h.x + 5, h.z - 3);
      else if (!stavi && (n('kotelna') < 4 || me.supMax - me.supUsed < 4) && me.J >= 100)
        postav(W, me, R, dej, 'kotelna', h.x, h.z);
      else if (ws.length < 8 + 4 * k && !h.queue.length && (M.lich = !M.lich))
        dej([h.id], { t: 'train', type: 'kovar' });
      else
        for (const b of stavby(W, 'kovarna'))
          if (b.ready && b.queue.length < 2) {
            dej([b.id], { t: 'train', type: 'nytar' });
            dej([b.id], { t: 'train', type: 'nytar' });
            break;
          }
    };
  },
};

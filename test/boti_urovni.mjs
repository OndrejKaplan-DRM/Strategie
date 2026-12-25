// Boti, kteří ve zkouškách hrají úrovně za hráče. Dovednost k: 0,35 začátečník (jeden rozkaz za čtrnáct vteřin), 1 klidný hráč.
// Rozkazy dávají přes `dej`: bez prohlížeče je to command(), ve stránce (test/scen/uroven.mjs) stejná cesta jako od myši.
import { command } from '../src/sim/commands.js';
import { findSpot } from '../src/sim/place.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { hyp } from '../src/core/math.js';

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

export const BOTI_UROVNI = {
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

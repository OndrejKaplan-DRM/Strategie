// Nálezy příběhu v misi: leží na zemi, kdo z hráčových strojů přijde až k nim, ten je sebere, nese a odevzdá v základně nebo v laboratoři.
// Když nosič padne, nález zůstane ležet, kde padl. Stav je v misi jako prostá data, takže se uloží s pozicí.
import { hyp } from '../../core/math.js';
import { edgeDist } from '../../sim/cile.js';

const DOSAH = 1.5, // tak blízko musí stroj k nálezu přijít
  PREDANI = 1.8; // a takhle blízko k budově, kde ho odevzdá

/** Položí nález na mapu; kam = 'doma' (hlavní stavba), nebo 'lab' (vývojový blok). */
export function polozNalez(M, druh, x, z, kam = 'doma') {
  const n = { druh, x, z, kam, stav: 'lezi', kdo: 0 };
  (M.nalezy ||= []).push(n);
  return n;
}
export const nalez = (M, druh) => M.nalezy?.find((n) => n.druh === druh) || null;

/** Volá se každých pár kroků; vrátí události: { co: 'vzat' | 'upusten' | 'doma', n }. */
export function stepNalezy(M, W) {
  const ud = [];
  for (const n of M.nalezy || []) {
    if (n.stav === 'doma') continue;
    if (n.stav === 'nese') {
      const u = W.get(n.kdo);
      if (!u) {
        n.stav = 'lezi';
        n.kdo = 0;
        ud.push({ co: 'upusten', n });
        continue;
      }
      n.x = u.x;
      n.z = u.z;
      const cil = W.builds.some(
        (b) =>
          !b.dead &&
          b.ready &&
          b.owner === u.owner &&
          (n.kam === 'lab' ? b.def.lab : b.def.hq) &&
          edgeDist(u, b) < PREDANI
      );
      if (cil) {
        n.stav = 'doma';
        n.kdo = 0;
        ud.push({ co: 'doma', n });
      }
      continue;
    }
    let kdo = null,
      bd = DOSAH;
    W.near(n.x, n.z, DOSAH + 1, (e) => {
      if (e.kind !== 'u' || e.dead || e.def.air || !W.players[e.owner]?.human) return;
      const d = hyp(e.x - n.x, e.z - n.z) - e.r;
      if (d < bd) {
        bd = d;
        kdo = e;
      }
    });
    if (kdo) {
      n.stav = 'nese';
      n.kdo = kdo.id;
      ud.push({ co: 'vzat', n });
    }
  }
  return ud;
}

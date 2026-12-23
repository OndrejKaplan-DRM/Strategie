// Schopnosti jednotek: co stojí, kdy jsou připravené a co udělají se světem. Popisy a ceny jsou v data/units.js.
import { ABILITIES } from '../data/schopnosti.js';
import { hyp } from '../core/math.js';
import { foe, hurt } from './combat.js';
import { moveTo } from './pohyb.js';

export function abilityReady(W, u, id) {
  const a = ABILITIES[id];
  return u.en >= a.cost && (u.abilCd[id] || 0) <= W.t && u.mute <= 0 && u.stun <= 0 && !u.charm;
}
/** Vrací true, když je rozkaz vyřízen (nebo nejde provést). */
export function castAbility(W, u, o) {
  const a = ABILITIES[o.a],
    p = W.players[u.owner];
  if (u.casting) {
    u.casting -= 0.05;
    u.dvx = u.dvz = 0;
    if (u.casting <= 0) {
      u.casting = 0;
      return true;
    }
    return false;
  }
  if (!abilityReady(W, u, o.a)) return true;
  let x = o.x,
    z = o.z,
    t = null;
  if (a.cast === 'unit') {
    t = W.get(o.id);
    if (!t || !W.fog.sees(p.team, t)) return true;
    if (t.kind !== 'u' || t.def.tags.includes('obr')) {
      if (p.human) W.emit({ e: 'msg', owner: p.id, text: 'Na tenhle cíl to neplatí.' });
      return true;
    }
    x = t.x;
    z = t.z;
  }
  if (a.cast !== 'self' && hyp(x - u.x, z - u.z) > a.range + (t ? t.r : 0)) {
    moveTo(W, u, x, z, a.range * 0.95, t ? 'p' + W.nav.idx(x, z) : undefined);
    return false;
  }
  u.en -= a.cost;
  u.abilCd[o.a] = W.t + a.cd;
  u.casting = 0.35;
  u.atkT = W.t;
  u.dvx = u.dvz = 0;
  const ang = Math.atan2(x - u.x, z - u.z);
  if (a.cast !== 'self') u.face = ang;
  W.emit({ e: 'cast', a: o.a, id: u.id, x, z, ux: u.x, uz: u.z, tid: t ? t.id : 0, owner: u.owner });
  const sx = Math.sin(ang),
    sz = Math.cos(ang),
    zone = (q) => W.zones.push({ id: W.nextId++, owner: u.owner, src: u.id, total: q.time, ...q });
  switch (o.a) {
    case 'pritahnout': {
      const d = Math.max(0, hyp(x - u.x, z - u.z) - u.r - t.r - 0.2);
      t.push = { x: (-sx * d) / 0.4, z: (-sz * d) / 0.4, t: 0.4 };
      t.stun = Math.max(t.stun, 1.3);
      t.setup = 0;
      hurt(W, t, 8, u, {});
      break;
    }
    case 'vabeni':
      t.charm = { id: u.id, t: 4 };
      t.wind = 0;
      t.volley = null;
      t.navT = 0;
      break;
    case 'mlha':
      zone({ t: 'mist', x, z, r: a.r, time: 10 });
      W.fog.stealth();
      break;
    case 'ticho':
      zone({ t: 'silence', x, z, r: a.r, time: 4 });
      break;
    case 'souzvuk':
      W.near(u.x, u.z, a.r, (e) => {
        if (e.kind === 'u' && W.ally(u.owner, e.owner) && e.leskMax && hyp(e.x - u.x, e.z - u.z) < a.r + e.r) {
          e.lesk = Math.min(e.leskMax, e.lesk + 70);
          e.shineT = W.t;
        }
      });
      break;
    case 'zpev':
      W.near(u.x, u.z, a.r, (e) => {
        if (foe(W, u, e) && hyp(e.x - u.x, e.z - u.z) < a.r + e.r) {
          hurt(W, e, 48, u, { ranged: 1 });
          if (!e.dead && e.kind === 'u') e.slow = Math.max(e.slow, 5);
        }
      });
      break;
    case 'odpich':
      for (let i = 1; i <= 5; i++) {
        const s = 1 + i * 1.15,
          l = (i % 2 ? 1 : -1) * 0.5;
        const fx = u.x + sx * s + sz * l,
          fz = u.z + sz * s - sx * l;
        zone({ t: 'fire', x: fx, z: fz, r: 1.5, dps: 16, time: 9 + i * 0.3 });
        W.near(fx, fz, 1.5, (e) => {
          if (foe(W, u, e) && !(e.kind === 'u' && e.def.air) && hyp(e.x - fx, e.z - fz) < 1.5 + e.r)
            hurt(W, e, 14, u, {});
        });
      }
      break;
    case 'finale': {
      const d = Math.min(a.range, hyp(x - u.x, z - u.z));
      zone({
        t: 'finale',
        x0: u.x + sx * 1.5,
        z0: u.z + sz * 1.5,
        x1: u.x + sx * Math.max(3, d),
        z1: u.z + sz * Math.max(3, d),
        x: u.x,
        z: u.z,
        r: 1.35,
        dps: 95,
        time: 3,
      });
      u.casting = 3;
      break;
    }
  }
  return false;
}

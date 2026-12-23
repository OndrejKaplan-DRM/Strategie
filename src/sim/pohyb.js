// Pohyb jednotky k bodu: rychlost podle národa, výzkumu a zranění, cesta mapou nebo přímo, když je volno.
import { hyp } from '../core/math.js';

export function speedOf(W, u) {
  const p = W.players[u.owner],
    d = u.def;
  let s = u.zv ? d.speed * u.zv.k : d.speed;
  if (d.f === 'priliv') {
    s *= 1 + 0.14 * (u.lit ? 0 : 1 - W.light.at(u.x, u.z));
    if (!d.air && p.tech.has('proud')) s *= 1.15;
  }
  if (u.type === 'beran' && p.tech.has('pist')) s *= 1.15;
  if ((u.type === 'tenor' || u.type === 'fuga') && p.tech.has('kvinta')) s *= 1.15;
  if (u.slow > 0) s *= 0.55;
  else if (u.jed > 0) s *= 0.78;
  return s;
}
const rad = (u) => Math.min(u.r, 0.49);
const need = (u) => (u.r > 0.6 ? 2 : 1);

/** Pohyb k bodu. Vrací true, když je jednotka do vzdálenosti stop. */
export function moveTo(W, u, x, z, stop, key, goals) {
  const dx = x - u.x,
    dz = z - u.z,
    d = Math.sqrt(dx * dx + dz * dz);
  if (d <= stop) {
    u.dvx = u.dvz = 0;
    return true;
  }
  if (u.setup > 0) {
    u.setup -= 0.05 / 0.45;
    u.dvx = u.dvz = 0;
    if (u.setup > 0) return false;
    u.setup = 0;
  }
  let tx = x,
    tz = z;
  if (!u.def.air) {
    if (W.t >= u.navT) {
      u.navT = W.t + 0.22 + u.seed * 0.1;
      if (d < 18 && W.nav.los(u.x, u.z, x, z, rad(u))) {
        u.wx = x;
        u.wz = z;
      } else {
        const f = W.nav.field(key || 'p' + W.nav.idx(x, z), goals || (() => [safeGoal(W, u, x, z)]), need(u));
        const o = { x, z };
        if (W.nav.waypoint(u.x, u.z, rad(u), f, o)) {
          u.wx = o.x;
          u.wz = o.z;
        } else {
          u.wx = x;
          u.wz = z;
        }
      }
    }
    tx = u.wx;
    tz = u.wz;
    if (hyp(tx - u.x, tz - u.z) < 0.4) u.navT = 0;
  }
  const ex = tx - u.x,
    ez = tz - u.z,
    l = Math.sqrt(ex * ex + ez * ez) || 1,
    s = speedOf(W, u) * (u.def.air || d > 1.2 ? 1 : 0.75);
  u.dvx = (ex / l) * s;
  u.dvz = (ez / l) * s;
  return false;
}
function safeGoal(W, u, x, z) {
  const nav = W.nav,
    c = nav.comp[nav.idx(u.x, u.z)],
    i = nav.idx(x, z);
  if (nav.clear[i] && (c < 0 || nav.comp[i] === c)) return i;
  const f = nav.nearestFree(x, z, c);
  return f >= 0 ? f : i;
}

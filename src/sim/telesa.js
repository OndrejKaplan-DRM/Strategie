// Tělesa jednotek: setrvačnost, vytlačování ze sebe, obcházení stojících, zdi a okraj mapy.
import { clamp, hyp, turn } from '../core/math.js';

function setrvacnost(W, dt) {
  for (const u of W.units) {
    if (u.dead) continue;
    const air = u.def.air,
      k = Math.min(1, (air ? 3.2 : u.r > 0.6 ? 5 : 11) * dt);
    if (u.push) {
      u.vx = u.push.x;
      u.vz = u.push.z;
      u.push.t -= dt;
      if (u.push.t <= 0) u.push = null;
    } else {
      u.vx += (u.dvx - u.vx) * k;
      u.vz += (u.dvz - u.vz) * k;
    }
    const v = Math.sqrt(u.vx * u.vx + u.vz * u.vz);
    u.speed = v;
    if (v < 0.03) {
      u.vx = u.vz = 0;
      u.still += dt;
    } else {
      u.x += u.vx * dt;
      u.z += u.vz * dt;
      if (v > 0.3) u.still = 0;
    }
    if (W.t - u.atkT < 0.6) u.still = 0;
    if (v > 0.25 && !u.push && W.t - u.atkT > 0.35 && !(u.wind > 0))
      u.face = turn(u.face, Math.atan2(u.vx, u.vz), (u.r > 1 ? 2.6 : u.r > 0.6 ? 5 : 11) * dt);
  }
}
const jede = (u) => u.dvx * u.dvx + u.dvz * u.dvz > 0.05,
  tezi = (u) => u.order.t === 'gather';

/** Dvě tělesa přes sebe se rozestoupí podle hmotnosti. Kdo střílí nebo stojí zapřený, skoro neuhne. */
function rozestup(W, a, b, dx, dz, R, d2, moving, ga, gb, air) {
  const d = Math.sqrt(d2) || 0.01,
    ov = R - d,
    nx = dx / d,
    nz = dz / d;
  let ma = a.r * a.r,
    mb = b.r * b.r;
  if (a.setup > 0) ma *= 30;
  if (b.setup > 0) mb *= 30;
  // neškodná zvěř uhne každému, červ v noře nikomu
  if (a.zv) ma *= a.def.speed ? (a.def.w ? 1 : 0.12) : 60;
  if (b.zv) mb *= b.def.speed ? (b.def.w ? 1 : 0.12) : 60;
  if (a.owner === b.owner) {
    // těžící dělník uhne každému a jedoucí jednotka odsune stojící
    if (ga !== gb) {
      if (ga) mb *= 0.15;
      else ma *= 0.15;
    }
    const bm = jede(b);
    if (moving && !bm) mb *= 0.7;
    else if (bm && !moving) ma *= 0.7;
  }
  if (a.wind > 0 || W.t - a.atkT < 0.5) ma *= 4;
  if (b.wind > 0 || W.t - b.atkT < 0.5) mb *= 4;
  const s = Math.min(ov, 0.22) * (air ? 0.25 : 0.55),
    t = ma + mb;
  a.x -= nx * s * (mb / t);
  a.z -= nz * s * (mb / t);
  b.x += nx * s * (ma / t);
  b.z += nz * s * (ma / t);
}
/** Kdo má před sebou stojící jednotku, uhne na jednu stranu a chvíli se jí drží. */
function obejdi(W, a, dx, dz, d2, dt) {
  const sp = Math.sqrt(a.dvx * a.dvx + a.dvz * a.dvz),
    fx = a.dvx / sp,
    fz = a.dvz / sp,
    dot = fx * dx + fz * dz;
  if (dot <= 0.25 * Math.sqrt(d2)) return;
  if (W.t > a.sideT) {
    a.side = fx * dz - fz * dx > 0 ? 1 : -1;
    a.sideT = W.t + 0.45;
  }
  const s = sp * 0.62 * dt;
  a.x += fz * a.side * s;
  a.z += -fx * a.side * s;
}
function odtlacovani(W, dt) {
  const H = W.hash,
    bw = W.bw,
    bh = W.bh;
  for (const a of W.units) {
    if (a.dead) continue;
    const air = !!a.def.air,
      ga = tezi(a) && a.gs !== 9,
      moving = jede(a),
      cx = clamp((a.x / 4) | 0, 0, bw - 1),
      cz = clamp((a.z / 4) | 0, 0, bh - 1);
    for (let j = Math.max(0, cz - 1); j <= Math.min(bh - 1, cz + 1); j++)
      for (let i = Math.max(0, cx - 1); i <= Math.min(bw - 1, cx + 1); i++)
        for (const b of H[j * bw + i]) {
          if (b === a || b.dead || b.kind !== 'u' || !!b.def.air !== air) continue;
          const gb = tezi(b);
          if (ga && gb) continue;
          const dx = b.x - a.x,
            dz = b.z - a.z,
            R = (a.r + b.r) * (air ? 0.9 : 0.96),
            d2 = dx * dx + dz * dz;
          if (d2 < R * R) {
            if (b.id < a.id) continue; // dvojici řešíme jednou
            rozestup(W, a, b, dx, dz, R, d2, moving, ga, gb, air);
          }
          if (!air && moving && !ga && b.speed < 0.6 && d2 < (R + 0.55) * (R + 0.55)) obejdi(W, a, dx, dz, d2, dt);
        }
  }
}
/** Vytlačí jednotku z jednoho plného pole. */
function zPole(nav, u, i, j, r) {
  const nx = clamp(u.x, i, i + 1),
    nz = clamp(u.z, j, j + 1),
    dx = u.x - nx,
    dz = u.z - nz,
    d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return;
  if (d2 >= 1e-6) {
    const d = Math.sqrt(d2);
    u.x = nx + (dx / d) * r;
    u.z = nz + (dz / d) * r;
    return;
  }
  // střed je uvnitř překážky: kousek k nejbližšímu volnému místu
  const f = nav.nearestFree(u.x, u.z);
  if (f < 0) return;
  const fx = (f % nav.w) + 0.5,
    fz = ((f / nav.w) | 0) + 0.5,
    l = hyp(fx - u.x, fz - u.z) || 1;
  u.x += ((fx - u.x) / l) * 0.3;
  u.z += ((fz - u.z) / l) * 0.3;
}
function zdi(W) {
  const { nav, map } = W,
    mw = map.w,
    mh = map.h;
  for (const u of W.units) {
    if (u.dead) continue;
    if (u.def.air) {
      u.x = clamp(u.x, 1.5, mw - 1.5);
      u.z = clamp(u.z, 1.5, mh - 1.5);
      continue;
    }
    // u zdi se velká jednotka přitiskne, aby prošla každou uličkou, kterou jí cesta nabídne
    const cx = u.x | 0,
      cz = u.z | 0,
      r = u.r > 0.6 && nav.clear[cz * mw + cx] > 1 ? 0.7 : Math.min(u.r, 0.45);
    for (let pass = 0; pass < 2; pass++)
      for (let j = Math.max(0, cz - 1); j <= Math.min(mh - 1, cz + 1); j++)
        for (let i = Math.max(0, cx - 1); i <= Math.min(mw - 1, cx + 1); i++)
          if (!nav.clear[j * mw + i]) zPole(nav, u, i, j, r);
    u.x = clamp(u.x, 1, mw - 1);
    u.z = clamp(u.z, 1, mh - 1);
  }
}
export function telesa(W, dt) {
  setrvacnost(W, dt);
  odtlacovani(W, dt);
  zdi(W);
}

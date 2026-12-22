// Boj: výběr cílů, zbraně, střely, plošné efekty, schopnosti, poškození.
import { ABILITIES } from '../data/units.js';
import { clamp, hyp, turn, wrapA } from '../core/math.js';
import { moveTo } from './units.js';

/** Vzdálenost okrajů. Stavby se počítají jako čtverce. */
export function edgeDist(a, b) {
  if (b.kind !== 'u') {
    const h = b.size / 2,
      dx = Math.max(0, Math.abs(a.x - b.x) - h),
      dz = Math.max(0, Math.abs(a.z - b.z) - h);
    return Math.max(0, Math.sqrt(dx * dx + dz * dz) - (a.kind === 'u' ? a.r : a.r));
  }
  return Math.max(0, hyp(a.x - b.x, a.z - b.z) - b.r - a.r);
}
export function weaponRange(W, e) {
  const w = e.def.w;
  if (!w) return 0;
  let r = w.range;
  const t = W.players[e.owner].tech;
  if (e.type === 'nytar' && t.has('hlaven')) r += 1.5;
  if (e.type === 'sopran' && t.has('tah')) r += 1.5;
  if (e.type === 'kanon' && t.has('tah')) r += 2;
  return r;
}
export function canHit(a, t) {
  const w = a.def.w;
  if (!w || t.dead || t.kind === 't' || t.kind === 'w') return false;
  if (t.kind === 'u' && t.def.air) return !!w.air;
  return !w.jenVzduch;
}
export function targetable(W, a, t) {
  return (
    !t.posledni && !W.ally(a.owner, t.owner) && t.owner >= 0 && canHit(a, t) && W.fog.sees(W.players[a.owner].team, t)
  );
}

export function acquire(W, u, range, cur) {
  const w = u.def.w;
  let best = null,
    bs = 1e9;
  const team = W.players[u.owner].team;
  W.near(u.x, u.z, range + u.r, (e) => {
    if (e.owner === u.owner || e.owner < 0 || e.inv || !canHit(u, e) || W.ally(u.owner, e.owner)) return;
    const d = edgeDist(u, e);
    if (d > range) return;
    if (w.min && d < w.min) return;
    let s = d;
    if (e.kind === 'b') s += e.def.tower && e.ready ? 0.8 : 8;
    else {
      if (e.def.worker) s += 1.6;
      else if (!e.def.w) s += u.r < 0.7 ? 0.2 : 0.8;
      s -= 1.4 * (1 - e.hp / e.hpMax);
      if (e.tgt === u.id) s -= 0.8;
      if (e.charm || e.def.support) s += 0.5;
    }
    if (w.bonus)
      for (const k in w.bonus)
        if (e.def.tags.includes(k)) {
          s -= 1.3;
          break;
        }
    if (cur && e === cur) s -= 1.2;
    if (s < bs && W.fog.sees(team, e)) {
      bs = s;
      best = e;
    }
  });
  return best;
}

/** Dojde na dostřel a útočí. stay = nehýbat se. */
export function engage(W, u, t, stay) {
  const w = u.def.w,
    d = edgeDist(u, t),
    range = weaponRange(W, u),
    dt = 0.05;
  if (u.def.charge && !stay) {
    const c = u.def.charge;
    if (
      W.t > u.chargeCd &&
      d > c.min &&
      d < c.max &&
      !t.def.air &&
      W.nav.los(u.x, u.z, t.x, t.z, 0.4) &&
      t.kind === 'u'
    ) {
      u.charging = { id: t.id, t: 1.2 };
      u.chargeCd = W.t + c.cd * (W.players[u.owner].tech.has('pist') ? 0.5 : 1);
      W.emit({ e: 'charge', id: u.id, x: u.x, z: u.z });
    }
  }
  if (u.charging) {
    const c = u.def.charge,
      g = W.get(u.charging.id);
    u.charging.t -= dt;
    if (!g || u.charging.t <= 0) u.charging = null;
    else if (edgeDist(u, g) < 0.45) {
      const a = Math.atan2(g.x - u.x, g.z - u.z),
        k = g.def.tags && g.def.tags.includes('obr') ? 0 : g.r > 0.7 ? 0.5 : 1;
      hurt(W, g, dmgOf(W, u, g, w.dmg), u, {});
      if (!g.dead && g.kind === 'u' && k) {
        g.stun = Math.max(g.stun, c.stun * k);
        g.push = { x: Math.sin(a) * c.push * 6 * k, z: Math.cos(a) * c.push * 6 * k, t: 0.16 };
      }
      u.cd = w.cd;
      u.charging = null;
      u.atkT = W.t;
      W.emit({ e: 'ram', id: u.id, x: g.x, z: g.z, tid: g.id });
      return;
    } else {
      const l = hyp(g.x - u.x, g.z - u.z) || 1;
      u.dvx = ((g.x - u.x) / l) * c.speed;
      u.dvz = ((g.z - u.z) / l) * c.speed;
      u.vx = u.dvx;
      u.vz = u.dvz;
      return;
    }
  }
  if (d > range + 0.02 || (w.kind === 'bomb' && d > range)) {
    if (stay) return;
    const team = W.players[u.owner].team;
    if (t.kind === 'b') {
      const cx = clamp(u.x, t.cx, t.cx + t.size),
        cz = clamp(u.z, t.cz, t.cz + t.size);
      if (u.def.air) moveTo(W, u, w.kind === 'bomb' ? t.x : cx, w.kind === 'bomb' ? t.z : cz, 0.1);
      else moveTo(W, u, cx, cz, 0.05, 'e' + t.id, () => W.nav.ringCells(t.cx, t.cz, t.size, t.size));
    } else moveTo(W, u, t.x, t.z, 0.1, 'p' + W.nav.idx(t.x, t.z));
    void team;
    return;
  }
  if (w.min && d < w.min) {
    if (!stay && t.kind === 'u' && u.order.t !== 'hold' && !u.def.setup) {
      const l = hyp(u.x - t.x, u.z - t.z) || 1;
      moveTo(W, u, u.x + ((u.x - t.x) / l) * 3, u.z + ((u.z - t.z) / l) * 3, 0.1);
    } else u.dvx = u.dvz = 0;
    u.tgt = 0;
    return;
  }
  // letci střílejí za letu a krouží
  if (u.def.strafe && !stay) {
    const a = Math.atan2(u.x - t.x, u.z - t.z) + (u.seed > 0.5 ? 0.55 : -0.55),
      R = range * 0.72 + t.r,
      gx = t.x + Math.sin(a) * R,
      gz = t.z + Math.cos(a) * R,
      l = hyp(gx - u.x, gz - u.z) || 1;
    u.dvx = ((gx - u.x) / l) * u.def.speed * 0.62;
    u.dvz = ((gz - u.z) / l) * u.def.speed * 0.62;
  } else if (w.kind === 'bomb') {
    const l = hyp(t.x - u.x, t.z - u.z);
    if (l > 0.3) {
      u.dvx = ((t.x - u.x) / l) * u.def.speed * 0.5;
      u.dvz = ((t.z - u.z) / l) * u.def.speed * 0.5;
    } else u.dvx = u.dvz = 0;
  } else u.dvx = u.dvz = 0;
  const a = Math.atan2(t.x - u.x, t.z - u.z),
    tr = u.r > 1 ? 3 : u.r > 0.6 ? 5.5 : 14;
  if (!u.def.strafe) u.face = turn(u.face, a, tr * dt);
  if (!u.def.strafe && Math.abs(wrapA(a - u.face)) > 0.45 && w.kind !== 'multi') return;
  if (u.def.setup && u.setup < 1) {
    u.setup = Math.min(1, u.setup + dt / u.def.setup);
    return;
  }
  if (u.cd > 0) return;
  u.atkT = W.t;
  u.windTgt = t.id;
  W.emit({ e: 'atk', id: u.id, tid: t.id, x: u.x, z: u.z, type: u.type, w: w.kind });
  if (w.wind > 0) u.wind = w.wind;
  else strike(W, u, t);
}

export function dmgOf(W, a, t, base) {
  const w = a.def.w;
  let d = base * (1 + 0.12 * W.players[a.owner].up.dmg);
  if (w && w.bonus)
    for (const k in w.bonus) if (t.def.tags.includes(k)) d += w.bonus[k] * (1 + 0.12 * W.players[a.owner].up.dmg);
  return d;
}

/** Zásah po náprahu. */
export function strike(W, u, t) {
  const w = u.def.w,
    D = (e, b = w.dmg) => dmgOf(W, u, e, b);
  u.cd = w.cd * (1 - (w.wind || 0) / w.cd);
  u.atkT = W.t;
  if (!t || t.dead) {
    u.cd = 0.1;
    return;
  }
  const a = Math.atan2(t.x - u.x, t.z - u.z),
    sx = Math.sin(a),
    sz = Math.cos(a);
  switch (w.kind) {
    case 'melee':
      if (edgeDist(u, t) > w.range + 1.1) {
        u.cd = 0.15;
        return;
      }
      hurt(W, t, D(t), u, {});
      W.emit({ e: 'hit', id: u.id, tid: t.id, x: t.x - sx * t.r * 0.7, z: t.z - sz * t.r * 0.7, type: u.type });
      if (w.splash)
        W.near(t.x, t.z, w.splash, (e) => {
          if (e !== t && foe(W, u, e) && e.kind === 'u' && !e.def.air && hyp(e.x - t.x, e.z - t.z) < w.splash + e.r)
            hurt(W, e, D(e) * 0.5, u, {});
        });
      break;
    case 'cone': {
      W.near(u.x, u.z, w.len + u.r, (e) => {
        if (!foe(W, u, e) || (e.kind === 'u' && e.def.air)) return;
        const dd = edgeDist(u, e);
        if (dd > w.len) return;
        const da = Math.abs(wrapA(Math.atan2(e.x - u.x, e.z - u.z) - a));
        if (da < w.arc + Math.atan2(e.r, hyp(e.x - u.x, e.z - u.z) + 0.01)) hurt(W, e, D(e), u, { fire: 1 });
      });
      W.emit({ e: 'flame', id: u.id, x: u.x, z: u.z, a, len: w.len });
      break;
    }
    case 'line': {
      const L = w.len + u.r;
      lineHit(W, u, u.x, u.z, sx, sz, L, w.width, (e) => hurt(W, e, D(e), u, {}));
      W.emit({ e: 'slash', id: u.id, x: u.x, z: u.z, a, len: L });
      const dd = hyp(t.x - u.x, t.z - u.z) + t.r + u.r + 0.4;
      if (t.kind === 'u' && dd < 4.2 && W.nav.los(u.x, u.z, u.x + sx * dd, u.z + sz * dd, 0.3) && u.order.t !== 'hold')
        u.push = { x: (sx * dd) / 0.2, z: (sz * dd) / 0.2, t: 0.2 };
      break;
    }
    case 'canon':
      u.volley = { n: 0, t: 0, sx, sz };
      break;
    case 'beam': {
      hurt(W, t, D(t), u, { ranged: 1 });
      let r = 0;
      if (w.refract) {
        let b = null,
          bd = 3.2;
        W.near(t.x, t.z, 3.2, (e) => {
          if (e === t || !foe(W, u, e) || !canHit(u, e) || !W.fog.sees(W.players[u.owner].team, e)) return;
          const d = hyp(e.x - t.x, e.z - t.z) - e.r;
          if (d < bd) {
            bd = d;
            b = e;
          }
        });
        if (b) {
          hurt(W, b, D(b) * w.refract, u, { ranged: 1 });
          r = b.id;
        }
      }
      W.emit({ e: 'beam', id: u.id, tid: t.id, rid: r, type: u.type });
      break;
    }
    case 'multi': {
      const R = weaponRange(W, u),
        l = [t];
      W.near(u.x, u.z, R + u.r, (e) => {
        if (e !== t && foe(W, u, e) && canHit(u, e) && edgeDist(u, e) <= R && W.fog.sees(W.players[u.owner].team, e))
          l.push(e);
      });
      l.sort((p, q) =>
        p === t ? -1 : q === t ? 1 : (p.kind === 'b' ? 9 : 0) + p.hp * 0.01 - (q.kind === 'b' ? 9 : 0) - q.hp * 0.01
      );
      const hit = l.slice(0, w.targets);
      for (const e of hit) hurt(W, e, D(e), u, { ranged: 1 });
      W.emit({ e: 'multi', id: u.id, ids: hit.map((e) => e.id), type: u.type });
      break;
    }
    case 'ramp':
      hurt(W, t, D(t, w.dmg + (w.max - w.dmg) * u.ramp), u, { ranged: 1 });
      W.emit({ e: 'ramp', id: u.id, tid: t.id, k: u.ramp });
      break;
    default:
      shoot(W, u, t, w);
  }
}
const foe = (W, u, e) => e.owner >= 0 && !e.dead && !W.ally(u.owner, e.owner);
function lineHit(W, u, x, z, sx, sz, L, width, fn) {
  W.near(x + sx * L * 0.5, z + sz * L * 0.5, L * 0.5 + 1, (e) => {
    if (!foe(W, u, e) || (e.kind === 'u' && e.def.air)) return;
    const rx = e.x - x,
      rz = e.z - z,
      f = rx * sx + rz * sz,
      s = Math.abs(rx * sz - rz * sx);
    if (f > -e.r && f < L + e.r && s < width + e.r) fn(e);
  });
}
function shoot(W, u, t, w) {
  const d = hyp(t.x - u.x, t.z - u.z),
    arty = w.kind === 'arty',
    // Molot: velká ráže, malá přesnost. Dálkoměr rozptyl půlí.
    kl = W.players[u.owner].tech.has('dalkomer') ? 0.5 : 1;
  // dělostřelectvo míří tam, kde cíl bude, ale jen zčásti
  const lead = arty && t.kind === 'u' ? Math.min(0.55, (d / w.speed) * 0.5) : 0;
  let tx = t.x + (t.vx || 0) * lead,
    tz = t.z + (t.vz || 0) * lead;
  const vedle = !!w.mine && W.rand() < w.mine * kl;
  if (vedle || w.rozptyl) {
    const a = W.rand() * 6.2832,
      r = vedle ? t.r + 0.5 + W.rand() * 0.9 : w.rozptyl * kl * Math.min(1, d / w.range) * Math.sqrt(W.rand());
    tx += Math.cos(a) * r;
    tz += Math.sin(a) * r;
  }
  const dur = w.kind === 'bomb' ? 0.55 : Math.max(0.05, d / w.speed);
  const s = {
    id: W.nextId++,
    proj: w.proj,
    owner: u.owner,
    src: u.id,
    srcType: u.type,
    srcAir: !!u.def.air,
    x: u.x,
    z: u.z,
    x0: u.x,
    z0: u.z,
    tx,
    tz,
    tid: arty || vedle || w.kind === 'bomb' ? 0 : t.id,
    vedle,
    tAir: !!(t.def && t.def.air),
    t: 0,
    dur,
    w,
    ent: u,
    hitR: w.splash || 0,
    face: u.face,
    th: t.kind === 'b' ? t.def.h * 0.5 : 0.5,
  };
  if (w.kind === 'bomb') {
    s.tx += u.x - t.x;
    s.tz += u.z - t.z;
  }
  W.shots.push(s);
  W.emit({ e: 'shot', s });
}
/** Srazí poškození pancířem, štíty a leskem. */
export function hurt(W, t, dmg, src, o = {}) {
  if (t.dead || dmg <= 0 || t.inv || t.posledni) return;
  const p = W.players[t.owner];
  let d = dmg;
  if (
    o.ranged &&
    src &&
    src.kind === 'u' &&
    !src.def.air &&
    t.kind === 'u' &&
    !t.def.air &&
    W.level(src.x, src.z) < W.level(t.x, t.z)
  )
    d *= 0.75;
  if (o.ranged && t.kind === 'u' && p.F.id === 'priliv' && !t.def.air) {
    for (const g of W.units)
      if (
        g.type === 'zelva' &&
        !g.dead &&
        g !== t &&
        g.owner === t.owner &&
        hyp(g.x - t.x, g.z - t.z) < g.def.guard.range
      ) {
        d *= 1 - g.def.guard.cut;
        break;
      }
  }
  if (!o.pure) d = Math.max(0.5, d - (t.def.armor || 0) - (t.kind === 'u' ? p.up.armor : 0));
  if (t.lesk > 0) {
    const a = Math.min(t.lesk, d);
    t.lesk -= a;
    d -= a;
    if (a > 0) t.leskT = W.t;
  }
  t.hp -= d;
  t.hurtT = W.t;
  t.hitBy = src ? src.id : 0;
  if (W.t - p.alertT > 9 && src && src.owner !== t.owner) {
    p.alertT = W.t;
    W.emit({ e: 'alert', owner: t.owner, x: t.x, z: t.z, kind: t.kind, worker: !!t.def.worker });
  }
  if (p.ai) p.ai.onHurt(t, src);
  // Benthos: konotoxin ochromí, anaerobní metabolismus nechá tělo chvíli bojovat i po smrtelném zásahu
  if (
    src &&
    t.kind === 'u' &&
    src.kind === 'u' &&
    src.def.jed &&
    src.owner >= 0 &&
    W.players[src.owner].tech.has('jed')
  )
    t.jed = 2.5;
  if (t.hp > 0) return;
  if (t.kind === 'u' && t.def.tags.includes('tvor') && !t.def.worker && !t.def.air && p.tech.has('anaer')) {
    t.hp = 1;
    t.posledni = W.t + ANAER;
    t.vrah = src ? src.id : 0;
    W.emit({ e: 'anaer', id: t.id, x: t.x, z: t.z });
  } else W.kill(t, src);
}
const ANAER = 1.2;

export function stepCombat(W, dt) {
  // Příliv se hojí, Chór lesk, přebíjení
  for (const u of W.units) {
    if (u.dead) continue;
    if (u.posledni && W.t >= u.posledni) {
      W.kill(u, W.ents.get(u.vrah) || null);
      continue;
    }
    if (u.jed > 0) u.jed -= dt;
    if (u.cd > 0) u.cd -= u.jed > 0 ? dt * 0.78 : dt;
    if (W.tick % 4 === u.id % 4) {
      const f = u.def.f;
      let l = W.light.at(u.x, u.z);
      if (f === 'priliv') {
        u.lit = l < 0.5 && W.litBy(u.x, u.z, W.players[u.owner].team);
        if (u.lit) l = 1;
      }
      const so = f === 'priliv' && W.players[u.owner].tech.has('solna');
      if (f === 'priliv' && u.hp < u.hpMax && W.t - u.hurtT > (so ? 1.2 : 2.5) && !u.posledni) {
        const k = l < 0.4 ? (so ? 2 : 1) : so ? 0.5 : 0;
        if (k) u.hp = Math.min(u.hpMax, u.hp + k * dt * 4 * (1.6 + u.hpMax * 0.012));
      } else if (f === 'chor' && u.lesk < u.leskMax) {
        const calm = W.t - u.hurtT;
        if (calm > 2.5 && (l > 0.5 || W.inBeacon(u)))
          u.lesk = Math.min(u.leskMax, u.lesk + dt * 4 * (6 + u.leskMax * 0.05));
      }
      if (f === 'hut' && u.hp < u.hpMax && W.t - u.hurtT > 3 && W.players[u.owner].tech.has('dilna'))
        u.hp = Math.min(u.hpMax, u.hp + dt * 4 * (1.5 + u.hpMax * 0.009));
      if (u.def.aura && W.tick % 20 === u.id % 20) {
        const a = u.def.aura;
        W.near(u.x, u.z, a.range, (e) => {
          if (
            e.owner === u.owner &&
            e !== u &&
            e.kind === 'u' &&
            e.hp < e.hpMax &&
            e.def.tags.includes('stroj') &&
            hyp(e.x - u.x, e.z - u.z) < a.range + e.r
          ) {
            e.hp = Math.min(e.hpMax, e.hp + a.repair);
            e.fixT = W.t;
          }
        });
        for (const w of W.wrecks)
          if (w.J > 0 && hyp(w.x - u.x, w.z - u.z) < u.def.scrap) {
            const g = Math.min(w.J, 4);
            w.J -= g;
            const p = W.players[u.owner];
            p.J += g;
            p.stat.J += g;
            W.emit({ e: 'scrap', id: u.id, x: w.x, z: w.z });
          }
      }
    }
    if (u.wind > 0 && u.stun <= 0) {
      u.wind -= dt;
      if (u.wind <= 0) {
        u.wind = 0;
        if (u.mute <= 0) strike(W, u, W.get(u.windTgt));
      }
    }
    if (u.volley) {
      const v = u.volley,
        w = u.def.w;
      v.t -= dt;
      if (v.t <= 0) {
        const L = weaponRange(W, u) + u.r + 0.6;
        lineHit(W, u, u.x, u.z, v.sx, v.sz, L, w.width, (e) =>
          hurt(W, e, dmgOf(W, u, e, w.dmg + w.step * v.n), u, { ranged: 1 })
        );
        W.emit({ e: 'canon', id: u.id, x: u.x, z: u.z, sx: v.sx, sz: v.sz, len: L, n: v.n });
        if (v.n === w.voices - 1 && W.players[u.owner].tech.has('imploze')) imploze(W, u, v, L);
        u.atkT = W.t;
        v.n++;
        v.t = 0.3;
        if (v.n >= w.voices) {
          u.volley = null;
        }
      }
    }
  }
  // střely
  let live = false;
  for (const s of W.shots) {
    s.t += dt;
    const k = Math.min(1, s.t / s.dur);
    if (s.tid) {
      const t = W.get(s.tid);
      if (t) {
        s.tx = t.x;
        s.tz = t.z;
      }
    }
    s.x = s.x0 + (s.tx - s.x0) * k;
    s.z = s.z0 + (s.tz - s.z0) * k;
    if (k < 1) {
      live = true;
      continue;
    }
    s.done = true;
    land(W, s);
  }
  if (W.shots.length && (!live || W.tick % 10 === 0)) W.shots = W.shots.filter((s) => !s.done);
  else if (W.shots.some((s) => s.done)) W.shots = W.shots.filter((s) => !s.done);
  // zóny
  for (const z of W.zones) {
    z.time -= dt;
    if (z.time <= 0) {
      z.done = true;
      continue;
    }
    if (z.t === 'fire' && W.tick % 5 === 0)
      W.near(z.x, z.z, z.r, (e) => {
        if (foe(W, z, e) && !(e.kind === 'u' && e.def.air) && edgeDist({ x: z.x, z: z.z, r: 0, kind: 'z' }, e) < z.r)
          hurt(W, e, z.dps * 0.25 + 0.25 * (e.def.armor || 0), W.ents.get(z.src) || z, { fire: 1 });
      });
    if (z.t === 'silence')
      W.near(z.x, z.z, z.r, (e) => {
        // tvorové Benthosu mají nervové uzly v každém údu: nulové pole je vyřadí jen na polovinu doby
        if (e.kind === 'u' && e.def.tags.includes('tvor') && z.time < z.total / 2) return;
        if (foe(W, z, e) && hyp(e.x - z.x, e.z - z.z) < z.r + e.r * 0.5) {
          e.mute = 0.15;
          e.wind = 0;
        }
      });
    if (z.t === 'finale') {
      const k = 1 - z.time / z.total;
      z.x = z.x0 + (z.x1 - z.x0) * k;
      z.z = z.z0 + (z.z1 - z.z0) * k;
      const s = W.get(z.src);
      if (!s || s.mute > 0) {
        z.done = true;
        continue;
      }
      s.dvx = s.dvz = 0;
      s.vx *= 0.8;
      s.vz *= 0.8;
      s.atkT = W.t;
      if (W.tick % 3 === 0)
        W.near(z.x, z.z, z.r, (e) => {
          if (foe(W, z, e) && !(e.kind === 'u' && e.def.air) && edgeDist({ x: z.x, z: z.z, r: 0, kind: 'z' }, e) < z.r)
            hurt(W, e, z.dps * 0.15, s, { pure: 1 });
        });
    }
  }
  if (W.zones.some((z) => z.done)) W.zones = W.zones.filter((z) => !z.done);
}
/** Poslední pulz se na konci zhroutí do sebe: stáhne lehké jednotky k sobě a zraní je. */
function imploze(W, u, v, L) {
  let c = null,
    bd = 1e9;
  lineHit(W, u, u.x, u.z, v.sx, v.sz, L, u.def.w.width + 0.4, (e) => {
    const d = Math.abs(hyp(e.x - u.x, e.z - u.z) - L * 0.75);
    if (d < bd) {
      bd = d;
      c = e;
    }
  });
  if (!c) return;
  const x = c.x,
    z = c.z;
  W.near(x, z, 2.3, (e) => {
    if (!foe(W, u, e) || (e.kind === 'u' && e.def.air)) return;
    const d = hyp(e.x - x, e.z - z);
    if (d > 2.3 + e.r) return;
    hurt(W, e, dmgOf(W, u, e, 22), u, { ranged: 1 });
    if (e.kind === 'u' && !e.dead && !e.def.tags.includes('obr') && d > 0.3) {
      const k = Math.min(0.7, d * 0.4) / 0.2;
      e.push = { x: ((x - e.x) / d) * k, z: ((z - e.z) / d) * k, t: 0.2 };
    }
  });
  W.emit({ e: 'imploze', x, z, r: 2.3 });
}
function land(W, s) {
  const w = s.w,
    src = W.ents.get(s.src) || s.ent,
    T = W.players[s.owner].tech;
  const D = (e) => dmgOf(W, src, e, w.dmg);
  if (w.splash) {
    const R = w.splash * (T.has('trist') && src.type === 'houfnice' ? src.def.trist : 1);
    W.near(s.tx, s.tz, R, (e) => {
      if (!foe(W, s, e)) return;
      const isAir = e.kind === 'u' && !!e.def.air;
      if (isAir && !w.air) return;
      if (w.proj === 'kapka' && isAir !== s.tAir) return;
      const d = Math.max(
        0,
        e.kind === 'b' ? edgeDist({ x: s.tx, z: s.tz, r: 0, kind: 'z' }, e) : hyp(e.x - s.tx, e.z - s.tz) - e.r
      );
      if (d > R) return;
      hurt(W, e, D(e) * (d < R * 0.4 ? 1 : 0.55) * (1 - (e.def.tlak || 0)), src, { ranged: 1 });
      if (w.slow && e.kind === 'u' && !e.dead) e.slow = Math.max(e.slow, w.slow);
    });
    if (w.burn)
      W.zones.push({
        t: 'fire',
        x: s.tx,
        z: s.tz,
        r: w.burn.r,
        dps: w.burn.dps,
        time: w.burn.t,
        total: w.burn.t,
        owner: s.owner,
        src: s.src,
        id: W.nextId++,
      });
  } else {
    let t = W.get(s.tid);
    // rána vedle může trefit někoho jiného
    if (s.vedle)
      W.near(s.tx, s.tz, 0.5, (e) => {
        if (
          !t &&
          foe(W, s, e) &&
          !(e.kind === 'u' && !!e.def.air !== s.tAir) &&
          hyp(e.x - s.tx, e.z - s.tz) < 0.35 + e.r
        )
          t = e;
      });
    if (t) hurt(W, t, D(t), src, { ranged: 1 });
    if (src.def.trist && T.has('trist'))
      W.near(s.tx, s.tz, src.def.trist, (e) => {
        if (
          e !== t &&
          foe(W, s, e) &&
          e.kind === 'u' &&
          !!e.def.air === s.tAir &&
          hyp(e.x - s.tx, e.z - s.tz) < src.def.trist + e.r
        )
          hurt(W, e, D(e) * 0.4, src, { ranged: 1 });
      });
  }
  W.emit({ e: 'land', proj: s.proj, x: s.tx, z: s.tz, air: s.tAir, r: w.splash || 0, tid: s.tid, owner: s.owner });
}

export function stepTower(W, b, dt) {
  if (b.cd > 0) b.cd -= dt;
  if (b.mute > 0) {
    b.ramp = 0;
    return;
  }
  const w = b.def.w,
    R = w.range;
  let t = b.tgt && W.get(b.tgt);
  if (t && (edgeDist(b, t) > R || !targetable(W, b, t))) t = null;
  if (!t && W.t >= b.acqT) {
    b.acqT = W.t + 0.25;
    t = acquire(W, b, R);
  }
  if ((t ? t.id : 0) !== b.tgt) {
    b.tgt = t ? t.id : 0;
    b.ramp = 0;
  }
  if (!t) return;
  b.aim = turn(b.aim, Math.atan2(t.x - b.x, t.z - b.z), 7 * dt);
  if (w.kind === 'ramp') b.ramp = Math.min(1, b.ramp + dt / w.up);
  if (b.cd > 0) return;
  W.emit({ e: 'atk', id: b.id, tid: t.id, x: b.x, z: b.z, type: b.type, w: w.kind });
  strike(W, b, t);
}

// ── schopnosti ──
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

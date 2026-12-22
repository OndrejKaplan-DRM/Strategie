// Mlha války: viditelnost po týmech na mřížce polí, odhalování číhajících jednotek.
import { hyp } from '../core/math.js';

const CIRC = [];
function circle(r) {
  const k = Math.round(r * 2);
  if (CIRC[k]) return CIRC[k];
  const R = k / 2,
    out = [],
    n = Math.ceil(R);
  for (let z = -n; z <= n; z++) for (let x = -n; x <= n; x++) if (x * x + z * z <= R * R) out.push(x, z);
  return (CIRC[k] = new Int8Array(out));
}
export class Fog {
  constructor(W) {
    this.W = W;
    const n = W.map.w * W.map.h;
    this.vis = {};
    this.exp = {};
    for (const t of W.teams) {
      this.vis[t] = new Uint8Array(n);
      this.exp[t] = new Uint8Array(n);
    }
    this.ver = 0;
  }
  sight(e) {
    const d = e.def,
      l = this.W.light.at(e.x, e.z);
    let s = d.sight;
    if (e.kind === 'b' && !e.ready) s = Math.min(s, 4);
    if (d.f === 'chor') s *= 0.8 + 0.2 * l;
    else if (d.f === 'priliv') s *= 1 - 0.18 * l;
    return s;
  }
  update(first) {
    const { W } = this,
      { w, h, lev } = W.map;
    for (const t of W.teams) this.vis[t].fill(W.opt.reveal ? 1 : 0);
    const stampAt = (team, x, z, r, L, air) => {
      const v = this.vis[team],
        ex = this.exp[team],
        c = circle(r),
        cx = x | 0,
        cz = z | 0;
      for (let i = 0; i < c.length; i += 2) {
        const X = cx + c[i],
          Z = cz + c[i + 1];
        if (X < 0 || Z < 0 || X >= w || Z >= h) continue;
        const k = Z * w + X;
        if (!air && lev[k] > L) continue;
        v[k] = 1;
        ex[k] = 1;
      }
    };
    for (const l of [W.units, W.builds])
      for (const e of l) {
        if (e.dead || e.def.blind) continue;
        const p = W.players[e.owner];
        stampAt(p.team, e.x, e.z, this.sight(e), W.level(e.x, e.z), e.def.air || (e.kind === 'b' && e.def.light));
      }
    for (const z of W.zones) if (z.t === 'eye') stampAt(W.players[z.owner].team, z.x, z.z, z.r, 9, true);
    this.ver++;
    if (W.tick % 8 === 0 || first) this.stealth();
  }
  /** Číhání a mlha: hidden + bitová maska týmů, které jednotku přesto vidí. */
  stealth() {
    const { W } = this;
    const mist = W.zones.filter((z) => z.t === 'mist');
    for (const u of W.units) {
      if (u.dead) continue;
      let hid = false,
        touch = 2.2;
      if (
        u.def.lurk &&
        u.still > u.def.lurk &&
        W.light.at(u.x, u.z) < 0.4 &&
        !W.litBy(u.x, u.z, W.players[u.owner].team)
      )
        hid = true;
      for (const m of mist)
        if (W.ally(m.owner, u.owner) && hyp(m.x - u.x, m.z - u.z) < m.r) {
          hid = true;
          touch = 2.6;
        }
      u.hidden = hid;
      u.det = 0;
      if (!hid) continue;
      const my = W.players[u.owner].team;
      W.near(u.x, u.z, 9, (e) => {
        if (e.owner < 0 || !e.def) return;
        const t = W.players[e.owner].team;
        if (t === my) return;
        const d = hyp(e.x - u.x, e.z - u.z) - e.r;
        if (d < touch || (e.def.detector && (e.kind === 'u' || e.ready) && d < 8)) u.det |= 1 << t;
      });
    }
  }
  seesCell(team, x, z) {
    const m = this.W.map;
    return this.vis[team][(z | 0) * m.w + (x | 0)] === 1;
  }
  /** Vidí tým entitu právě teď? */
  sees(team, e) {
    if (e.owner >= 0 && this.W.players[e.owner].team === team) return true;
    if (e.hidden && !(e.det & (1 << team))) return false;
    if (e.kind === 'u') return this.seesCell(team, e.x, e.z);
    if (e.owner >= 0 && this.W.players[e.owner].shown) return true;
    const v = this.vis[team],
      w = this.W.map.w,
      s = e.size;
    for (const [x, z] of [
      [e.cx, e.cz],
      [e.cx + s - 1, e.cz],
      [e.cx, e.cz + s - 1],
      [e.cx + s - 1, e.cz + s - 1],
      [e.cx + (s >> 1), e.cz + (s >> 1)],
    ])
      if (v[z * w + x]) return true;
    return false;
  }
}

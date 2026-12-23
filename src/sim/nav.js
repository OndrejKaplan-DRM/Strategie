// Hledání cest: proudová pole (Dijkstra od cíle) sdílená celou skupinou + přímá viditelnost.
import { clamp } from '../core/math.js';

const INF = 65535;
const DX = [1, -1, 0, 0, 1, 1, -1, -1];
const DZ = [0, 0, 1, -1, 1, -1, 1, -1];
const COST = [10, 10, 10, 10, 14, 14, 14, 14];
const RING = 128;

export class Nav {
  constructor(w, h, stat) {
    this.w = w;
    this.h = h;
    this.n = w * h;
    this.stat = stat; // trvale neprůchozí (skály, voda, rekvizity)
    this.dyn = new Uint8Array(this.n); // půdorysy staveb a ložisek
    this.clear = new Uint8Array(this.n); // vzdálenost k nejbližší překážce (0 = překážka, strop 4)
    this.comp = new Int16Array(this.n); // souvislé oblasti
    this.ver = 1;
    this.cache = new Map();
    this.buckets = Array.from({ length: RING }, () => []);
    this.recomputed = 0; // kolik polí se přepočítalo v tomto kroku
    this.refresh();
  }
  idx(x, z) {
    return clamp(z | 0, 0, this.h - 1) * this.w + clamp(x | 0, 0, this.w - 1);
  }
  isBlocked(i) {
    return this.stat[i] || this.dyn[i];
  }
  /** Zapíše nebo smaže obdélníkový půdorys. */
  stamp(x0, z0, w, h, on) {
    for (let z = z0; z < z0 + h; z++)
      for (let x = x0; x < x0 + w; x++) {
        if (x < 0 || z < 0 || x >= this.w || z >= this.h) continue;
        this.dyn[z * this.w + x] = on ? 1 : 0;
      }
    this.refresh();
  }
  refresh() {
    const { w, h, clear } = this;
    for (let i = 0; i < this.n; i++) clear[i] = this.isBlocked(i) ? 0 : 4;
    for (let x = 0; x < w; x++) {
      clear[x] = 0;
      clear[(h - 1) * w + x] = 0;
    }
    for (let z = 0; z < h; z++) {
      clear[z * w] = 0;
      clear[z * w + w - 1] = 0;
    }
    for (let z = 1; z < h - 1; z++)
      for (let x = 1; x < w - 1; x++) {
        const i = z * w + x;
        if (!clear[i]) continue;
        const m = Math.min(clear[i - 1], clear[i - w], clear[i - w - 1], clear[i - w + 1]) + 1;
        if (m < clear[i]) clear[i] = m;
      }
    for (let z = h - 2; z > 0; z--)
      for (let x = w - 2; x > 0; x--) {
        const i = z * w + x;
        if (!clear[i]) continue;
        const m = Math.min(clear[i + 1], clear[i + w], clear[i + w + 1], clear[i + w - 1]) + 1;
        if (m < clear[i]) clear[i] = m;
      }
    this.label();
    this.ver++;
  }
  label() {
    const { comp, clear, w } = this;
    comp.fill(-1);
    let id = 0;
    const st = [];
    this.velikost = []; // kolik polí má která oblast
    for (let s = 0; s < this.n; s++) {
      if (comp[s] !== -1 || !clear[s]) continue;
      comp[s] = id;
      st.push(s);
      this.velikost[id] = 0;
      while (st.length) {
        const c = st.pop();
        this.velikost[id]++;
        for (const d of [1, -1, w, -w]) {
          const nb = c + d;
          if (comp[nb] === -1 && clear[nb]) {
            comp[nb] = id;
            st.push(nb);
          }
        }
      }
      id++;
    }
  }
  /** Nejbližší volné pole (volitelně ve stejné oblasti). Vrací index nebo -1. */
  nearestFree(x, z, comp = -1, need = 1, max = 40) {
    const cx = clamp(x | 0, 1, this.w - 2),
      cz = clamp(z | 0, 1, this.h - 2);
    let best = -1,
      bd = 1e9;
    for (let r = 0; r <= max; r++) {
      if (best >= 0 && r * r > bd + 2) break;
      for (let dz = -r; dz <= r; dz++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const X = cx + dx,
            Z = cz + dz;
          if (X < 1 || Z < 1 || X >= this.w - 1 || Z >= this.h - 1) continue;
          const i = Z * this.w + X;
          if (this.clear[i] < need || (comp >= 0 && this.comp[i] !== comp)) continue;
          const d = (X + 0.5 - x) ** 2 + (Z + 0.5 - z) ** 2;
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
    }
    return best;
  }
  /** Volná pole po obvodu obdélníku – cíle pro těžbu, útok na stavbu, stavění. */
  ringCells(x0, z0, w, h) {
    const out = [];
    for (let x = x0 - 1; x <= x0 + w; x++) {
      out.push(this.idx(x, z0 - 1), this.idx(x, z0 + h));
    }
    for (let z = z0; z < z0 + h; z++) {
      out.push(this.idx(x0 - 1, z), this.idx(x0 + w, z));
    }
    const free = out.filter((i) => this.clear[i] > 0);
    return free.length ? free : out;
  }
  /** Proudové pole k cílům. key určuje sdílení, need = potřebná světlost (1 malé, 2 velké). */
  field(key, goals, need = 1) {
    const k = key + '|' + need;
    let f = this.cache.get(k);
    if (f) {
      this.cache.delete(k);
      this.cache.set(k, f); // LRU
      if (f.ver === this.ver) return f;
      if (this.recomputed >= 3) return f; // zastaralé pole ještě chvíli stačí
    }
    const g = typeof goals === 'function' ? goals() : goals;
    const dist = f ? f.dist : new Uint16Array(this.n);
    this.compute(g, need, dist);
    this.recomputed++;
    f = { dist, ver: this.ver, goals: g };
    this.cache.set(k, f);
    if (this.cache.size > 90) this.cache.delete(this.cache.keys().next().value);
    return f;
  }
  compute(goals, need, dist) {
    const { w, clear, buckets } = this;
    dist.fill(INF);
    let count = 0;
    for (const g of goals)
      if (dist[g] !== 0) {
        dist[g] = 0;
        buckets[0].push(g);
        count++;
      }
    let cur = 0;
    while (count > 0) {
      const b = buckets[cur & (RING - 1)];
      while (b.length) {
        const c = b.pop();
        count--;
        if (dist[c] !== cur) continue;
        for (let k = 0; k < 8; k++) {
          const nb = c + DX[k] + DZ[k] * w;
          if (nb < 0 || nb >= this.n || !clear[nb]) continue;
          if (k > 3 && (!clear[c + DX[k]] || !clear[c + DZ[k] * w])) continue;
          const nd = cur + COST[k] + (clear[nb] < need ? 60 : clear[nb] === 1 ? 5 : 0);
          if (nd < dist[nb] && nd < INF) {
            dist[nb] = nd;
            buckets[nd & (RING - 1)].push(nb);
            count++;
          }
        }
      }
      cur++;
    }
  }
  /** Je mezi body volno pro kruh o poloměru r? */
  los(x0, z0, x1, z1, r) {
    const dx = x1 - x0,
      dz = z1 - z0,
      d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.01) return true;
    const n = Math.ceil(d / 0.45),
      sx = dx / n,
      sz = dz / n;
    const ox = (-dz / d) * r * 0.95,
      oz = (dx / d) * r * 0.95;
    const { clear, w } = this;
    for (let i = 1; i <= n; i++) {
      const x = x0 + sx * i,
        z = z0 + sz * i;
      if (!clear[(z | 0) * w + (x | 0)]) return false;
      if (!clear[((z + oz) | 0) * w + ((x + ox) | 0)]) return false;
      if (!clear[((z - oz) | 0) * w + ((x - ox) | 0)]) return false;
    }
    return true;
  }
  /** Vybere bod, ke kterému má jednotka teď zamířit. */
  waypoint(x, z, r, f, out) {
    const { w, clear } = this,
      dist = f.dist;
    let c = this.idx(x, z);
    if (dist[c] === INF) {
      // stojíme na zablokovaném poli: k nejbližšímu dosažitelnému
      let best = -1,
        bd = 1e9;
      const cx = x | 0,
        cz = z | 0;
      for (let dz = -4; dz <= 4; dz++)
        for (let dx = -4; dx <= 4; dx++) {
          const X = cx + dx,
            Z = cz + dz;
          if (X < 1 || Z < 1 || X >= w - 1 || Z >= this.h - 1) continue;
          const i = Z * w + X;
          if (dist[i] === INF) continue;
          const d = (X + 0.5 - x) ** 2 + (Z + 0.5 - z) ** 2 + dist[i] * 0.002;
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
      if (best < 0) return false;
      out.x = (best % w) + 0.5;
      out.z = ((best / w) | 0) + 0.5;
      return true;
    }
    let last = -1;
    for (let s = 0; s < 14; s++) {
      if (dist[c] === 0) break;
      let bn = -1,
        bd = dist[c];
      for (let k = 0; k < 8; k++) {
        const nb = c + DX[k] + DZ[k] * w;
        if (!clear[nb] || dist[nb] >= bd) continue;
        if (k > 3 && (!clear[c + DX[k]] || !clear[c + DZ[k] * w])) continue;
        bd = dist[nb];
        bn = nb;
      }
      if (bn < 0) break;
      const nx = (bn % w) + 0.5,
        nz = ((bn / w) | 0) + 0.5;
      if (last < 0 || this.los(x, z, nx, nz, r)) last = bn;
      else break;
      c = bn;
    }
    if (last < 0) {
      out.x = (c % w) + 0.5;
      out.z = ((c / w) | 0) + 0.5;
      return true;
    }
    out.x = (last % w) + 0.5;
    out.z = ((last / w) | 0) + 0.5;
    return true;
  }
}
export const FAR = INF;

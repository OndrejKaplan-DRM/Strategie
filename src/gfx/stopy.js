// Obydlená zem: kde se chodí a staví, tam se krajina mění, u každého národa po svém. Je to jen obraz, simulace o tom neví.
// Pod stavbami a kolem nich roste zázemí (panely, biofilm, slinuté sklo), vyšlapané cesty zem nejdřív jen utuží.
import * as T from 'three';
import { U } from './glsl.js';
import { clamp, fbm2, hyp, smooth } from '../core/math.js';

const N = 2; // bodů na pole
const KAN = { hut: 0, priliv: 1, chor: 2 };
const KROK = 0.25; // vteřin mezi záznamy chůze
const RUST = 170; // za kolik vteřin doroste zázemí stavby do plné šířky

export class Stopy {
  constructor(W) {
    this.W = W;
    const { w, h, seed } = W.map,
      n = (this.n = w * N * h * N);
    this.w = w * N;
    this.h = h * N;
    this.ces = [0, 1, 2].map(() => new Float32Array(n)); // vyšlapané cesty národů, 0–1
    // národy na mapě; zvěř a strážci po sobě nic nenechávají
    this.kdo = [...new Set(W.players.filter((p) => !p.neutral).map((p) => KAN[p.faction]))].filter(
      (k) => k !== undefined
    );
    this.zak = [0, 1, 2].map(() => new Float32Array(n)); // zázemí staveb, 0–1
    this.d = new Uint8Array(n * 4); // co hráč vidí: v mlze zůstává poslední známý stav
    this.sum = new Float32Array(n);
    for (let j = 0; j < this.h; j++)
      for (let i = 0; i < this.w; i++)
        this.sum[j * this.w + i] = fbm2((i / N) * 0.55, (j / N) * 0.55, seed + 301, 3) - 0.5;
    this.tex = new T.DataTexture(this.d, this.w, this.h, T.RGBAFormat, T.UnsignedByteType);
    this.tex.magFilter = this.tex.minFilter = T.LinearFilter;
    this.tex.needsUpdate = true;
    U.uStop.value = this.tex;
    this.p = new Map(); // kde kdo stál při minulém záznamu
    this.od = new Map(); // kdy vznikla která stavba
    this.t = this.tz = W.t;
    this.zmena = true;
    for (const b of W.builds) this.od.set(b.id, W.t < 3 ? -RUST * 0.35 : W.t - RUST);
    this.zazemi(1e3);
  }
  /** Otisk kroku nebo pásu: čím je zem utuženější, tím pomaleji přibývá. */
  otisk(k, x, z, r, sila) {
    const c = this.ces[k],
      R = r * N,
      X = x * N - 0.5,
      Z = z * N - 0.5;
    for (let j = Math.max(0, Math.ceil(Z - R)); j <= Math.min(this.h - 1, Z + R); j++)
      for (let i = Math.max(0, Math.ceil(X - R)); i <= Math.min(this.w - 1, X + R); i++) {
        const q = 1 - ((i - X) ** 2 + (j - Z) ** 2) / (R * R);
        if (q > 0) {
          const o = j * this.w + i;
          c[o] += sila * q * (1 - c[o]);
        }
      }
  }
  /** Zázemí staveb dorůstá do své šířky, okraj je nepravidelný. dt = kolik vteřin přibylo. */
  zazemi(dt) {
    const { W, w, h } = this,
      krok = dt / 14;
    for (const b of W.builds) {
      const k = KAN[b.def.f];
      if (b.dead || k === undefined) continue;
      if (!this.od.has(b.id)) this.od.set(b.id, W.t);
      const vek = clamp((W.t - this.od.get(b.id)) / RUST, 0, 1),
        s = b.size / 2,
        R = s + 0.7 + (b.type === W.players[b.owner].F.hq ? 3.6 : 2) * Math.sqrt(vek),
        z = this.zak[k],
        X = b.x * N - 0.5,
        Z = b.z * N - 0.5,
        L = (R + 1) * N;
      for (let j = Math.max(0, Math.ceil(Z - L)); j <= Math.min(h - 1, Z + L); j++)
        for (let i = Math.max(0, Math.ceil(X - L)); i <= Math.min(w - 1, X + L); i++) {
          const o = j * w + i,
            v = hyp(i - X, j - Z) / N + this.sum[o] * 3.2,
            cil = 1 - smooth(R - 1.3, R + 0.5, v);
          if (z[o] < cil) z[o] = Math.min(cil, z[o] + krok);
        }
    }
  }
  /** Zaznamená, kudy kdo od minula prošel. Volá se každý snímek, pracuje jen čtyřikrát za vteřinu herního času. */
  krok() {
    const { W } = this;
    if (W.t < this.t) this.t = this.tz = W.t;
    if (W.t - this.t < KROK) return;
    this.t = W.t;
    for (const u of W.units) {
      const k = KAN[u.def.f];
      if (u.dead || u.v || u.def.air || k === undefined || W.players[u.owner].neutral) continue;
      const p = this.p.get(u.id);
      if (!p) {
        this.p.set(u.id, [u.x, u.z]);
        continue;
      }
      const dx = u.x - p[0],
        dz = u.z - p[1],
        l = hyp(dx, dz);
      if (l < 0.35) continue;
      // delší skok není chůze, ale výsadek nebo přeprava
      if (l < 5)
        for (let q = 0.4; q <= l; q += 0.4)
          this.otisk(k, p[0] + (dx * q) / l, p[1] + (dz * q) / l, 0.3 + u.r * 0.8, 0.0075 + u.r * 0.011);
      p[0] = u.x;
      p[1] = u.z;
      this.zmena = true;
    }
    if (W.t - this.tz > 2) {
      this.zazemi(W.t - this.tz);
      this.tz = W.t;
      this.zmena = true;
      if (++this.kolo % 8 === 0) this.zavej();
    }
  }
  /** Opuštěnou zem pomalu zanese prach. */
  zavej() {
    for (const l of [this.ces, this.zak])
      for (const k of this.kdo)
        for (let i = 0, a = l[k]; i < a.length; i++) if (a[i]) a[i] = a[i] < 0.01 ? 0 : a[i] * 0.985;
    for (const id of this.p.keys()) if (!this.W.ents.has(id)) this.p.delete(id);
  }
  /** Přepíše obraz země. vis = viditelnost polí hráčova týmu; bez ní je vidět všechno. */
  ukaz(dt, vis) {
    this.dal = (this.dal || 0) - dt;
    if (this.dal > 0 || !this.zmena) return;
    this.dal = 0.5;
    this.zmena = false;
    const { d, w, h, ces, zak, kdo } = this,
      W = this.W.map.w;
    for (let j = 0, o = 0; j < h; j++)
      for (let i = 0; i < w; i++, o++) {
        if (vis && !vis[(j >> 1) * W + (i >> 1)]) continue;
        for (const k of kdo) {
          const z = zak[k][o],
            c = ces[k][o];
          d[o * 4 + k] = z || c ? 255 * Math.min(1, 0.68 * z + 0.52 * c + 0.2 * z * c) : 0;
        }
      }
    this.tex.needsUpdate = true;
  }
  /** Stav do uložené hry; po nahrání má základna stejné cesty jako předtím. */
  stav() {
    const b = (l) => l.map((a) => (a.some((v) => v > 0) ? Uint8Array.from(a, (v) => v * 255) : null));
    return { ces: b(this.ces), zak: b(this.zak), od: [...this.od] };
  }
  obnov(s) {
    for (const k of ['ces', 'zak']) s[k].forEach((a, i) => a && this[k][i].set(Array.from(a, (v) => v / 255)));
    this.od = new Map(s.od);
    this.zmena = true;
    this.dal = 0;
  }
  dispose() {
    this.tex.dispose();
  }
}
Stopy.prototype.kolo = 0;

// Minimapa: terén se kreslí jednou, světlo, mlha a jednotky desetkrát za sekundu.
import { BIOMES } from '../data/biomes.js';
import { COLORS } from '../data/factions.js';
import { SUROVINY } from '../data/suroviny.js';

const rgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
/** Obrázek terénu, jeden bod na pole. */
export function mapImage(m) {
  const b = BIOMES[m.biome],
    w = m.w,
    h = m.h,
    cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d'),
    im = c.createImageData(w, h),
    so = b.soil.map(rgb),
    ro = b.rock.map(rgb),
    wa = rgb(b.water.shallow);
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      const i = z * w + x,
        l = m.lev[i],
        y = m.hgt[(z * 2 + 1) * m.FW + x * 2 + 1],
        n = m.hgt[Math.max(0, z * 2 - 1) * m.FW + Math.max(0, x * 2 - 1)];
      const k = 0.36 + l * 0.17 + (y - n) * 0.09,
        q = m.stat[i] ? ro : so;
      let C = [0, 1, 2].map((j) => q[0][j] + (q[1][j] - q[0][j]) * k);
      if (l === 0) C = wa.map((v) => v * 0.62);
      im.data.set([C[0], C[1], C[2], 255], i * 4);
    }
  c.putImageData(im, 0, 0);
  return cv;
}
/** Náhled mapy do nabídky: terén, světlo, ložiska, průduchy, startovní místa a cíle mise. */
export function mapPreview(m, cv, S = 260, L = null, marks = null) {
  const im = mapImage(m),
    k = S / Math.max(m.w, m.h);
  cv.width = Math.round(m.w * k);
  cv.height = Math.round(m.h * k);
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = true;
  c.drawImage(im, 0, 0, cv.width, cv.height);
  if (L) {
    const q = document.createElement('canvas'),
      w = (q.width = Math.ceil(m.w / 2)),
      h = (q.height = Math.ceil(m.h / 2)),
      d = q.getContext('2d'),
      I = d.createImageData(w, h);
    for (let z = 0; z < h; z++)
      for (let x = 0; x < w; x++) {
        const l = L.at(x * 2 + 1, z * 2 + 1);
        I.data.set(l > 0.5 ? [255, 205, 120, 70 * l] : [8, 14, 52, 150 * (1 - l)], (z * w + x) * 4);
      }
    d.putImageData(I, 0, 0);
    c.drawImage(q, 0, 0, w * 2 * k, h * 2 * k);
  }
  const u = Math.max(1, k * 0.4);
  for (const t of m.trees) {
    c.fillStyle = SUROVINY.iridium.mapa;
    c.fillRect(t.x * k - u, t.z * k - u, u * 2, u * 2);
  }
  for (const t of m.wells) {
    c.fillStyle = SUROVINY.helium.barva;
    c.beginPath();
    c.arc(t.x * k, t.z * k, u * 1.8, 0, 7);
    c.fill();
  }
  const e = marks ? S / 300 : 1,
    ring = (x, z, col, text) => {
      const r = 11 * e;
      c.fillStyle = '#000b';
      c.beginPath();
      c.arc(x * k, z * k, r, 0, 7);
      c.fill();
      c.strokeStyle = col;
      c.lineWidth = 1.8 * e;
      c.stroke();
      c.fillStyle = col;
      c.font = `800 ${13 * e}px sans-serif`;
      c.textAlign = 'center';
      c.fillText(text, x * k, z * k + 4.5 * e);
    };
  if (marks) for (const [x, z, col, text] of marks) ring(x, z, col, text);
  else m.starts.forEach((s, i) => ring(s.x, s.z, '#fff', String(i + 1)));
}
export class Minimap {
  constructor(cv, W) {
    this.cv = cv;
    this.c = cv.getContext('2d');
    this.W = W;
    const m = W.map,
      w = m.w,
      h = m.h;
    this.pings = [];
    this.krize = [];
    this.base = mapImage(m);
    this.fog = document.createElement('canvas');
    this.fog.width = w;
    this.fog.height = h;
    this.fc = this.fog.getContext('2d');
    this.fi = this.fc.createImageData(w, h);
    this.t = 0;
  }
  ping(x, z, col = '#ff4430') {
    this.pings.push({ x, z, t: 0, col });
  }
  /** Ztráta: kroužek a křížek, který na místě ještě chvíli zůstane. */
  ztrata(x, z, velka) {
    this.ping(x, z);
    if (velka) this.ping(x, z, '#ffd0c4');
    this.krize.push({ x, z, t: 0, velka });
    if (this.krize.length > 40) this.krize.shift();
  }
  draw(V, dt) {
    this.t += dt;
    for (const p of this.krize) p.t += dt;
    this.krize = this.krize.filter((p) => p.t < 7);
    for (const p of this.pings) p.t += dt;
    this.pings = this.pings.filter((p) => p.t < 2.4);
    const { c, W, cv } = this,
      m = W.map,
      S = cv.width,
      k = S / Math.max(m.w, m.h),
      ox = (S - m.w * k) / 2,
      oz = (S - m.h * k) / 2;
    this.k = k;
    this.ox = ox;
    this.oz = oz;
    const team = V.team,
      vis = W.fog.vis[team],
      ex = W.fog.exp[team],
      L = W.light,
      D = this.fi.data;
    if (!this.lt || this.t - this.lt > 0.3) {
      this.lt = this.t;
      const w = m.w;
      for (let z = 0; z < m.h; z += 2)
        for (let x = 0; x < w; x += 2) {
          const l = L.at(x + 1, z + 1);
          for (let b = 0; b < 2; b++)
            for (let a = 0; a < 2; a++) {
              const i = (z + b) * w + x + a;
              if (z + b >= m.h || x + a >= w) continue;
              const v = V.all ? 1 : vis[i],
                e = V.all ? 1 : ex[i],
                j = i * 4;
              if (v) {
                D[j] = l > 0.5 ? 255 : 10;
                D[j + 1] = l > 0.5 ? 190 : 20;
                D[j + 2] = l > 0.5 ? 90 : 60;
                D[j + 3] = l > 0.5 ? l * 46 : 92 * (1 - l) + 10;
              } else {
                D[j] = l > 0.5 ? 30 : 4;
                D[j + 1] = l > 0.5 ? 20 : 6;
                D[j + 2] = l > 0.5 ? 10 : 18;
                D[j + 3] = e ? 150 : 246;
              }
            }
        }
      this.fc.putImageData(this.fi, 0, 0);
    }
    c.imageSmoothingEnabled = true;
    c.fillStyle = '#020306';
    c.fillRect(0, 0, S, S);
    c.drawImage(this.base, ox, oz, m.w * k, m.h * k);
    c.drawImage(this.fog, ox, oz, m.w * k, m.h * k);
    // technický pohled barví i minimapu podle stran
    const cizi = V.tech.k > 0.5 && ['', '#57e08c', '#57e08c', '#ff523c', '#f2b44a'],
      barva = (e) => (cizi ? cizi[V.strana(e)] : COLORS[W.players[e.owner].color].hex);
    // zvěř tlumeně, dravci okrově, přivyklé zvíře v barvě svého pána
    const zver = (u) =>
      u.zv.pan >= 0 ? COLORS[W.players[u.zv.pan].color].hex : u.def.zver === 'drava' ? '#c98b3a' : '#8d8878';
    const E = (i) => (V.all ? 1 : ex[i]),
      dot = (x, z, r, col) => {
        c.fillStyle = col;
        c.fillRect(ox + x * k - r, oz + z * k - r, r * 2, r * 2);
      };
    this.mista(V);
    for (const t of W.trees)
      if (E(t.cz * m.w + t.cx) && t.amt > 5) dot(t.x, t.z, Math.max(1, k * 0.6), SUROVINY.iridium.mapa);
    for (const w of W.wells) if (!w.taken && E(w.cz * m.w + w.cx)) dot(w.x, w.z, k * 1.15, SUROVINY.helium.barva);
    for (const b of W.builds) {
      if (b.dead || !(V.all || W.fog.sees(team, b) || V.ghosts.has(b.id))) continue;
      const col = barva(b);
      c.fillStyle = '#000';
      c.fillRect(ox + b.cx * k - 1, oz + b.cz * k - 1, b.size * k + 2, b.size * k + 2);
      c.fillStyle = W.t - b.hurtT < 0.6 && Math.sin(this.t * 24) > 0 ? '#fff' : col;
      c.fillRect(ox + b.cx * k, oz + b.cz * k, b.size * k, b.size * k);
    }
    for (const u of W.units) {
      if (u.dead || !(V.all || W.fog.sees(team, u))) continue;
      dot(
        u.x,
        u.z,
        u.zv ? Math.max(1, k * 0.42) : Math.max(1.4, k * (u.r > 0.6 ? 0.85 : 0.6)),
        W.t - u.hurtT < 0.4 && Math.sin(this.t * 24) > 0 ? '#fff' : u.zv ? zver(u) : barva(u)
      );
    }
    for (const p of this.krize) {
      const r = S * (p.velka ? 0.026 : 0.017),
        x = ox + p.x * k,
        z = oz + p.z * k,
        kr = () => {
          c.beginPath();
          c.moveTo(x - r, z - r);
          c.lineTo(x + r, z + r);
          c.moveTo(x + r, z - r);
          c.lineTo(x - r, z + r);
          c.stroke();
        };
      c.globalAlpha = Math.min(1, (7 - p.t) / 2);
      c.lineCap = 'round';
      c.strokeStyle = '#000';
      c.lineWidth = S / 42;
      kr();
      c.strokeStyle = '#ff5a40';
      c.lineWidth = S / 75;
      kr();
      c.lineCap = 'butt';
      c.globalAlpha = 1;
    }
    if (V.poly) {
      c.strokeStyle = '#fff';
      c.lineWidth = Math.max(1, S / 200);
      c.beginPath();
      V.poly.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](ox + p.x * k, oz + p.z * k));
      c.closePath();
      c.stroke();
    }
    for (const p of this.pings) {
      const f = (p.t * 1.4) % 1;
      c.strokeStyle = p.col;
      c.globalAlpha = 1 - f;
      c.lineWidth = S / 90;
      c.beginPath();
      c.arc(ox + p.x * k, oz + p.z * k, 3 + f * S * 0.1, 0, 7);
      c.stroke();
      c.globalAlpha = 1;
    }
  }
  /** Zahalená místa: světlá skvrna mlhy s otazníkem, dokud do ní nikdo nevejde. */
  mista(V) {
    const { c, ox, oz, k } = this;
    for (const q of V.mlhy?.m || []) {
      if (!q.znam || q.open >= 1) continue;
      const x = ox + q.m.x * k,
        z = oz + q.m.z * k,
        r = q.m.r * k * 1.05,
        g = c.createRadialGradient(x, z, r * 0.2, x, z, r);
      c.globalAlpha = (1 - q.open) * (0.82 + 0.12 * Math.sin(this.t * 1.7 + q.m.x));
      g.addColorStop(0, '#aebccb');
      g.addColorStop(0.7, '#7d8a9acc');
      g.addColorStop(1, '#7d8a9a00');
      c.fillStyle = g;
      c.fillRect(x - r, z - r, r * 2, r * 2);
      c.fillStyle = '#10161f';
      c.font = `800 ${Math.max(9, r * 1.05)}px sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('?', x, z + 0.5);
      c.globalAlpha = 1;
    }
    c.textBaseline = 'alphabetic';
  }
  /** Souřadnice myši v rámu → bod na mapě. */
  toWorld(ev) {
    const r = this.cv.getBoundingClientRect(),
      s = this.cv.width / r.width;
    return { x: ((ev.clientX - r.left) * s - this.ox) / this.k, z: ((ev.clientY - r.top) * s - this.oz) / this.k };
  }
}
/** Světelná lišta: řez mapou ve směru pochodu světla. */
export class Dial {
  constructor(cv, W) {
    this.cv = cv;
    this.c = cv.getContext('2d');
    this.W = W;
    this.t = 0;
  }
  draw(V, dt) {
    this.t += dt;
    if (this.t < 0.12) return;
    this.t = 0;
    const { cv, c, W } = this,
      L = W.light,
      m = W.map,
      w = cv.width,
      h = cv.height;
    const ext = (Math.abs(m.w * L.dx) + Math.abs(m.h * L.dz)) / 2,
      at = (q) => ({ x: L.cx + L.dx * q, z: L.cz + L.dz * q });
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < w; i += 2) {
      const p = at((((i + 1) / w) * 2 - 1) * ext),
        l = L.at(p.x, p.z),
        e = l * (1 - l) * 4;
      c.fillStyle = `rgb(${18 + l * 232 + e * 10},${26 + l * 176 - e * 40},${58 + l * 62 - e * 40})`;
      c.fillRect(i, h * 0.24, 2, h * 0.52);
    }
    const g = c.createLinearGradient(0, h * 0.24, 0, h * 0.76);
    g.addColorStop(0, 'rgba(255,255,255,.28)');
    g.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,.45)');
    c.fillStyle = g;
    c.fillRect(0, h * 0.24, w, h * 0.52);
    const X = (e) => (((e.x - L.cx) * L.dx + (e.z - L.cz) * L.dz) / ext / 2 + 0.5) * w;
    for (const b of W.builds) {
      if (b.dead || !b.def.hq || !(W.players[b.owner].team === V.team || V.ghosts.has(b.id))) continue;
      const x = X(b);
      c.fillStyle = '#000';
      c.fillRect(x - 4.5, h * 0.2 - 1, 9, h * 0.6 + 2);
      c.fillStyle = COLORS[W.players[b.owner].color].hex;
      c.fillRect(x - 3, h * 0.2, 6, h * 0.6);
    }
    const x = X(V.cam);
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(x, h * 0.3);
    c.lineTo(x - 6, h * 0.02);
    c.lineTo(x + 6, h * 0.02);
    c.fill();
    c.beginPath();
    c.moveTo(x, h * 0.7);
    c.lineTo(x - 6, h * 0.98);
    c.lineTo(x + 6, h * 0.98);
    c.fill();
  }
}

// Spodní deska ovládání: každý národ má vlastní, kreslí se jednou na plátno.
import { rng, clamp } from '../core/math.js';

/** Deska na telefonu: na výšku přes celou šířku (výběr nahoře, mapa a příkazy pod ním), na šířku jen rohy a nízký pruh. */
function mobil(W, H, mob) {
  const st = mob === 'stojato',
    s = clamp(st ? W / 400 : H / 400, 0.8, 1.25),
    pad = Math.round(8 * s),
    gap = Math.round(5 * s),
    map = Math.round(st ? W * 0.29 : Math.min(H * 0.33, 150)),
    btn = st ? Math.floor((W - pad * 3 - gap * 3 - map) / 4) : Math.round(Math.max(44, H * 0.118)),
    cw = btn * 4 + gap * 3,
    ch = btn * 3 + gap * 2,
    vys = Math.round(52 * s),
    left = map + pad * 2,
    right = cw + pad * 2,
    cele = ch + pad * 2 + vys + gap * 2,
    hL = st ? cele : map + pad * 2,
    hR = st ? cele : ch + pad * 2,
    hC = st ? cele : vys + pad * 2,
    pw = st ? Math.max(40, ch - map - gap * 2) : vys;
  return {
    s,
    W,
    H,
    map,
    btn,
    gap,
    pad,
    left,
    right,
    hL,
    hR,
    hC,
    mob,
    height: Math.max(hL, hR) + Math.round(14 * s),
    por: st ? { x: pad, y: H - pad - ch, w: pw, h: pw } : { x: left + pad, y: H - pad - vys, w: vys, h: vys },
    info: st
      ? { x: pad, y: H - pad - ch - gap * 2 - vys, w: W - pad * 2, h: vys }
      : { x: left + pad * 2 + vys, y: H - pad - vys, w: Math.max(90, W - left - right - vys - pad * 4), h: vys },
    mapR: { x: pad, y: H - map - pad, w: map, h: map },
    card: { x: W - right + pad, y: H - ch - pad, w: cw, h: ch },
  };
}
export function layout(W, H, mob = '') {
  if (mob) return mobil(W, H, mob);
  const s = clamp(Math.min(W / 1480, H / 800), 0.62, 1.5),
    map = Math.round(206 * s),
    btn = Math.round(56 * s),
    gap = Math.round(5 * s),
    pad = Math.round(15 * s);
  const cw = btn * 4 + gap * 3,
    ch = btn * 3 + gap * 2,
    left = map + pad * 2,
    right = cw + pad * 2,
    hL = map + pad * 2,
    hR = ch + pad * 2,
    hC = Math.round(158 * s),
    por = { w: Math.round(112 * s), h: Math.round(126 * s) };
  return {
    s,
    W,
    H,
    map,
    btn,
    gap,
    pad,
    left,
    right,
    hL,
    hR,
    hC,
    height: Math.max(hL, hR) + Math.round(26 * s),
    por: { x: left + Math.round(20 * s), y: H - hC + Math.round(18 * s), ...por },
    info: {
      x: left + Math.round(20 * s) + por.w + Math.round(18 * s),
      y: H - hC + Math.round(18 * s),
      w: Math.max(180, W - left - right - por.w - Math.round(58 * s)),
      h: Math.round(130 * s),
    },
    mapR: { x: pad, y: H - map - pad, w: map, h: map },
    card: { x: W - right + pad, y: H - ch - pad, w: cw, h: ch },
  };
}
/** Obrys horní hrany desky podle národa. */
function outline(c, f, L, o) {
  const { W, H, left, right, hL, hR, hC, s } = L,
    yL = o.y(H - hL),
    yR = o.y(H - hR),
    yC = o.y(H - hC),
    b = o.b,
    xl = left + b,
    xr = W - right - b,
    p = (x, y) => c.lineTo(x, y);
  c.beginPath();
  c.moveTo(-9, o.y(H) + 9);
  if (L.mob) {
    // telefon: rovná hrana, na šířku se zkosenými přechody mezi rohy a pruhem
    p(-9, yL - b);
    if (L.mob === 'lezato') {
      p(left - 8 * s, yL - b);
      p(xl, yL + 10 * s - b);
      p(xl, yC - 8 * s - b);
      p(xl + 8 * s, yC - b);
      p(xr - 8 * s, yC - b);
      p(xr, yC - 8 * s - b);
      p(xr, yR + 10 * s - b);
      p(W - right + 8 * s, yR - b);
    }
    p(W + 9, yR - b);
    p(W + 9, o.y(H) + 9);
    c.closePath();
    return;
  }
  p(-9, yL + 10 * s - b);
  if (f === 'hut') {
    p(16 * s, yL - b);
    p(left - 26 * s + b * 0.4, yL - b);
    p(xl, yL + 26 * s - b * 0.6);
    p(xl, yC - 22 * s - b);
    p(xl + 22 * s, yC - b);
    const m = (xl + xr) / 2;
    if (xr - xl > 420 * s) {
      p(m - 92 * s, yC - b);
      p(m - 78 * s, yC - 11 * s - b);
      p(m + 78 * s, yC - 11 * s - b);
      p(m + 92 * s, yC - b);
    }
    p(xr - 22 * s, yC - b);
    p(xr, yC - 22 * s - b);
    p(xr, yR + 26 * s - b * 0.6);
    p(W - right + 26 * s - b * 0.4, yR - b);
    p(W - 16 * s, yR - b);
  } else if (f === 'priliv') {
    c.bezierCurveTo(10 * s, yL - 8 * s - b, left * 0.45, yL - 12 * s - b, left - 34 * s, yL - b);
    c.bezierCurveTo(left + 14 * s + b, yL + 6 * s - b, xl - 6 * s, yC - 34 * s, xl + 34 * s, yC - 5 * s - b);
    const n = Math.max(3, Math.round((xr - xl) / (150 * s))),
      w = (xr - xl - 68 * s) / n;
    for (let i = 0; i < n; i++) {
      const x = xl + 34 * s + i * w;
      c.bezierCurveTo(x + w * 0.3, yC + 7 * s - b, x + w * 0.7, yC + 7 * s - b, x + w, yC - 5 * s - b);
    }
    c.bezierCurveTo(xr + 6 * s, yC - 34 * s, W - right - 14 * s - b, yR + 6 * s - b, W - right + 34 * s, yR - b);
    c.bezierCurveTo(W - right * 0.45, yR - 12 * s - b, W - 10 * s, yR - 8 * s - b, W + 9, yR + 10 * s - b);
  } else {
    p(left * 0.28, yL + 2 * s - b);
    p(left * 0.5, yL - 17 * s - b);
    p(left * 0.72, yL + 2 * s - b);
    p(left - 6 * s, yL + 8 * s - b);
    p(xl, yL + 20 * s - b);
    p(xl, yC - 14 * s - b);
    p(xl + 14 * s, yC - b);
    const m = (xl + xr) / 2;
    if (xr - xl > 380 * s) {
      p(m - 60 * s, yC - b);
      p(m, yC - 18 * s - b);
      p(m + 60 * s, yC - b);
    }
    p(xr - 14 * s, yC - b);
    p(xr, yC - 14 * s - b);
    p(xr, yR + 20 * s - b);
    p(W - right + 6 * s, yR + 8 * s - b);
    p(W - right * 0.72, yR + 2 * s - b);
    p(W - right * 0.5, yR - 17 * s - b);
    p(W - right * 0.28, yR + 2 * s - b);
  }
  p(W + 9, yR + 10 * s - b);
  p(W + 9, o.y(H) + 9);
  c.closePath();
}
const TH = {
  hut: { a: '#2e2d31', b: '#17161a', line: '#8a6a42', lo: '#0a090b', hi: '#6d6a70', glow: '#ff7a1e', slot: '#0c0a0b' },
  priliv: {
    a: '#123840',
    b: '#071a22',
    line: '#d58aa0',
    lo: '#03090d',
    hi: '#3f8d8c',
    glow: '#3df0cc',
    slot: '#041015',
  },
  chor: { a: '#39435a', b: '#151a2a', line: '#c4cfdf', lo: '#070914', hi: '#a3b2cc', glow: '#aebdff', slot: '#0a0d18' },
};
export function drawConsole(cv, f, L, dpr) {
  const { W, H, s, height } = L,
    t = TH[f],
    R = rng(7),
    c = cv.getContext('2d');
  cv.width = W * dpr;
  cv.height = height * dpr;
  cv.style.width = W + 'px';
  cv.style.height = height + 'px';
  c.scale(dpr, dpr);
  const y0 = H - height,
    o = (b) => ({ y: (y) => y - y0, b });
  c.clearRect(0, 0, W, height);
  c.save();
  outline(c, f, L, o(4 * s));
  c.fillStyle = t.lo;
  c.shadowColor = 'rgba(0,0,0,.75)';
  c.shadowBlur = 18 * s;
  c.fill();
  c.shadowBlur = 0;
  c.restore();
  c.save();
  outline(c, f, L, o(2.2 * s));
  c.fillStyle = t.line;
  c.fill();
  c.restore();
  c.save();
  outline(c, f, L, o(0));
  c.clip();
  const g = c.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, t.a);
  g.addColorStop(0.55, t.b);
  g.addColorStop(1, t.lo);
  c.fillStyle = g;
  c.fillRect(0, 0, W, height);
  if (f === 'hut') {
    for (let i = 0; i < W * 1.4; i++) {
      c.fillStyle = `rgba(${R() < 0.5 ? '255,240,220' : '0,0,0'},${0.018 + R() * 0.04})`;
      c.fillRect(R() * W, R() * height, 10 + R() * 70, 0.7);
    } // kartáčovaný kov
    for (let i = 0; i < 26; i++) {
      const x = R() * W,
        y = height * (0.3 + R() * 0.7),
        r = (14 + R() * 60) * s,
        q = c.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, `rgba(130,62,26,${0.1 + R() * 0.12})`);
      q.addColorStop(1, 'rgba(130,62,26,0)');
      c.fillStyle = q;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const seam = (x) => {
      c.fillStyle = 'rgba(0,0,0,.55)';
      c.fillRect(x, 0, 2 * s, height);
      c.fillStyle = 'rgba(255,235,210,.1)';
      c.fillRect(x + 2 * s, 0, 1, height);
    };
    for (let x = L.left + 150 * s; x < W - L.right - 60 * s; x += 190 * s) seam(x);
    seam(L.left);
    seam(W - L.right);
    const hot = c.createLinearGradient(0, height - 9 * s, 0, height);
    hot.addColorStop(0, 'rgba(255,120,30,0)');
    hot.addColorStop(1, 'rgba(255,120,30,.5)');
    c.fillStyle = hot;
    c.fillRect(0, height - 9 * s, W, 9 * s);
  } else if (f === 'priliv') {
    for (let i = 0; i < 300; i++) {
      const x = R() * W,
        y = R() * height,
        r = (2 + R() * R() * 20) * s;
      c.strokeStyle = `rgba(90,220,205,${0.03 + R() * 0.08})`;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.stroke();
      if (R() < 0.25) {
        c.fillStyle = `rgba(120,255,230,${R() * 0.09})`;
        c.fill();
      }
    }
    for (let i = 0; i < 16; i++) {
      let x = R() * W,
        y = height + 5;
      c.strokeStyle = `rgba(213,120,150,${0.1 + R() * 0.16})`;
      c.lineWidth = (2 + R() * 4) * s;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 7; k++) {
        x += (R() - 0.5) * 34 * s;
        y -= (10 + R() * 20) * s;
        c.lineTo(x, y);
      }
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.stroke();
    }
  } else {
    const st = 46 * s;
    const P = (i, j) => {
      const q = rng(i * 131 + j * 977 + 5);
      return [i * st + (q() - 0.5) * st * 0.8, j * st + (q() - 0.5) * st * 0.8];
    };
    for (let j = -1; j < height / st + 1; j++)
      for (let i = -1; i < W / st + 1; i++)
        for (const T of [
          [P(i, j), P(i + 1, j), P(i, j + 1)],
          [P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)],
        ]) {
          const k = R(),
            hue = R();
          c.fillStyle =
            hue < 0.12
              ? `rgba(244,166,204,${0.05 + k * 0.1})`
              : hue < 0.24
                ? `rgba(164,140,240,${0.05 + k * 0.1})`
                : k < 0.5
                  ? `rgba(0,0,10,${0.05 + k * 0.3})`
                  : `rgba(210,228,255,${(k - 0.5) * 0.16})`;
          c.beginPath();
          c.moveTo(...T[0]);
          c.lineTo(...T[1]);
          c.lineTo(...T[2]);
          c.closePath();
          c.fill();
        }
  }
  // zkosená horní hrana
  c.save();
  c.globalCompositeOperation = 'source-atop';
  for (const [b, col, w] of [
    [-1.5 * s, t.hi, 2.2 * s],
    [-5 * s, 'rgba(0,0,0,.35)', 5 * s],
  ]) {
    outline(c, f, L, o(b));
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  c.restore();
  c.restore();
  // zapuštěné rámy
  const slot = (x, y, w, h, r, hole) => {
    y -= y0;
    const rr = () => {
      c.beginPath();
      c.roundRect(x - 5 * s, y - 5 * s, w + 10 * s, h + 10 * s, r + 3 * s);
    };
    c.save();
    rr();
    c.fillStyle = t.lo;
    c.fill();
    const q = c.createLinearGradient(0, y - 5 * s, 0, y + h + 5 * s);
    q.addColorStop(0, 'rgba(0,0,0,.9)');
    q.addColorStop(0.5, t.line);
    q.addColorStop(1, t.hi);
    c.lineWidth = 1.6 * s;
    c.strokeStyle = q;
    c.stroke();
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (hole) {
      c.globalCompositeOperation = 'destination-out';
      c.fill();
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = 'rgba(0,0,0,.8)';
      c.lineWidth = 2 * s;
      c.stroke();
    } else {
      c.fillStyle = t.slot;
      c.fill();
    }
    c.restore();
  };
  const rad = f === 'priliv' ? 14 * s : f === 'chor' ? 3 * s : 4 * s;
  slot(L.mapR.x, L.mapR.y, L.map, L.map, rad);
  slot(L.card.x, L.card.y, L.card.w, L.card.h, rad * 0.7);
  slot(L.por.x, L.por.y, L.por.w, L.por.h, rad, true);
  if (L.info.w > 80) slot(L.info.x, L.info.y, L.info.w, L.info.h, rad * 0.8);
  const nail = (x, y, r = 3.4 * s) => {
    y -= y0;
    if (f === 'hut') {
      const q = c.createRadialGradient(x - r * 0.4, y - r * 0.4, 0, x, y, r);
      q.addColorStop(0, '#d8b47c');
      q.addColorStop(0.6, '#7a5a34');
      q.addColorStop(1, '#20160c');
      c.fillStyle = q;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    } else if (f === 'priliv') {
      const q = c.createRadialGradient(x - r * 0.4, y - r * 0.5, 0, x, y, r * 1.2);
      q.addColorStop(0, '#ffffff');
      q.addColorStop(0.5, '#e9d7dc');
      q.addColorStop(1, '#8d6f86');
      c.fillStyle = q;
      c.beginPath();
      c.arc(x, y, r * 1.15, 0, 7);
      c.fill();
    } else {
      c.fillStyle = '#ffd9ee';
      c.beginPath();
      c.moveTo(x, y - r * 1.7);
      c.lineTo(x + r, y);
      c.lineTo(x, y + r * 1.7);
      c.lineTo(x - r, y);
      c.fill();
    }
  };
  if (L.mob) return;
  for (const q of [L.mapR, L.card])
    for (const [x, y] of [
      [q.x - 8 * s, q.y - 8 * s],
      [q.x + q.w + 8 * s, q.y - 8 * s],
      [q.x + q.w + 8 * s, q.y + q.h + 7 * s],
      [q.x - 8 * s, q.y + q.h + 7 * s],
    ])
      nail(x, y);
  for (let x = L.left + 40 * s; x < W - L.right - 30 * s; x += 95 * s) nail(x, H - L.hC + 8 * s, 2.6 * s);
}

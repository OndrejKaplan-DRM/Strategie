// Ladicí obrázek map: node tools/mapimg.mjs out/maps.ppm
import { MAPS as ALL } from '../src/data/maps.js';
import { MISSIONS } from '../src/game/missions.js';
const MAPS = process.argv.includes('-t') ? Object.fromEntries(MISSIONS.map((m) => [m.id, m.map])) : ALL;
import { buildMap } from '../src/sim/mapgen.js';
import { Nav } from '../src/sim/nav.js';
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('out', { recursive: true });
const S = 5;
for (const id in MAPS) {
  const t0 = performance.now(),
    m = buildMap(MAPS[id]),
    t1 = performance.now();
  const nav = new Nav(m.w, m.h, m.stat);
  for (const t of m.trees) nav.dyn[(t.z | 0) * m.w + (t.x | 0)] = 1;
  nav.refresh();
  const W = m.w * S,
    H = m.h * S,
    px = Buffer.alloc(W * H * 3);
  const set = (x, z, c) => {
    for (let b = 0; b < S; b++)
      for (let a = 0; a < S; a++) {
        const k = ((z * S + b) * W + x * S + a) * 3;
        px[k] = c[0];
        px[k + 1] = c[1];
        px[k + 2] = c[2];
      }
  };
  const L = [
    [30, 70, 120],
    [120, 105, 80],
    [165, 145, 105],
    [205, 185, 140],
    [235, 225, 190],
  ];
  for (let z = 0; z < m.h; z++)
    for (let x = 0; x < m.w; x++) {
      const i = z * m.w + x;
      let c = L[m.lev[i]];
      if (m.rmp[i]) c = [120, 170, 110];
      if (m.stat[i] && m.lev[i]) c = [60, 45, 45];
      if (!m.flat[i] && !m.stat[i] && !m.rmp[i]) c = c.map((v) => v * 0.85);
      set(x, z, c);
    }
  for (const t of m.trees) set(t.x | 0, t.z | 0, [255, 170, 20]);
  for (const t of m.wells)
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) set((t.x | 0) + a, (t.z | 0) + b, [60, 230, 230]);
  for (const b of m.bases)
    for (let j = -2; j < 3; j++)
      for (let i = -2; i < 3; i++)
        if (Math.abs(i) === 2 || Math.abs(j) === 2)
          set((b.x | 0) + i, (b.z | 0) + j, b.start >= 0 ? [255, 60, 60] : [240, 240, 240]);
  writeFileSync(`out/map_${id}.ppm`, Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), px]));
  const s0 = m.starts[0] || { x: 13, z: 30 },
    s1 =
      m.starts.length > 1
        ? m.starts[m.starts.length - 1]
        : { x: m.w - 14, z: id === 'pec' ? 18 : id === 'ladicky' ? 30 : 16 };
  const f = nav.field('t', [nav.nearestFree(s0.x + 4, s0.z + 4)], 2);
  const bad = m.bases.filter((b) => {
    let r = 0;
    for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (!m.flat[((b.z | 0) + j) * m.w + (b.x | 0) + i]) r++;
    return r;
  });
  const badW = m.wells.filter((b) => {
    for (let j = -1; j < 2; j++)
      for (let i = -1; i < 2; i++) if (m.stat[((b.z | 0) + j) * m.w + (b.x | 0) + i]) return true;
    return false;
  });
  const badT = m.trees.filter((t) => m.stat[(t.z | 0) * m.w + (t.x | 0)]);
  console.log(
    id,
    m.w + 'x' + m.h,
    'gen',
    (t1 - t0).toFixed(0) + 'ms',
    'cesta start–start',
    (f.dist[nav.nearestFree(s1.x - 4, s1.z - 4)] / 10).toFixed(0),
    'polí; základen',
    m.bases.length,
    'vadné základny',
    bad.map((b) => b.x + ',' + b.z).join(' ') || '-',
    'prameny',
    badW.map((b) => b.x + ',' + b.z).join(' ') || '-',
    'plane',
    badT.map((b) => b.x + ',' + b.z).join(' ') || '-'
  );
}

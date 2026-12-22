// Nejužší místo cest mezi základnami na všech mapách (počet polí): node tools/sirka.mjs
import { MAPS } from '../src/data/maps.js';
import { MISSIONS } from '../src/game/missions.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
let bad = 0;
const all = { ...MAPS, ...Object.fromEntries(MISSIONS.map((m) => ['mise ' + m.id, m.map])) };
for (const id in all) {
  const m = buildMap(structuredClone(all[id])),
    W = new World(m, [{ faction: 'hut' }], { empty: true, noEnd: true }),
    N = W.nav,
    w = m.w,
    P = m.bases.length
      ? m.bases.map((b, i) => ({ x: b.x, z: b.z, n: (b.start >= 0 ? 'start' : 'zákl') + i }))
      : [
          { x: 13, z: 30, n: 'začátek' },
          { x: 44, z: 30, n: 'L1' },
          { x: 82, z: 28, n: 'L2' },
          { x: 121, z: 34, n: 'L3' },
        ];
  // „nejširší cesta“: maximalizuje nejmenší volnost podél cesty z prvního startu
  const s = P[0],
    W1 = new Int8Array(m.w * m.h).fill(-1),
    par = new Int32Array(m.w * m.h).fill(-1),
    st = N.nearestFree(s.x, s.z),
    Q = [[], [], [], [], []];
  W1[st] = 4;
  Q[4].push(st);
  for (let k = 4; k > 0; k--)
    while (Q[k].length) {
      const c = Q[k].pop();
      if (W1[c] !== k) continue;
      for (const d of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) {
        const n = c + d;
        if (n < 0 || n >= W1.length || !N.clear[n]) continue;
        if (
          Math.abs(d) > 1 &&
          Math.abs(d) !== w &&
          (!N.clear[c + Math.sign(d) * w] || !N.clear[c + (d - Math.sign(d) * w)])
        )
          continue;
        const v = Math.min(k, N.clear[n]);
        if (v > W1[n]) {
          W1[n] = v;
          par[n] = c;
          Q[v].push(n);
        }
      }
    }
  const o = [];
  for (const p of P.slice(1)) {
    const g = N.nearestFree(p.x, p.z),
      v = W1[g];
    let c = g,
      q = -1;
    while (c >= 0) {
      if (N.clear[c] === v && c !== g) q = c;
      c = par[c];
    }
    if (v < 3) {
      o.push(`${p.n} (${p.x | 0},${p.z | 0}): ${v < 0 ? 'NEDOSTUPNÉ' : v * 2 - 1 + ' polí'} u ${q % w},${(q / w) | 0}`);
      if (v < 2) bad++;
    }
  }
  console.log(id.padEnd(16), o.length ? o.join(' | ') : 'všude aspoň 5 polí');
}
console.log('úzkých hrdel:', bad);
process.exit(bad ? 1 : 0);

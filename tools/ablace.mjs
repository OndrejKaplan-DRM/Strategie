// Která vlastnost Mistra pomáhá a která škodí: node tools/ablace.mjs '{"micro":1}' [semínka]
import { DIFFS } from '../src/sim/ai.js';
import { play } from './match.mjs';
Object.assign(DIFFS[2], JSON.parse(process.argv[2] || '{}'));
const F = ['hut', 'priliv', 'chor'],
  T = [];
let w = 0,
  n = 0;
const by = {};
for (const s of (process.argv[3] || '1,2,3,4').split(',').map(Number))
  for (const f of F) {
    const flip = (s + F.indexOf(f)) % 2,
      me = f,
      op = F[(F.indexOf(f) + s) % 3],
      r = play({
        fs: flip ? [me, op] : [op, me],
        map: s % 2 ? 'hraz' : 'zebra',
        diff: flip ? [2, 1] : [1, 2],
        seed: s * 11,
        max: 30,
      }),
      W = r.W;
    n++;
    T.push((W.t / 60).toFixed(0));
    const ok = W.over && W.over.team === (flip ? 0 : 1);
    if (ok) w++;
    by[me] = (by[me] || 0) + (ok ? 1 : 0);
  }
console.log(process.argv[2], `${w}/${n}`, JSON.stringify(by), T.join(' '));

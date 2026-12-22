// Vyhrává vyšší obtížnost nad nižší? node tools/obtiznosti.mjs [semínka]
import { play } from './match.mjs';
const fmt = (t) => `${(t / 60) | 0}:${String((t | 0) % 60).padStart(2, '0')}`,
  F = ['hut', 'priliv', 'chor'],
  N = ['Rekrut', 'Důstojník', 'Velitel', 'Stratég'];
for (const [a, b] of [
  [0, 1],
  [1, 2],
  [2, 3],
]) {
  let w = 0,
    n = 0;
  const T = [];
  for (const s of (process.argv[2] || '1,2').split(',').map(Number))
    for (const f of F) {
      const flip = (s + F.indexOf(f)) % 2,
        r = play({
          fs: [f, F[(F.indexOf(f) + s) % 3]],
          map: 'hraz',
          diff: flip ? [b, a] : [a, b],
          seed: s * 7,
          max: 32,
        }),
        W = r.W;
      n++;
      T.push(W.t);
      if (W.over && W.over.team === (flip ? 0 : 1)) w++;
    }
  console.log(`${N[b]} × ${N[a]}: vyhrál ${w}/${n}, časy ${T.map(fmt).join(' ')}`);
}

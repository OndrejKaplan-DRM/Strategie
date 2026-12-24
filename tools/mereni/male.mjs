// malé bitvy bez posil (jako v osmé minutě): různé velikosti, obě světla
import { bitva } from '/home/claude/svetlolom/tools/vojska.mjs'; import { readFileSync } from 'fs';
const N = JSON.parse(readFileSync(process.argv[2], 'utf8')), [f, g] = process.argv[3].split('-');
for (const prvni of [800, 1500, 3000]) { console.log('po ' + prvni + ' bez posil, výzkum ' + (prvni > 2000 ? 1 : 0)); console.log(''.padEnd(8) + Object.keys(N[g]).map((b) => b.padStart(7)).join(''));
  for (const a in N[f]) console.log(a.padEnd(8) + Object.keys(N[g]).map((b) => { let s = 0, n = 0; for (const faze of [0, 0.25, 0.5, 0.75]) for (const sem of [1, 2, 3]) { const o = { tech: prvni > 2000 ? 1 : 0, faze, sem, prvni, vlna: 0, vln: 1 }; s += sem % 2 ? bitva(f, N[f][a], g, N[g][b], o) : -bitva(g, N[g][b], f, N[f][a], o); n++; } return (s / n).toFixed(2).padStart(7); }).join('')); }

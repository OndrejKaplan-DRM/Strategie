// Série partií soupeř proti soupeři: node tools/serie.mjs mapa semínka [obtížnost]
import { play } from './match.mjs';
const [map = 'hraz', sd = '1,2,3', d = '2', only = ''] = process.argv.slice(2).filter((a) => !a.startsWith('--')),
  MI = process.argv.includes('--mista'), // se zahalenými místy a událostmi
  fmt = (t) => `${(t / 60) | 0}:${String((t | 0) % 60).padStart(2, '0')}`,
  win = {},
  F = ['hut', 'priliv', 'chor'];
for (const s of sd.split(',').map(Number))
  for (const [a, b] of [
    ['hut', 'priliv'],
    ['chor', 'hut'],
    ['priliv', 'chor'],
  ].filter((q) => !only || q.includes(only))) {
    const fs = s % 2 ? [a, b] : [b, a],
      r = play({ fs, map, diff: [+d, +d], seed: s, max: 45, mista: MI, udalosti: MI }),
      W = r.W,
      w = W.over ? W.players.find((p) => p.team === W.over.team).faction : 'nikdo';
    const k = [a, b].sort().join('–');
    (win[k] ||= {})[w] = (win[k][w] || 0) + 1;
    console.log(
      map,
      'sem',
      s,
      fs.join('–').padEnd(13),
      'vítěz',
      w.padEnd(7),
      fmt(W.t).padStart(6),
      '|',
      W.players
        .filter((p) => !p.neutral)
        .map((p) => `${p.faction} ${p.ai.style} vyr ${p.stat.made} zabil ${p.stat.killed} J ${Math.round(p.stat.J)}`)
        .join(' | '),
      '| krok',
      (r.ms / W.tick).toFixed(2),
      'ms max',
      r.worst.toFixed(0)
    );
  }
console.log(map, JSON.stringify(win));
void F;

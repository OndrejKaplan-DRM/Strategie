// průměrné složení vojska počítače podle minut (podíl na ceně), hodnota vojska, výzkum, těžba
import { MAPS } from '/home/claude/svetlolom/src/data/maps.js';
import { buildMap } from '/home/claude/svetlolom/src/sim/mapgen.js';
import { World } from '/home/claude/svetlolom/src/sim/world.js';
import { AI } from '/home/claude/svetlolom/src/sim/ai.js';
import { UNITS } from '/home/claude/svetlolom/src/data/units.js';
const [, , a, b, mapy, casy = '360,540,720,900,1080,1260'] = process.argv, C = casy.split(',').map(Number), sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), S = {};
for (const map of mapy.split(',')) for (const [sa, sb] of [['vyrovnany', 'vyrovnany'], ['hospodar', 'spech'], ['spech', 'hospodar'], ['hospodar', 'hospodar']]) for (const obr of [0, 1]) {
  const fs = obr ? [b, a] : [a, b], W = new World(buildMap(structuredClone(MAPS[map])), fs.map((f, i) => ({ faction: f, start: fs.length * 2 === MAPS[map].players ? i * 2 : i })), { seed: sem([1, map, a, b, sa, sb, obr].join()), style: obr ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
  let i = 0;
  while (!W.over && W.t < C.at(-1) + 1 && i < C.length) { W.step(); W.events.length = 0;
    if (W.t >= C[i]) { for (const p of W.players) if (!p.neutral) { const q = ((S[p.faction] ||= {})[C[i]] ||= { n: 0, v: 0, d: 0, hq: 0, J: 0, R: 0, up: {}, m: {}, J0: 0, R0: 0, sup: 0 }); q.n++; q.J0 += p.J; q.R0 += p.R; q.sup += p.supUsed;
        for (const u of W.units) if (u.owner === p.id && !u.dead) { if (u.def.worker) q.d++; else { const c = u.def.cost[0] + u.def.cost[1]; q.v += c; q.m[u.type] = (q.m[u.type] || 0) + c; } }
        for (const x of W.builds) if (x.owner === p.id && !x.dead && x.def.hq && x.ready) q.hq++;
        q.J += p.stat.J ?? p.stat.minedJ ?? 0; for (const k in p.done || {}) if (p.done[k]) q.up[k] = (q.up[k] || 0) + 1; } i++; } }
}
for (const f of [a, b]) for (const t of C) { const q = S[f][t]; if (!q) continue; console.log(f.padEnd(7), (t / 60).toFixed(0).padStart(3) + '. min', 'partií', q.n, 'vojsko', Math.round(q.v / q.n), 'dělníků', (q.d / q.n).toFixed(0), 'základen', (q.hq / q.n).toFixed(1), 'zázemí', (q.sup / q.n).toFixed(0), 'zásoby', Math.round(q.J0 / q.n), Math.round(q.R0 / q.n), '|', Object.entries(q.m).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${UNITS[k].name} ${Math.round((100 * v) / q.v)}`).join(', '), '|', Object.entries(q.up).filter(([k]) => !/^(kovarna|pec|sklad)/.test(k)).map(([k, v]) => `${k} ${(v / q.n).toFixed(1)}`).slice(0, 14).join(' ')); }

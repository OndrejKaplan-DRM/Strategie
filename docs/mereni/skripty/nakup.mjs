// co chce a co kupuje: node nakup.mjs a b mapa sa sb obr národ od do krok
import { MAPS } from '/home/claude/svetlolom/src/data/maps.js';
import { buildMap } from '/home/claude/svetlolom/src/sim/mapgen.js';
import { World } from '/home/claude/svetlolom/src/sim/world.js';
import { AI } from '/home/claude/svetlolom/src/sim/ai.js';
import { UNITS } from '/home/claude/svetlolom/src/data/units.js';
const [, , a, b, map, sa, sb, obr, f, od, doo, krok = '15'] = process.argv, sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7);
const o = +obr, fs = o ? [b, a] : [a, b], W = new World(buildMap(structuredClone(MAPS[map])), fs.map((q, i) => ({ faction: q, start: fs.length * 2 === MAPS[map].players ? i * 2 : i })), { seed: sem([1, map, a, b, sa, sb, o].join()), style: o ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
const A = W.ai.find((q) => q.p.faction === f), cmd = A.cmd.bind(A); let k = {};
A.cmd = (ids, c) => { const r = cmd(ids, c); if (c.t === 'train' && !UNITS[c.type].worker) k[UNITS[c.type].name] = (k[UNITS[c.type].name] || 0) + (r ? 1 : 0); if (r && (c.t === 'build' || c.t === 'research')) k['+' + (c.type || c.id)] = 1; return r; };
let n = +od, s = { J: 0, R: 0, m: 0 };
while (!W.over && W.t < +doo) { W.step(); W.events.length = 0; if (W.t < +od) { k = {}; continue; }
  s.J += A.p.J; s.R += A.p.R; s.m++;
  if (W.t >= n + +krok) { n += +krok; const v = A.bs.filter((q) => q.def.train && !q.def.hq && q.ready), m = {}; let h = 0; for (const u of A.us) { m[u.type] = (m[u.type] || 0) + u.def.cost[0] + u.def.cost[1]; h += u.def.cost[0] + u.def.cost[1]; }
    console.log(Math.round(W.t), `J ${Math.round(s.J / s.m)} R ${Math.round(s.R / s.m)} | cíl`, Object.entries(A.cil || {}).filter(([, q]) => q > 0.03).sort((x, y) => y[1] - x[1]).map(([t, q]) => `${UNITS[t].name.slice(0, 6)} ${Math.round(q * 100)}`).join(' '), '| má', h, Object.entries(m).sort((x, y) => y[1] - x[1]).map(([t, q]) => `${UNITS[t].name.slice(0, 6)} ${Math.round((q * 100) / h)}`).join(' '), '| koupil', Object.entries(k).map(([t, q]) => t + (q > 1 ? ' ' + q : '')).join(', '), '| výrobny', v.map((q) => q.type.slice(0, 4) + q.queue.length).join(' '), 'vidí', Object.entries(A.comp || {}).filter(([, q]) => q > 0.05).map(([t, q]) => `${UNITS[t].name.slice(0, 6)} ${Math.round(q * 100)}`).join(' ')); k = {}; s = { J: 0, R: 0, m: 0 }; } }

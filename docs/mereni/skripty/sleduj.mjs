// podrobný průběh jedné partie: node sleduj.mjs a b mapa sa sb obr od do [krok]
import { MAPS } from '/home/claude/svetlolom/src/data/maps.js';
import { buildMap } from '/home/claude/svetlolom/src/sim/mapgen.js';
import { World } from '/home/claude/svetlolom/src/sim/world.js';
import { AI } from '/home/claude/svetlolom/src/sim/ai.js';
import { UNITS } from '/home/claude/svetlolom/src/data/units.js';
const [, , a, b, map, sa, sb, obr, od, do_, krok = '15'] = process.argv, sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), kill = World.prototype.kill;
const Z = [{}, {}]; const fmt = (t) => `${(t / 60) | 0}:${String((t | 0) % 60).padStart(2, '0')}`;
World.prototype.kill = function (e, by) { if (!e.dead && e.kind === 'u' && !e.zv && e.owner >= 0 && e.owner < 2) { const k = (e.def.worker ? 'děl' : e.def.name) + (by ? '' : '?'); Z[e.owner][k] = (Z[e.owner][k] || 0) + 1; } return kill.call(this, e, by); };
const o = +obr, fs = o ? [b, a] : [a, b], W = new World(buildMap(structuredClone(MAPS[map])), fs.map((f, i) => ({ faction: f, start: fs.length * 2 === MAPS[map].players ? i * 2 : i })), { seed: sem([1, map, a, b, sa, sb, o].join()), style: o ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
let dal = +od;
while (!W.over && W.t < +do_) { W.step(); W.events.length = 0; if (W.t >= dal) { dal += +krok;
  console.log(fmt(W.t).padStart(5) + ' ' + W.players.filter((p) => !p.neutral).map((p, i) => { const ai = p.ai, m = {}; for (const u of W.units) if (!u.dead && u.owner === p.id && !u.def.worker && !u.zv) m[u.def.name.slice(0, 5)] = (m[u.def.name.slice(0, 5)] || 0) + 1; const c = ai.center || ai.home, h = W.map.starts[p.start]; const z = JSON.stringify(Z[i]).replace(/["{}]/g, ''); Z[i] = {}; return `${p.faction} ${ai.state.padEnd(7)} J${p.J | 0} R${p.R | 0} děl${p.count[p.F.worker] || 0} zákl${W.builds.filter((q) => q.owner === p.id && q.def.hq && q.ready).length} voj${W.armyValue(p.id)} [${Object.entries(m).map(([k, v]) => k + v).join(' ')}] od domova ${Math.hypot(c.x - h.x, c.z - h.z) | 0} světlo ${W.light.at(c.x, c.z).toFixed(1)} padlo:${z}`; }).join('\n      ')); } }

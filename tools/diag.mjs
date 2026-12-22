// Hledá zaseknuté jednotky a dlouhé kroky simulace: node tools/diag.mjs mapa a b semínko [minut]
import { MAPS } from '../src/data/maps.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { Nav } from '../src/sim/nav.js';
const [map = 'hraz', a = 'hut', b = 'priliv', seed = '1', max = '12'] = process.argv.slice(2),
  W = new World(
    buildMap(structuredClone(MAPS[map])),
    [a, b].map((f, i) => ({ faction: f, start: i })),
    { seed: +seed }
  );
W.ai = W.players.map((p) => new AI(W, p, 2));
const cost = {};
for (const k of Object.getOwnPropertyNames(Nav.prototype))
  if (k !== 'constructor' && typeof Nav.prototype[k] === 'function') {
    const f = Nav.prototype[k];
    let depth = 0;
    W.nav[k] = function (...q) {
      const t = performance.now();
      depth++;
      const r = f.apply(this, q);
      depth--;
      if (!depth) {
        const d = performance.now() - t,
          c = (cost[k] ||= { n: 0, t: 0, m: 0, s: 0 });
        c.n++;
        c.t += d;
        c.s += d;
        if (d > c.m) c.m = d;
      }
      return r;
    };
  }
const tr = new Map(),
  stuck = {},
  slow = [];
let steps = [];
while (!W.over && W.t < +max * 60) {
  for (const k in cost) cost[k].s = 0;
  const t = performance.now();
  W.step();
  const d = performance.now() - t;
  steps.push(d);
  if (d > 9)
    slow.push(
      `${W.t.toFixed(1)}s ${d.toFixed(1)}ms ` +
        Object.entries(cost)
          .filter(([, c]) => c.s > 1)
          .map(([k, c]) => k + ' ' + c.s.toFixed(1))
          .join(', ')
    );
  W.events.length = 0;
  if (W.tick % 40 === 0)
    for (const u of W.units) {
      if (u.dead || !u.def.speed) continue;
      const o = u.order,
        mv = ['move', 'amove', 'attack', 'follow', 'build', 'repair'].includes(o.t) || (o.t === 'gather' && u.gs !== 1),
        q = tr.get(u.id) || { x: u.x, z: u.z, n: 0 };
      const fighting = W.t - u.atkT < 3 || W.t - u.hurtT < 3 || u.wind > 0 || u.setup > 0.1;
      if (mv && !fighting && Math.hypot(u.x - q.x, u.z - q.z) < 0.35) q.n++;
      else q.n = 0;
      q.x = u.x;
      q.z = u.z;
      tr.set(u.id, q);
      if (q.n === 5) {
        const k = `${u.type}:${o.t}${o.t === 'gather' ? u.gs : ''}`;
        (stuck[k] ||= []).push(
          `${W.t | 0}s@${u.x.toFixed(1)},${u.z.toFixed(1)}→${(o.sx ?? o.x ?? W.get(o.id || o.res)?.x ?? 0).toFixed?.(1)},${(o.sz ?? o.z ?? W.get(o.id || o.res)?.z ?? 0).toFixed?.(1)}`
        );
      }
    }
}
steps.sort((x, y) => x - y);
console.log(
  map,
  a,
  b,
  'sem',
  seed,
  'čas',
  W.t.toFixed(0),
  '| krok medián',
  steps[steps.length >> 1].toFixed(2),
  'p99',
  steps[Math.floor(steps.length * 0.99)].toFixed(1),
  'max',
  steps[steps.length - 1].toFixed(1)
);
console.log(' dlouhé kroky', slow.length, slow.slice(0, 6).join(' | '));
console.log(
  ' nav',
  Object.entries(cost)
    .filter(([, c]) => c.t > 20)
    .map(([k, c]) => `${k} ${c.n}× ${c.t.toFixed(0)}ms max ${c.m.toFixed(1)}`)
    .join(' | ')
);
for (const k in stuck) console.log(' zaseknuté', k, stuck[k].length, stuck[k].slice(0, 5).join(' '));

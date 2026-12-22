// Pochod skupiny: jak dlouho jde první a poslední, jak se srovná a jestli se po příchodu neklepe.
import { MAPS } from '../src/data/maps.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { command } from '../src/sim/commands.js';
import { UNITS } from '../src/data/units.js';
const run = (name, list, map, from, to, t = 'move') => {
  const f = UNITS[list[0][0]].f,
    W = new World(buildMap(structuredClone(MAPS[map])), [{ faction: f }, { faction: 'hut', team: 1 }], {
      empty: true,
      noEnd: true,
      seed: 3,
      light: { lock: 1 },
    }),
    ids = [];
  for (const [t, n] of list)
    for (let i = 0; i < n; i++) {
      const g = W.nav.nearestFree(from[0] + (i % 7) * 1.2, from[1] + Math.floor(i / 7) * 1.2);
      ids.push(W.addUnit(t, 0, (g % W.map.w) + 0.5, ((g / W.map.w) | 0) + 0.5).id);
    }
  for (let i = 0; i < 40; i++) W.step();
  command(W, 0, ids, { t, x: to[0], z: to[1] });
  const arr = new Map(),
    t0 = W.t,
    us = ids.map((i) => W.get(i)),
    slow = Math.min(...us.map((u) => u.def.speed));
  let jit = 0,
    path = Math.hypot(from[0] - to[0], from[1] - to[1]);
  while (W.t - t0 < 90 && arr.size < ids.length) {
    W.step();
    W.events.length = 0;
    for (const u of us) if (!arr.has(u.id) && u.order.t === 'idle') arr.set(u.id, W.t - t0);
  }
  const a = [...arr.values()].sort((x, y) => x - y),
    P = us.map((u) => [u.x, u.z]);
  for (let i = 0; i < 100; i++) {
    W.step();
    us.forEach((u, k) => {
      jit += Math.hypot(u.x - P[k][0], u.z - P[k][1]);
      P[k] = [u.x, u.z];
    });
  }
  const cx = us.reduce((s, u) => s + u.x, 0) / us.length,
    cz = us.reduce((s, u) => s + u.z, 0) / us.length,
    sp = Math.sqrt(us.reduce((s, u) => s + (u.x - cx) ** 2 + (u.z - cz) ** 2, 0) / us.length);
  let ov = 0;
  for (let i = 0; i < us.length; i++)
    for (let j = i + 1; j < us.length; j++)
      if (
        !us[i].def.air &&
        !us[j].def.air &&
        Math.hypot(us[i].x - us[j].x, us[i].z - us[j].z) < (us[i].r + us[j].r) * 0.75
      )
        ov++;
  console.log(
    `${name.padEnd(26)} došlo ${a.length}/${ids.length}, první ${a[0]?.toFixed(1)} s, poslední ${a[a.length - 1]?.toFixed(1)} s (vzdušnou čarou by nejpomalejší šel ${(path / slow).toFixed(1)} s), střed od cíle ${Math.hypot(cx - to[0], cz - to[1]).toFixed(1)}, rozptyl ${sp.toFixed(1)}, klepání ${(jit / us.length / 5).toFixed(3)} pole/s, překryvů ${ov}`
  );
};
run('40 nýtařů přes rampu', [['nytar', 40]], 'hraz', [16, 18], [48, 34]);
run(
  'smíšené vojsko Wolframu',
  [
    ['nytar', 20],
    ['topic', 6],
    ['beran', 5],
    ['houfnice', 4],
    ['vyhen', 1],
  ],
  'hraz',
  [16, 18],
  [48, 34]
);
run('60 hejn', [['hejno', 60]], 'zebra', [38, 24], [38, 76]);
run(
  'Axiom s kolosy',
  [
    ['tenor', 14],
    ['sopran', 12],
    ['kanon', 4],
    ['fuga', 6],
    ['requiem', 2],
  ],
  'zrcadlo',
  [20, 56],
  [56, 88]
);
run(
  'Želvy a ježovky',
  [
    ['zelva', 8],
    ['jezovka', 24],
  ],
  'kotel',
  [20, 20],
  [64, 50]
);

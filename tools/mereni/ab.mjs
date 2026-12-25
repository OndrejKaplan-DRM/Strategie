// A/B dvou chování soupeře: strana O má navíc A, druhá B. node ab.mjs dvojice mapy semínka '{A}' '{B}' [úroveň]
import { MAPS } from '/home/claude/svetlolom/src/data/maps.js';
import { buildMap } from '/home/claude/svetlolom/src/sim/mapgen.js';
import { World } from '/home/claude/svetlolom/src/sim/world.js';
import { AI } from '/home/claude/svetlolom/src/sim/ai.js';
import { uprav } from '/home/claude/svetlolom/tools/uprava.mjs';
const arg = process.argv.slice(2); uprav(arg);
const [dv, mapy, sem, a = '{}', b = '{}', d = '2'] = arg, A = JSON.parse(a), B = JSON.parse(b);
const V = {}, T = [];
for (const s of sem.split(',').map(Number)) for (const map of mapy.split(',')) for (const q of dv.split(',')) for (const obr of [0, 1]) {
  const [x, y] = q.split('-'), otoc = (l) => (obr ? [l[1], l[0]] : l), O = obr ? 1 : 0, m = MAPS[map],
    seed = [...[s, map, q, obr].join()].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7),
    W = new World(buildMap(structuredClone(m)), otoc([x, y]).map((f, i) => ({ faction: f, start: m.players === 4 ? i * 2 : i })), { seed, mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p, i) => { const q = new AI(W, p, +d); const Z = i === O ? A : B; q.D = { ...q.D, ...Z };
    for (const [co, kl] of [['tech', 'techOd'], ['lab', 'labOd'], ['well', 'wellOd']]) if (Z[kl]) { const e = q.plan.find((e) => e[0] === q.F[co]); if (e) e[2] = Z[kl]; }
    q.plan.sort((a, b) => a[2] - b[2]); return q; });
  while (!W.over && W.t < 2400) { W.step(); W.events.length = 0; }
  const v = W.over ? (W.over.team === O ? 0 : 1) : 2;
  for (const k of [q, 'vse']) (V[k] ||= [0, 0, 0])[v]++;
  T.push(W.t); console.log(JSON.stringify({ q, map, obr, s, v, t: Math.round(W.t) }));
}
T.sort((x, y) => x - y);
console.log('# A : B : bez vítěze', JSON.stringify(V), 'medián', (T[T.length >> 1] / 60).toFixed(1));

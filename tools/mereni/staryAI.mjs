// nový soupeř proti soupeři z náhledu 2.4.0-nahled.1 na stejné obtížnosti, stejný národ proti sobě; node staryAI.mjs mapy semínka obtížnost
import { MAPS } from '../../src/data/maps.js';
import { buildMap } from '../../src/sim/mapgen.js';
import { World } from '../../src/sim/world.js';
import { AI } from '../../src/sim/ai.js';
const { AI: STARY } = await import((process.env.STARY || '/tmp/stary') + '/src/sim/ai.js'); // starší verze: git worktree add /tmp/stary <commit>
import { DIFFS } from '../../src/sim/ai_plany.js';
const [, , mapy, sem, d = '1', zmena = '{}'] = process.argv, semeno = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), V = {};
Object.assign(DIFFS[+d], JSON.parse(zmena));
for (const s of sem.split(',')) for (const map of mapy.split(',')) for (const f of ['hut', 'priliv', 'chor']) for (const o of [0, 1]) {
  const W = new World(buildMap(structuredClone(MAPS[map])), [0, 1].map((i) => ({ faction: f, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: semeno([s, map, f, o].join()), mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p, i) => new (i === o ? AI : STARY)(W, p, +d));
  while (!W.over && W.t < 2400) { W.step(); W.events.length = 0; }
  if (W.over) { const v = W.over.team === o ? 0 : 1; (V[f] ||= [0, 0])[v]++; (V.vše ||= [0, 0])[v]++; }
}
console.log(`obtížnost ${d}, nový : starý`, JSON.stringify(V));

// útoky Důstojníka: kdy a jak silné, nový proti starému (proti sobě ve stejné partii, stejný národ); node vlny.mjs mapy semínka obtížnost změna
import { MAPS } from '../../src/data/maps.js';
import { buildMap } from '../../src/sim/mapgen.js';
import { World } from '../../src/sim/world.js';
import { AI } from '../../src/sim/ai.js';
const { AI: STARY } = await import((process.env.STARY || '/tmp/stary') + '/src/sim/ai.js'); // starší verze: git worktree add /tmp/stary <commit>
import { DIFFS } from '../../src/sim/ai_plany.js';
const [, , mapy, sem, d = '1', zmena = '{}'] = process.argv, semeno = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), S = { nový: [], starý: [] }, V = [0, 0], A = {};
Object.assign(DIFFS[+d], JSON.parse(zmena));
for (const s of sem.split(',')) for (const map of mapy.split(',')) for (const f of ['hut', 'priliv', 'chor']) for (const o of [0, 1]) {
  const W = new World(buildMap(structuredClone(MAPS[map])), [0, 1].map((i) => ({ faction: f, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: semeno([s, map, f, o].join()), mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p, i) => new (i === o ? AI : STARY)(W, p, +d));
  const st = ['', ''], n = [0, 0];
  while (!W.over && W.t < 1200) { W.step(); W.events.length = 0; if (W.tick % 10) continue; W.ai.forEach((ai, i) => { if (ai.state === 'attack' && st[i] !== 'attack') { const k = i === o ? 'nový' : 'starý'; (S[k][n[i]] ||= []).push([W.t, ai.startPow]); n[i]++; } st[i] = ai.state; });
    if (W.tick % 3600 === 0) W.players.forEach((p, i) => { if (!p.neutral) { const k = i === o ? 'nový' : 'starý', m = W.t / 60; ((A[m] ||= {})[k] ||= []).push(W.armyValue(p.id)); } }); }
  if (W.over) V[W.over.team === o ? 0 : 1]++;
}
const pr = (l) => l.reduce((a, b) => a + b, 0) / l.length;
for (const k in S) console.log(k.padEnd(6), S[k].slice(0, 5).map((l, i) => `${i + 1}. útok ${(pr(l.map((q) => q[0])) / 60).toFixed(1)} min síla ${Math.round(pr(l.map((q) => q[1])))} (${l.length})`).join(' | '));
console.log('vojsko', Object.entries(A).map(([m, q]) => `${m}. min ${Math.round(pr(q.nový))} : ${Math.round(pr(q.starý))}`).join(' | '), '| do 20 minut vyhrál nový', V[0], 'starý', V[1]);

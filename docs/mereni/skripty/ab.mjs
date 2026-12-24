// nový soupeř (repo) proti jiné verzi (STARY=/tmp/ai0), stejný národ proti sobě: node ab.mjs mapy semínka obtížnost [národy]
const S0 = '/home/claude/svetlolom/src', S1 = (process.env.STARY || '/tmp/ai0') + '/src';
const { MAPS } = await import(S0 + '/data/maps.js'), { buildMap } = await import(S0 + '/sim/mapgen.js'), { World } = await import(S0 + '/sim/world.js'), { AI } = await import(S0 + '/sim/ai.js'), { AI: STARY } = await import(S1 + '/sim/ai.js');
const [, , mapy, sem, d = '2', nar = 'hut,priliv,chor'] = process.argv, semeno = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), V = {};
for (const s of sem.split(',')) for (const map of mapy.split(',')) for (const f of nar.split(',')) for (const sty of ['vyrovnany', 'spech', 'hospodar']) for (const o of [0, 1]) {
  const W = new World(buildMap(structuredClone(MAPS[map])), [0, 1].map((i) => ({ faction: f, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: semeno([s, map, f, sty, o].join()), style: [sty, sty], mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p, i) => new (i === o ? AI : STARY)(W, p, +d));
  while (!W.over && W.t < 2400) { W.step(); W.events.length = 0; }
  if (W.over) { const v = W.over.team === o ? 0 : 1; (V[f] ||= [0, 0])[v]++; (V[sty] ||= [0, 0])[v]++; (V.vše ||= [0, 0])[v]++; }
}
console.log(`obtížnost ${d}, nový : starý`, JSON.stringify(V));

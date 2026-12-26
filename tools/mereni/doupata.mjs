const SRC = new URL('../../src', import.meta.url).pathname;
const { MAPS } = await import(SRC + '/data/maps.js'), { buildMap } = await import(SRC + '/sim/mapgen.js'), { World } = await import(SRC + '/sim/world.js');
for (const map of ['hraz', 'zrcadlo', 'zebra', 'acheron', 'lethe', 'kotel', 'lambda']) {
  const W = new World(buildMap(structuredClone(MAPS[map])), ['hut', 'chor'].map((f, i) => ({ faction: f, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: 5, mista: true, udalosti: true, zver: true });
  const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), s = W.map.starts[0], B = W.map.bases.map((b) => ({ x: b.x, z: b.z, d: d(b, s) })).sort((a, b) => a.d - b.d).slice(0, 4);
  console.log(map, W.map.w + '×' + W.map.h, 'start', s.x | 0, s.z | 0, '| nejbližší ložiska:', B.map((b) => { const st = W.stada.filter((q) => W.get(q.ids[0])?.def.zver === 'drava').map((q) => ({ v: Math.hypot(q.hx - b.x, q.hz - b.z), n: q.ids.length, t: W.get(q.ids[0]).type })).sort((p, q) => p.v - q.v)[0], m = W.mista.map((q) => ({ v: d(q, b), k: q.k })).sort((p, q) => p.v - q.v)[0]; return `[${b.x | 0},${b.z | 0} od startu ${b.d | 0}; dravec ${st ? st.v.toFixed(0) + ' (' + st.n + '× ' + st.t + ')' : '-'}; zahalené ${m ? m.v.toFixed(0) + ' ' + m.k : '-'}]`; }).join(' '));
}

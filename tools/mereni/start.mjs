// začátek partie: dělníci, zázemí, stavby; node start.mjs a b mapa sa sb obr národ do krok
const SRC = new URL('../../src', import.meta.url).pathname;
const { MAPS } = await import(SRC + '/data/maps.js'), { buildMap } = await import(SRC + '/sim/mapgen.js'), { World } = await import(SRC + '/sim/world.js'), { AI } = await import(SRC + '/sim/ai.js');
const [, , a, b, map, sa, sb, obr, f, do_, krok] = process.argv, sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), o = +obr, fs = o ? [b, a] : [a, b];
const W = new World(buildMap(structuredClone(MAPS[map])), fs.map((q, i) => ({ faction: q, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: sem([1, map, a, b, sa, sb, o].join()), style: o ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
const p = W.players.find((q) => q.faction === f), cmd = p.ai.cmd.bind(p.ai); let log = [];
p.ai.cmd = (ids, c) => { const r = cmd(ids, c); if (['build', 'train', 'research'].includes(c.t)) log.push((r === true || r === '' || r == null ? '+' : 'NE(' + r + ')') + (c.type || c.id)); return r; };
let dal = 0;
while (!W.over && W.t < +do_) { W.step(); W.events.length = 0; if (W.t >= dal) { dal += +krok;
  const m = {}; for (const q of log) m[q] = (m[q] || 0) + 1; log = [];
  console.log(W.t.toFixed(0).padStart(4), 'J', p.J | 0, 'zázemí', p.supUsed + '/' + p.supMax, 'děl', p.ai.ws?.length, 'staví', p.ai.ws?.filter((u) => ['build', 'construct', 'repair'].includes(u.order.t)).length, W.builds.filter((q) => q.owner === p.id && !q.dead).map((q) => q.type.slice(0, 5) + (q.ready ? '' : ' ' + Math.round(100 * q.prog) + '%') + (q.queue.length ? '[' + q.queue.length + ']' : '')).join(' '), '|', Object.entries(m).map(([k, v]) => k + (v > 1 ? '×' + v : '')).join(' ')); } }

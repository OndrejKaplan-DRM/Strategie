// co se stane, když počítač otevře hnízdo: hodnota vojska před a po, kolik stráží přežilo, kolik dělníků padlo
const SRC = new URL('../../src', import.meta.url).pathname;
const { MAPS } = await import(SRC + '/data/maps.js'), { buildMap } = await import(SRC + '/sim/mapgen.js'), { World } = await import(SRC + '/sim/world.js'), { AI } = await import(SRC + '/sim/ai.js');
const [, , mapy] = process.argv, sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), S = {};
for (const map of mapy.split(',')) for (const [a, b] of [['hut', 'priliv'], ['priliv', 'chor'], ['chor', 'hut']]) for (const [sa, sb] of [['vyrovnany', 'vyrovnany'], ['hospodar', 'spech'], ['spech', 'hospodar']]) for (const obr of [0, 1]) {
  const fs = obr ? [b, a] : [a, b], W = new World(buildMap(structuredClone(MAPS[map])), fs.map((f, i) => ({ faction: f, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: sem([1, map, a, b, sa, sb, obr].join()), style: obr ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
  const ev = []; let pr = {};
  while (!W.over && W.t < 420) { for (const p of W.players) if (!p.neutral) pr[p.id] = W.armyValue(p.id); W.step(); for (const e of W.events) if (e.e === 'misto' && e.k === 'hnizdo') ev.push({ m: W.mista.find((m) => m.id === e.id), o: e.owner, t: W.t, v: pr[e.owner], d: W.units.filter((u) => !u.dead && u.owner === e.owner && u.def.worker).length, blizko: W.units.filter((u) => !u.dead && u.owner === e.owner && !u.def.worker && Math.hypot(u.x - e.x, u.z - e.z) < 9).reduce((q, u) => q + u.def.cost[0] + u.def.cost[1], 0) }); W.events.length = 0;
    for (const e of ev) if (!e.x && W.t > e.t + 45) { e.x = 1; const f = W.players[e.o].faction, q = ((S[f] ||= []), S[f]); q.push([map, obr, Math.round(e.t), 'u hnízda', e.blizko, 'vojsko', e.v, '→', W.armyValue(e.o), 'stráží živých', e.m.hlida ? e.m.hlida.filter((id) => W.get(id)).length : 0, 'dělníci', e.d, '→', W.units.filter((u) => !u.dead && u.owner === e.o && u.def.worker).length].join(' ')); } }
}
for (const f in S) { console.log(f, S[f].length); for (const l of S[f]) console.log('  ', l); }

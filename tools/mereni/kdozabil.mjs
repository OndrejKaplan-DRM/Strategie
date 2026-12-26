// kdo zabíjí dělníky: node kdozabil.mjs a b mapy do
const SRC = new URL('../../src', import.meta.url).pathname;
const { MAPS } = await import(SRC + '/data/maps.js'), { buildMap } = await import(SRC + '/sim/mapgen.js'), { World } = await import(SRC + '/sim/world.js'), { AI } = await import(SRC + '/sim/ai.js');
const [, , a, b, mapy, do_ = '420'] = process.argv, sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), kill = World.prototype.kill, S = {}, L = []; let n = 0;
World.prototype.kill = function (e, by) { if (!e.dead && !e.zv && e.owner >= 0 && e.def.worker && this.hl) { const p = this.players[e.owner], h = this.map.starts[p.start], k = p.faction + ' ← ' + (by ? (by.zv ? 'zvěř ' + by.zv.druh ?? by.type : by.owner === e.owner ? 'sám' : this.players[by.owner]?.neutral ? 'neutrál ' + by.type : 'nepřítel ' + (by.type || by.kind)) : 'nic') ; S[k] = (S[k] || 0) + 1; L.push([k, this.t | 0, e.order.t, (Math.hypot(e.x - h.x, e.z - h.z)) | 0, by?.type, by?.zv && JSON.stringify(by.zv).slice(0, 80)]); } return kill.call(this, e, by); };
for (const map of mapy.split(',')) for (const [sa, sb] of [['vyrovnany', 'vyrovnany'], ['hospodar', 'spech'], ['spech', 'hospodar'], ['hospodar', 'hospodar']]) for (const obr of [0, 1]) {
  const fs = obr ? [b, a] : [a, b], W = new World(buildMap(structuredClone(MAPS[map])), fs.map((f, i) => ({ faction: f, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: sem([1, map, a, b, sa, sb, obr].join()), style: obr ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2)); W.hl = 1; n++;
  while (!W.over && W.t < +do_) { W.step(); W.events.length = 0; }
}
console.log('partií', n); for (const [k, v] of Object.entries(S).sort((x, y) => y[1] - x[1])) console.log((v / n).toFixed(1), k);
for (const l of L.filter((q) => !/nepřítel/.test(q[0])).slice(0, 40)) console.log(l.join(' '));

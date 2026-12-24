// rozpočet národů v čase: vytěženo, za co utraceno, co ztraceno a co zničeno (jen partie, které v daný čas ještě běží)
import { MAPS } from '/home/claude/svetlolom/src/data/maps.js';
import { buildMap } from '/home/claude/svetlolom/src/sim/mapgen.js';
import { World } from '/home/claude/svetlolom/src/sim/world.js';
import { AI } from '/home/claude/svetlolom/src/sim/ai.js';
import { UPGRADES } from '/home/claude/svetlolom/src/data/upgrades.js';
const [, , a, b, mapy, casy = '360,540,720,900,1080'] = process.argv, C = casy.split(',').map(Number), sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), kill = World.prototype.kill;
const kat = (e) => (e.kind === 'u' ? (e.def.worker ? 'dělníci' : e.def.naklad ? 'nosiče' : 'vojsko') : e.def.hq ? 'centrály' : e.def.tower || e.def.posadka ? 'věže' : e.def.sup ? 'zázemí' : e.def.well ? 'jímky' : 'výrobny'), cena = (e) => e.def.cost[0] + e.def.cost[1];
World.prototype.kill = function (e, by) { if (!e.dead && !e.zv && e.owner >= 0 && this.Z?.[e.owner]) { const z = this.Z[e.owner]; z[kat(e)] = (z[kat(e)] || 0) + cena(e); if (by && this.Z[by.owner] && by.owner !== e.owner) this.K[by.owner][kat(e)] = (this.K[by.owner][kat(e)] || 0) + cena(e); } return kill.call(this, e, by); };
const S = {};
for (const map of mapy.split(',')) for (const [sa, sb] of [['vyrovnany', 'vyrovnany'], ['hospodar', 'spech'], ['spech', 'hospodar'], ['hospodar', 'hospodar']]) for (const obr of [0, 1]) {
  const fs = obr ? [b, a] : [a, b], W = new World(buildMap(structuredClone(MAPS[map])), fs.map((f, i) => ({ faction: f, start: fs.length * 2 === MAPS[map].players ? i * 2 : i })), { seed: sem([1, map, a, b, sa, sb, obr].join()), style: obr ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2)); W.Z = W.players.map(() => ({})); W.K = W.players.map(() => ({}));
  let i = 0;
  while (!W.over && i < C.length) { W.step(); W.events.length = 0;
    if (W.t >= C[i]) { for (const p of W.players) if (!p.neutral) { const q = ((S[p.faction] ||= {})[C[i]] ||= { n: 0, J: 0, R: 0, u: {}, z: {}, k: {}, zas: 0, up: 0 }); q.n++; q.J += p.stat.J; q.R += p.stat.R; q.zas += p.J + p.R;
        const m = {}; for (const e of [...W.units, ...W.builds]) if (e.owner === p.id && !e.dead && !e.zv) m[kat(e)] = (m[kat(e)] || 0) + cena(e);
        for (const k of new Set([...Object.keys(m), ...Object.keys(W.Z[p.id])])) q.u[k] = (q.u[k] || 0) + (m[k] || 0) + (W.Z[p.id][k] || 0);
        for (const k in W.Z[p.id]) q.z[k] = (q.z[k] || 0) + W.Z[p.id][k]; for (const k in W.K[p.id]) q.k[k] = (q.k[k] || 0) + W.K[p.id][k];
        for (const t of p.tech) q.up += UPGRADES[t].cost[0] + UPGRADES[t].cost[1]; } i++; } }
}
const vyp = (o, n) => Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${Math.round(v / n)}`).join(', ');
for (const t of C) for (const f of [a, b]) { const q = S[f]?.[t]; if (q) console.log(`${(t / 60).toFixed(0).padStart(2)}. min ${f.padEnd(6)} (${q.n}) těžba ${Math.round(q.J / q.n)}+${Math.round(q.R / q.n)} zásoby ${Math.round(q.zas / q.n)} výzkum ${Math.round(q.up / q.n)} | utraceno: ${vyp(q.u, q.n)} | ztraceno: ${vyp(q.z, q.n)} | zničil: ${vyp(q.k, q.n)}`); }

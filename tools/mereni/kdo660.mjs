// kdo koho a kde: ztráty vojska podle místa (u vlastní základny, u cizí, v poli) a účinnost druhů; node kdo.mjs a b mapy [bezvysadku] [bezzvere] [uprav={…}]
import { MAPS } from '/home/claude/svetlolom/src/data/maps.js';
import { buildMap } from '/home/claude/svetlolom/src/sim/mapgen.js';
import { World } from '/home/claude/svetlolom/src/sim/world.js';
import { AI } from '/home/claude/svetlolom/src/sim/ai.js';
import { UNITS } from '/home/claude/svetlolom/src/data/units.js';
const [, , a, b, mapy, ...volby] = process.argv, sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), kill = World.prototype.kill;
if (volby.includes('bezvysadku')) { AI.prototype.chceNosic = () => false; AI.prototype.vysadek = () => {}; }
for (const v of volby) if (v.startsWith('uprav=')) for (const [k, x] of Object.entries(JSON.parse(v.slice(6)))) { const c = k.split('.'), p = c.pop(); let o = UNITS[c.shift()]; for (const q of c) o = o[q] ||= {}; o[p] = x; }
const cena = (e) => e.def.cost[0] + e.def.cost[1], M = {}, T = {}, V = {};
const jm = (e) => (e ? (e.zv ? 'zvěř' : e.owner < 0 ? 'nikdo' : e.def.name || e.type) : '?');
World.prototype.kill = function (e, by) {
  if (!e.dead && e.kind === 'u' && !e.zv && e.owner >= 0 && !this.players[e.owner].neutral && !e.def.worker) {
    const p = this.players[e.owner]; let my = 1e9, ci = 1e9;
    for (const q of this.builds) if (!q.dead && q.def.hq) { const d = Math.hypot(q.x - e.x, q.z - e.z); if (q.owner === e.owner) my = Math.min(my, d); else if (q.owner >= 0) ci = Math.min(ci, d); }
    const kde = my < 26 && my < ci ? 'doma' : ci < 26 ? 'u cizích' : 'v poli', f = p.faction, c = cena(e), t = Math.min(3, Math.floor(this.t / 300));
    ((M[f] ||= {})[kde] ||= [0, 0, 0, 0])[t] += c;
    const z = by && (by.neutral || by.owner < 0 || this.players[by.owner]?.neutral || by.zv) ? 'cizí nikoho' : by ? 'soupeř' : 'jiné'; ((V[f] ||= {})[z] ||= 0); V[f][z] += c;
    const L = ((T[f] ||= {})[e.type] ||= { ztr: 0, zab: 0, stoji: 0 }); L.ztr += c;
    if (by && by.owner >= 0 && by.owner !== e.owner && !this.players[by.owner].neutral) { const g = this.players[by.owner].faction, k = by.kind === 'b' ? 'stavby' : by.type; ((T[g] ||= {})[k] ||= { ztr: 0, zab: 0, stoji: 0 }).zab += c; }
  }
  return kill.call(this, e, by);
};
let n = 0, vit = {};
for (const map of mapy.split(',')) for (const [sa, sb] of [['vyrovnany', 'vyrovnany'], ['hospodar', 'spech'], ['spech', 'hospodar'], ['hospodar', 'hospodar']]) for (const obr of [0, 1]) {
  const fs = obr ? [b, a] : [a, b], W = new World(buildMap(structuredClone(MAPS[map])), fs.map((f, i) => ({ faction: f, start: fs.length * 2 === MAPS[map].players ? i * 2 : i })), { seed: sem([1, map, a, b, sa, sb, obr].join()), style: obr ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
  while (!W.over && W.t < 660) { W.step(); W.events.length = 0; }
  n++; if (W.over) { const f = W.players.find((p) => p.team === W.over.team).faction; vit[f] = (vit[f] || 0) + 1; }
  for (const u of W.units) if (!u.dead && u.owner >= 0 && !u.zv && !W.players[u.owner].neutral && !u.def.worker) ((T[W.players[u.owner].faction] ||= {})[u.type] ||= { ztr: 0, zab: 0, stoji: 0 }).stoji += cena(u);
}
console.log('partií', n, 'výhry', JSON.stringify(vit));
for (const f of [a, b]) { console.log(`\n${f}: ztráty vojska podle místa (0–5, 5–10, 10–15, 15+ min):`); for (const k in M[f]) console.log('  ' + k.padEnd(10), M[f][k].map((v) => String(Math.round(v / n)).padStart(6)).join(''), ' celkem', Math.round(M[f][k].reduce((x, y) => x + y) / n));
  console.log('  zabil je:', Object.entries(V[f]).map(([k, v]) => `${k} ${Math.round(v / n)}`).join(', '));
  console.log('  druh        utraceno  zabil  poměr'); for (const [k, v] of Object.entries(T[f]).sort((x, y) => y[1].ztr + y[1].stoji - x[1].ztr - x[1].stoji)) console.log('  ' + (UNITS[k]?.name || k).padEnd(12), String(Math.round((v.ztr + v.stoji) / n)).padStart(7), String(Math.round(v.zab / n)).padStart(7), ((v.zab / (v.ztr + v.stoji || 1)).toFixed(2)).padStart(7)); }

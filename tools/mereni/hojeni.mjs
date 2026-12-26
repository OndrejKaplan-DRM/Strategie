import { play } from '../match.mjs';
const [mapy='hraz,zebra', sem='1', kdy='600,900,1200'] = process.argv.slice(2);
const S = {};
const T = kdy.split(',').map(Number);
import { World } from '../../src/sim/world.js';
const kr = World.prototype.step;
World.prototype.step = function () { const r = kr.call(this); for (const t of T) if (Math.abs(this.t - t) < 0.026 && !(this.zap ||= {})[t]) { this.zap[t] = 1; for (const p of this.players) if (!p.neutral) { const v = this.units.filter((u) => !u.dead && u.owner === p.id && u.type !== p.F.worker).reduce((q, u) => q + u.def.cost[0] + u.def.cost[1], 0); ((S[p.faction] ||= {})[t] ||= []).push([p.hojeno || 0, v, p.stat.J + p.stat.R]); } } return r; };
for (const map of mapy.split(',')) for (const s of sem.split(',')) for (const [a, b] of [['hut','priliv'],['priliv','chor'],['chor','hut']]) for (const st of [['vyrovnany','vyrovnany'],['spech','vyrovnany'],['vyrovnany','spech']])
  play({ fs: [a, b], style: st, map, diff: [2, 2], seed: +s * 97 + a.length * 13 + st[0].length, max: Math.max(...T) / 60 + 0.1, mista: true, udalosti: true, zver: true });
for (const f in S) for (const t of T) { const l = S[f][t] || []; if (l.length) console.log(f.padEnd(7), (t / 60) + '. min', 'zahojeno', Math.round(l.reduce((q, x) => q + x[0], 0) / l.length), 'vojsko', Math.round(l.reduce((q, x) => q + x[1], 0) / l.length), 'vytěženo', Math.round(l.reduce((q, x) => q + x[2], 0) / l.length), 'n', l.length); }

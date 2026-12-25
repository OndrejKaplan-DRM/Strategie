// jedna dvojice a otevření, víc map a semínek: [SRC=/cesta/src] node dvoj.mjs a b sa sb mapy semínka [uprav={…}]
import { availableParallelism } from 'node:os'; import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
const S0 = process.env.SRC || new URL('../../src', import.meta.url).pathname;
if (isMainThread) {
  const [, , a, b, sa, sb, mapy, sem] = process.argv, u = (process.argv[8] || '').replace('uprav=', ''), l = [];
  for (const s of sem.split(',')) for (const m of mapy.split(',')) for (const st of sa.split('+')) for (const sj of sb.split('+')) for (const o of [0, 1]) l.push([a, b, st, sj, m, s, o]);
  const V = [], N = availableParallelism(); let i = 0;
  await Promise.all(Array.from({ length: N }, () => new Promise((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: { u } }), dal = () => (i < l.length ? w.postMessage(l[i++]) : (w.postMessage(null), ok())); w.on('message', (v) => { V.push(v); dal(); }); w.on('error', (e) => { console.error(e); ok(); }); dal(); })));
  const n = V.filter((v) => v.v), q = (f) => (V.reduce((s, v) => s + f(v), 0) / V.length);
  console.log(`${process.env.JMENO || ''} ${a} ${sa} × ${b} ${sb}: ${n.filter((v) => v.v === a).length}/${n.length} | zničil:ztratil ${(Math.exp(q((v) => Math.log((v.z[b] + 100) / (v.z[a] + 100))))).toFixed(2)} | délka ${(q((v) => v.t) / 60).toFixed(1)} min`);
} else {
  const { MAPS } = await import(S0 + '/data/maps.js'), { buildMap } = await import(S0 + '/sim/mapgen.js'), { World } = await import(S0 + '/sim/world.js'), { AI } = await import(S0 + '/sim/ai.js');
  if (workerData.u) { const { UNITS } = await import(S0 + '/data/units.js'), { FACTIONS } = await import(S0 + '/data/factions.js'), { UPGRADES } = await import(S0 + '/data/upgrades.js'); const Z = JSON.parse(workerData.u); for (const k in Z) { const [kdo, ...c] = k.split('.'), p = c.pop(); let o = UNITS[kdo] || FACTIONS[kdo] || UPGRADES[kdo]; for (const q of c) o = o[q] ||= {}; o[p] = Z[k]; } }
  const sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), kill = World.prototype.kill;
  World.prototype.kill = function (e, by) { if (!e.dead && !e.zv && e.owner >= 0 && this.Z) this.Z[e.owner] = (this.Z[e.owner] || 0) + e.def.cost[0] + e.def.cost[1]; return kill.call(this, e, by); };
  parentPort.on('message', (m) => { if (!m) return process.exit(0); const [a, b, sa, sb, map, s, o] = m, fs = o ? [b, a] : [a, b];
    const W = new World(buildMap(structuredClone(MAPS[map])), fs.map((f, i) => ({ faction: f, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: sem([s, map, a, b, sa, sb, o].join()), style: o ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
    W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2)); W.Z = [];
    while (!W.over && W.t < 2700) { W.step(); W.events.length = 0; if (!W.zz && W.t > 780) W.zz = [...W.Z]; }
    const Z = W.zz || W.Z, vit = W.over ? W.players.find((p) => p.team === W.over.team)?.faction : null, z = {}; W.players.forEach((p, i) => { if (!p.neutral) z[p.faction] = Z[i] || 0; });
    parentPort.postMessage({ v: vit, t: W.t, z }); });
}

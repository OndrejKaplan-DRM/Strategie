// rychlé srovnání: partie jen do zadané vteřiny, poměr zničeného a ztraceného a poměr majetku i s chybou
// [SRC=…] [JMENO=…] node rychle.mjs a b sa sb mapy semínka do [uprav={…}]
import { availableParallelism } from 'node:os'; import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
const S0 = process.env.SRC || new URL('../../src', import.meta.url).pathname;
if (isMainThread) {
  const [, , a, b, sa, sb, mapy, sem, doo = '660'] = process.argv, u = (process.argv[9] || '').replace('uprav=', ''), l = [], t0 = Date.now();
  for (const s of sem.split(',')) for (const m of mapy.split(',')) for (const st of sa.split('+')) for (const sj of sb.split('+')) for (const o of [0, 1]) l.push([a, b, st, sj, m, s, o]);
  const V = []; let i = 0;
  await Promise.all(Array.from({ length: availableParallelism() }, () => new Promise((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: { u, doo: +doo } }), dal = () => (i < l.length ? w.postMessage(l[i++]) : (w.postMessage(null), ok())); w.on('message', (v) => { V.push(v); dal(); }); w.on('error', (e) => { console.error(e); ok(); }); dal(); })));
  const st = (f) => { const x = V.map(f), m = x.reduce((s, v) => s + v, 0) / x.length, s = Math.sqrt(x.reduce((q, v) => q + (v - m) ** 2, 0) / x.length / x.length); return `${Math.exp(m).toFixed(2)} (${Math.exp(m - 1.96 * s).toFixed(2)}–${Math.exp(m + 1.96 * s).toFixed(2)})`; };
  const kon = V.filter((v) => v.v);
  console.log(`${(process.env.JMENO || 'základ').padEnd(22)} ${a}×${b} n ${V.length} | zničil:ztratil ${st((v) => Math.log((v.z[b] + 150) / (v.z[a] + 150)))} | majetek ${st((v) => Math.max(-1.6, Math.min(1.6, Math.log(v.m[a] / v.m[b]))))} | už rozhodnuto ${kon.filter((v) => v.v === a).length}:${kon.filter((v) => v.v === b).length} | ${Math.round((Date.now() - t0) / 1000)} s`);
} else {
  const { MAPS } = await import(S0 + '/data/maps.js'), { buildMap } = await import(S0 + '/sim/mapgen.js'), { World } = await import(S0 + '/sim/world.js'), { AI } = await import(S0 + '/sim/ai.js');
  if (workerData.u) { const { UNITS } = await import(S0 + '/data/units.js'), { FACTIONS } = await import(S0 + '/data/factions.js'), { UPGRADES } = await import(S0 + '/data/upgrades.js'); const Z = JSON.parse(workerData.u); for (const k in Z) { const [kdo, ...c] = k.split('.'), p = c.pop(); let o = UNITS[kdo] || FACTIONS[kdo] || UPGRADES[kdo]; for (const q of c) o = o[q] ||= {}; o[p] = Z[k]; } }
  const sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), kill = World.prototype.kill, cena = (e) => e.def.cost[0] + e.def.cost[1];
  World.prototype.kill = function (e, by) { if (!e.dead && !e.zv && e.owner >= 0 && this.Z) this.Z[e.owner] = (this.Z[e.owner] || 0) + cena(e); return kill.call(this, e, by); };
  parentPort.on('message', (m) => { if (!m) return process.exit(0); const [a, b, sa, sb, map, s, o] = m, fs = o ? [b, a] : [a, b];
    const W = new World(buildMap(structuredClone(MAPS[map])), fs.map((f, i) => ({ faction: f, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: sem([s, map, a, b, sa, sb, o].join()), style: o ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
    W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2)); W.Z = [];
    while (!W.over && W.t < workerData.doo) { W.step(); W.events.length = 0; }
    const vit = W.over ? W.players.find((p) => p.team === W.over.team)?.faction : null, z = {}, maj = {};
    W.players.forEach((p, i) => { if (p.neutral) return; z[p.faction] = W.Z[i] || 0; let v = p.J + p.R + 60; for (const e of W.units) if (!e.dead && e.owner === i && !e.zv) v += cena(e); for (const e of W.uvnitr) if (e.owner === i) v += cena(e); for (const e of W.builds) if (!e.dead && e.owner === i) v += 0.5 * cena(e); maj[p.faction] = v; });
    parentPort.postMessage({ v: vit, z, m: maj }); });
}

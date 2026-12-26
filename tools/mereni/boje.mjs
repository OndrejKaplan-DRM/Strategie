// jednotlivé bitvy v partiích: kdo kolik přivedl, kolik ztratil, kde a za jakého světla
// [SRC=…] node boje.mjs a b sa sb mapy semínka do(s) [uprav={…}]
import { availableParallelism } from 'node:os'; import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
const S0 = process.env.SRC || new URL('../../src', import.meta.url).pathname;
if (isMainThread) {
  const [, , a, b, sa, sb, mapy, sem, doo = '780'] = process.argv, u = (process.argv[9] || '').replace('uprav=', ''), l = [];
  for (const s of sem.split(',')) for (const m of mapy.split(',')) for (const st of sa.split('+')) for (const sj of sb.split('+')) for (const o of [0, 1]) l.push([a, b, st, sj, m, s, o]);
  const V = []; let i = 0;
  await Promise.all(Array.from({ length: availableParallelism() }, () => new Promise((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: { u, doo: +doo } }), dal = () => (i < l.length ? w.postMessage(l[i++]) : (w.postMessage(null), ok())); w.on('message', (v) => { V.push(...v); dal(); }); w.on('error', (e) => { console.error(e); ok(); }); dal(); })));
  const lg = Math.log, prum = (q) => q.reduce((s, v) => s + v, 0) / (q.length || 1);
  const vyp = (jm, q) => { if (q.length < 4) return; const X = q.map((v) => lg(v.sA / v.sB)), Y = q.map((v) => lg((v.lB + 40) / (v.lA + 40))), w = q.map((v) => Math.sqrt(v.sA + v.sB)), W = w.reduce((s, v) => s + v, 0), mx = X.reduce((s, v, k) => s + v * w[k], 0) / W, my = Y.reduce((s, v, k) => s + v * w[k], 0) / W, k = X.reduce((s, v, j) => s + w[j] * (v - mx) * (Y[j] - my), 0) / (X.reduce((s, v, j) => s + w[j] * (v - mx) ** 2, 0) + 1e-9), se = Math.sqrt(prum(Y.map((v, j) => (v - my - k * (X[j] - mx)) ** 2)) / q.length);
    console.log(jm.padEnd(26), `bitev ${String(q.length).padStart(3)} | poměr sil ${a}:${b} ${Math.exp(mx).toFixed(2)} | ${a} zničil:ztratil ${Math.exp(my).toFixed(2)} | sklon ${k.toFixed(1)} | při stejných silách ${Math.exp(my - k * mx).toFixed(2)} (${Math.exp(my - k * mx - 1.96 * se).toFixed(2)}–${Math.exp(my - k * mx + 1.96 * se).toFixed(2)}) | ztráty ${Math.round(q.reduce((s, v) => s + v.lA, 0) / l.length)} : ${Math.round(q.reduce((s, v) => s + v.lB, 0) / l.length)}`); };
  vyp('všechny', V);
  for (const [x, y] of [[0, 300], [300, 420], [420, 600], [600, 9999]]) vyp(`${x / 60}–${y > 9000 ? '' : y / 60} min`, V.filter((v) => v.t >= x && v.t < y));
  for (const k of ['A', 'B', '-']) vyp({ A: 'u základny ' + a, B: 'u základny ' + b, '-': 'v poli' }[k], V.filter((v) => v.kde === k));
  vyp('tma', V.filter((v) => v.L < 0.4)); vyp('světlo', V.filter((v) => v.L > 0.6));
  for (const [x, y] of [[0, 800], [800, 1600], [1600, 1e9]]) vyp(`velikost ${x}–${y > 1e8 ? '' : y}`, V.filter((v) => v.sA + v.sB >= x && v.sA + v.sB < y));
} else {
  const { MAPS } = await import(S0 + '/data/maps.js'), { buildMap } = await import(S0 + '/sim/mapgen.js'), { World } = await import(S0 + '/sim/world.js'), { AI } = await import(S0 + '/sim/ai.js');
  if (workerData.u) { const { UNITS } = await import(S0 + '/data/units.js'), { FACTIONS } = await import(S0 + '/data/factions.js'), { UPGRADES } = await import(S0 + '/data/upgrades.js'); const Z = JSON.parse(workerData.u); for (const k in Z) { const [kdo, ...c] = k.split('.'), p = c.pop(); let o = UNITS[kdo] || FACTIONS[kdo] || UPGRADES[kdo]; for (const q of c) o = o[q] ||= {}; o[p] = Z[k]; } }
  const sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), hyp = Math.hypot, sila = (u) => (u.def.cost[0] + u.def.cost[1]) * (0.35 + (0.65 * (u.hp + (u.lesk || 0))) / (u.hpMax + (u.leskMax || 0)));
  parentPort.on('message', (m) => { if (!m) return process.exit(0); const [a, b, sa, sb, map, s, o] = m, fs = o ? [b, a] : [a, b], ia = o, ib = 1 - o;
    const W = new World(buildMap(structuredClone(MAPS[map])), fs.map((f, i) => ({ faction: f, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: sem([s, map, a, b, sa, sb, o].join()), style: o ? [sb, sa] : [sa, sb], mista: true, udalosti: true, zver: true });
    W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
    const B = [], hotove = [];
    while (!W.over && W.t < workerData.doo) { W.step(); W.events.length = 0; if (W.tick % 10) continue;
      for (const q of B) { q.nx = q.nz = q.n = 0; }
      for (const u of W.units) { if (u.dead || u.zv || u.def.worker || u.owner > 1 || !u.def.cost[0]) continue; const t = u.tgt && W.get(u.tgt); const boj = (W.t - u.hurtT < 1.5 && u.hitBy && W.get(u.hitBy)?.owner === 1 - u.owner) || (t && t.kind === 'u' && !t.dead && t.owner === 1 - u.owner && !t.def.worker && u.def.w && hyp(t.x - u.x, t.z - u.z) < (u.def.w.range || 1) + 1.6); if (!boj) continue;
        let q = B.find((k) => hyp(k.x - u.x, k.z - u.z) < 13); if (!q) { q = { x: u.x, z: u.z, t: W.t, L: W.light.at(u.x, u.z), S: [new Map(), new Map()], l: [0, 0], nx: 0, nz: 0, n: 0 }; B.push(q); }
        q.nx += u.x; q.nz += u.z; q.n++; q.konec = W.t; if (!q.S[u.owner].has(u.id)) q.S[u.owner].set(u.id, [sila(u), u.def.cost[0] + u.def.cost[1]]); }
      for (let i = B.length - 1; i >= 0; i--) { const q = B[i]; if (q.n) { q.x += (q.nx / q.n - q.x) * 0.4; q.z += (q.nz / q.n - q.z) * 0.4; } if (W.t - q.konec > 6 || W.t > workerData.doo - 1) { B.splice(i, 1);
          const sm = (k) => [...q.S[k].values()].reduce((r, v) => r + v[0], 0), zt = (k) => [...q.S[k]].reduce((r, [id, v]) => r + (W.get(id) ? 0 : v[1]), 0), sA = sm(ia), sB = sm(ib);
          if (sA > 100 && sB > 100) { let kde = '-', kd = 22; for (const h of W.builds) if (!h.dead && h.def.hq && h.owner < 2) { const d = hyp(h.x - q.x, h.z - q.z); if (d < kd) { kd = d; kde = h.owner === ia ? 'A' : 'B'; } } hotove.push({ t: q.t, L: q.L, sA, sB, lA: zt(ia), lB: zt(ib), kde, map }); } } } }
    parentPort.postMessage(hotove); });
}

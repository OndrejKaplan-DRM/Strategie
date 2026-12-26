// kdy kdo založí 2. základnu, techniku, laboratoř, 3. základnu, letectvo; a jak dlouho sedí na iridiu; node milniky.mjs mapy sem [src]
import { readFileSync } from 'node:fs';
const [, , mapy, semena = '1', SRC = new URL('../../src', import.meta.url).pathname] = process.argv;
const { MAPS } = await import(SRC + '/data/maps.js'), { buildMap } = await import(SRC + '/sim/mapgen.js'), { World } = await import(SRC + '/sim/world.js'), { AI } = await import(SRC + '/sim/ai.js');
const sem = (t) => [...t].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), D = [['hut', 'priliv'], ['priliv', 'chor'], ['chor', 'hut']], S = {}, V = {};
const fmt = (t) => `${(t / 60) | 0}:${String((t | 0) % 60).padStart(2, '0')}`;
for (const s of semena.split(',')) for (const map of mapy.split(',')) for (const [a, b] of D) for (const sty of ['vyrovnany', 'spech', 'hospodar']) for (const obr of [0, 1]) {
  const fs = obr ? [b, a] : [a, b], W = new World(buildMap(structuredClone(MAPS[map])), fs.map((f, i) => ({ faction: f, start: 4 === MAPS[map].players ? i * 2 : i })), { seed: sem([s, map, a, b, sty, sty, obr].join()), style: [sty, sty], mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p) => new AI(W, p, 2));
  const M = W.players.filter((p) => !p.neutral).map(() => ({ sed: 0, voj: {} }));
  while (!W.over && W.t < 660) { W.step(); W.events.length = 0; if (W.tick % 20) continue;
    W.players.forEach((p, i) => { if (p.neutral) return; const F = p.F, m = M[i], n = {}; for (const q of W.builds) if (!q.dead && q.owner === p.id) n[q.type] = (n[q.type] || 0) + 1;
      if (n[F.hq] >= 2) m.hq2 ||= W.t; if (n[F.hq] >= 3) m.hq3 ||= W.t; if (n[F.tech]) m.tech ||= W.t; if (n[F.lab]) m.lab ||= W.t; if (n[F.air]) m.air ||= W.t;
      if (p.J >= 300 && W.t < 480) m.sed++;
      for (const c of [300, 420, 540, 660]) if (W.t >= c && !(c in m.voj)) m.voj[c] = W.armyValue(p.id); }); }
  W.players.forEach((p, i) => { if (!p.neutral) (S[p.faction + ' ' + sty] ||= []).push(M[i]); });
}
const med = (l) => { const v = l.map((x) => x ?? 1e9).sort((x, y) => x - y)[l.length >> 1]; return v > 1e8 ? '  –  ' : fmt(v).padStart(5); }, pr = (l) => l.filter((x) => x != null).reduce((q, x) => q + x, 0) / Math.max(1, l.filter((x) => x != null).length);
for (const k of Object.keys(S).sort((x, y) => x.split(' ')[1].localeCompare(y.split(' ')[1]))) { const l = S[k]; console.log(k.padEnd(18), 'n', l.length, ...['hq2', 'tech', 'lab', 'hq3', 'air'].map((x) => `${x} ${med(l.map((m) => m[x]))} (${l.filter((m) => m[x]).length})`), '| s ≥300 iridia do 8. min', Math.round(pr(l.map((m) => m.sed))), 's | vojsko', [300, 420, 540, 660].map((c) => Math.round(pr(l.map((m) => m.voj[c])))).join(' ')); }

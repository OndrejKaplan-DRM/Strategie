// Partie soupeř proti soupeři bez obrazu: node tools/match.mjs hut priliv [mapa] [obtížnost] [semínko] [max minut] [-v]
import { MAPS } from '../src/data/maps.js';
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
export function play({
  fs,
  map = 'hraz',
  diff = [2, 2],
  seed = 1,
  max = 30,
  verbose = false,
  style,
  mista = false,
  udalosti = false,
  zver = false,
}) {
  const m = buildMap(structuredClone(MAPS[map]));
  const W = new World(
    m,
    fs.map((f, i) => ({ faction: f, start: fs.length * 2 === MAPS[map].players ? i * 2 : i })), // jako ve hře: dva proti sobě
    { seed, style, mista, udalosti, zver }
  );
  W.ai = W.players.filter((p) => !p.neutral).map((p, i) => new AI(W, p, diff[i] ?? diff[0]));
  const t0 = performance.now();
  let worst = 0,
    casts = {},
    atk = 0;
  const log = [];
  while (!W.over && W.t < max * 60) {
    const a = performance.now();
    W.step();
    const d = performance.now() - a;
    if (d > worst) worst = d;
    for (const e of W.events) {
      if (e.e === 'cast') casts[e.a] = (casts[e.a] || 0) + 1;
      if (e.e === 'atk') atk++;
      if (verbose && e.e === 'placed') log.push(`${fmt(W.t)} ${e.owner} staví ${e.type}`);
      if (verbose && e.e === 'research') log.push(`${fmt(W.t)} ${e.owner} výzkum ${e.id}`);
    }
    W.events.length = 0;
    if (verbose && W.tick % 600 === 0)
      log.push(
        fmt(W.t) +
          ' | ' +
          W.players
            .filter((p) => !p.neutral)
            .map(
              (p) =>
                `${p.faction}(${p.ai.style},${p.ai.state}) J${p.J | 0} R${p.R | 0} z${p.supUsed}/${p.supMax} děl${p.count[p.F.worker] || 0} voj${W.armyValue(p.id)} zákl${W.builds.filter((b) => b.owner === p.id && b.def.hq && b.ready).length}` +
                (process.argv.includes('-k')
                  ? ' ' +
                    Object.entries(p.count)
                      .filter(([k]) => k !== p.F.worker && !['pec', 'x'].includes(k))
                      .map(([k, n]) => k.slice(0, 4) + n)
                      .join(' ')
                  : '') +
                (process.argv.includes('-c') && p.ai.center
                  ? ` @${p.ai.center.x | 0},${p.ai.center.z | 0}→${p.ai.tgt ? (p.ai.tgt.x | 0) + ',' + (p.ai.tgt.z | 0) + ' ' + (p.ai.tgt.type || '?') : '-'}`
                  : '')
            )
            .join('  ||  ')
      );
  }
  return { W, ms: performance.now() - t0, worst, casts, atk, log };
}
const fmt = (t) => `${(t / 60) | 0}:${String((t | 0) % 60).padStart(2, '0')}`;
if (process.argv[1]?.endsWith('match.mjs')) {
  const [a = 'hut', b = 'priliv', map = 'hraz', diff = '2', seed = '1', max = '30'] = process.argv
    .slice(2)
    .filter((x) => !x.startsWith('-'));
  const r = play({
    fs: [a, b],
    map,
    diff: diff.split(',').map(Number),
    seed: +seed,
    max: +max,
    verbose: process.argv.includes('-v'),
  });
  for (const l of r.log) console.log(l);
  const W = r.W;
  console.log(
    'konec',
    fmt(W.t),
    'vítěz',
    W.over ? W.players.find((p) => p.team === W.over.team)?.faction : 'nikdo',
    '| krok průměr',
    (r.ms / W.tick).toFixed(3),
    'ms, nejhorší',
    r.worst.toFixed(1),
    'ms | kouzla',
    JSON.stringify(r.casts)
  );
  for (const p of W.players)
    console.log(
      p.faction,
      p.ai.style,
      JSON.stringify({ ...p.stat, hist: undefined, J: Math.round(p.stat.J), R: Math.round(p.stat.R) }),
      JSON.stringify(p.count),
      [...p.tech].join(',')
    );
}

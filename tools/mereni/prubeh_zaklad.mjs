// průběh partií „bez výzkumu“: vojsko, dělníci, základny, výzkumy a složení v daných minutách
import { MAPS } from '/home/claude/svetlolom/src/data/maps.js';
import { buildMap } from '/home/claude/svetlolom/src/sim/mapgen.js';
import { World } from '/home/claude/svetlolom/src/sim/world.js';
import { AI } from '/home/claude/svetlolom/src/sim/ai.js';
import { jenZaklad } from '/home/claude/svetlolom/tools/souboje.mjs';
import { uprav } from '/home/claude/svetlolom/tools/uprava.mjs';
const arg = process.argv.slice(2);
uprav(arg);
const [dv = 'chor-hut', mapy = 'hraz', sem = '11', cil = ''] = arg;
for (const d of dv.split(',')) for (const map of mapy.split(',')) for (const obr of [0, 1]) for (const s of sem.split(',').map(Number)) {
  const [a, b] = d.split('-'), styl = 'vyrovnany', druh = 'zaklad',
    klic = [s, map, a, b, styl, obr, druh].join(),
    semeno = [...klic].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7),
    m = MAPS[map], otoc = (l) => (obr ? [l[1], l[0]] : l), A = obr ? 1 : 0,
    W = new World(buildMap(structuredClone(m)), otoc([a, b]).map((f, i) => ({ faction: f, start: m.players === 4 ? i * 2 : i })),
      { seed: semeno, style: otoc([styl, 'vyrovnany']), mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p, i) => new AI(W, p, 2));
  jenZaklad(W.ai[A]);
  const z = [];
  let dalsi = 240;
  while (!W.over && W.t < 3600) {
    W.step(); W.events.length = 0;
    if (W.t >= dalsi) {
      dalsi += 60;
      const r = [A, 1 - A].map((o) => {
        const p = W.players[o], U = W.units.filter((u) => !u.dead && u.owner === o), c = {};
        for (const u of U) if (!u.def.worker) c[u.def.name.slice(0, 4)] = (c[u.def.name.slice(0, 4)] || 0) + 1;
        return `${W.armyValue(o)}|${U.filter((u) => u.def.worker).length}d|${[...p.tech].length}v|${Math.round(p.ore ?? p.res?.[0] ?? p.r?.[0] ?? 0)}|${Object.entries(c).map(([k, v]) => k + v).join(' ')}`;
      });
      z.push(`${Math.round(W.t / 60)}: ${r.join('   ||   ')}`);
    }
  }
  console.log(`\n## ${a} (bez výzkumu) proti ${b}, ${map}, obr ${obr}: ${W.over ? (W.over.team === A ? 'VYHRÁL bez výzkumu' : 'vyhrál výzkum') : 'nic'} v ${(W.t / 60).toFixed(1)}`);
  console.log(z.slice(0, 11).join('\n'));
}

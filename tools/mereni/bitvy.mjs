// rozbor bitev: kdy a kde se bojovalo, s jakými vojsky a jak to dopadlo
import { MAPS } from '/home/claude/svetlolom/src/data/maps.js';
import { buildMap } from '/home/claude/svetlolom/src/sim/mapgen.js';
import { World } from '/home/claude/svetlolom/src/sim/world.js';
import { AI } from '/home/claude/svetlolom/src/sim/ai.js';
import { jenZaklad } from '/home/claude/svetlolom/tools/souboje.mjs';
import { uprav } from '/home/claude/svetlolom/tools/uprava.mjs';
const arg = process.argv.slice(2); uprav(arg);
const [dv, mapy, sem, jen = ''] = arg, styl = 'vyrovnany', druh = 'zaklad';
for (const d of dv.split(',')) for (const map of mapy.split(',')) for (const s of sem.split(',').map(Number)) for (const obr of [0, 1]) {
  const [a, b] = d.split('-'), klic = [s, map, a, b, styl, obr, druh].join(),
    semeno = [...klic].reduce((h, z) => (h * 31 + z.charCodeAt(0)) % 999983, 7), m = MAPS[map], otoc = (l) => (obr ? [l[1], l[0]] : l), A = obr ? 1 : 0,
    W = new World(buildMap(structuredClone(m)), otoc([a, b]).map((f, i) => ({ faction: f, start: m.players === 4 ? i * 2 : i })), { seed: semeno, style: otoc([styl, 'vyrovnany']), mista: true, udalosti: true, zver: true });
  W.ai = W.players.filter((p) => !p.neutral).map((p, i) => new AI(W, p, 2)); jenZaklad(W.ai[A]);
  const cena = (u) => u.def.cost[0] + u.def.cost[1], voj = (o) => W.armyValue(o), mrtvi = [0, 0], z = [];
  let boj = null, zivi = new Map();
  while (!W.over && W.t < 1500) {
    W.step(); W.events.length = 0;
    if (W.tick % 10) continue;
    const nyni = new Map();
    for (const u of W.units) if (!u.dead && u.owner < 2 && u.owner >= 0 && !u.def.worker) nyni.set(u.id, u);
    let ztr = [0, 0], px = 0, pz = 0, n = 0;
    for (const [id, u] of zivi) if (!nyni.has(id)) { ztr[u.owner] += cena(u); px += u.x; pz += u.z; n++; }
    zivi = nyni;
    if (n) {
      if (!boj || W.t - boj.kon > 12) { if (boj && boj.z[0] + boj.z[1] > 500) z.push(boj); boj = { od: W.t, pred: [voj(0) + ztr[0], voj(1) + ztr[1]], z: [0, 0], x: 0, y: 0, n: 0, v: [W.players[0].tech.size, W.players[1].tech.size], st: W.ai.map((q) => q.state) }; }
      boj.kon = W.t; boj.z[0] += ztr[0]; boj.z[1] += ztr[1]; boj.x += px; boj.y += pz; boj.n += n;
    }
  }
  if (boj && boj.z[0] + boj.z[1] > 500) z.push(boj);
  const v = W.over ? (W.over.team === A ? 'VYHRÁL BEZ VÝZKUMU' : 'vyhrál výzkum') : 'nic';
  if (jen === 'V' && !v.startsWith('V')) continue;
  console.log(`## ${a} bez výzkumu × ${b}, ${map}, s ${s}, obr ${obr}: ${v} ${(W.t / 60).toFixed(1)}`);
  for (const q of z.slice(0, 7)) {
    const x = q.x / q.n, y = q.y / q.n, h = W.ai.map((o) => Math.hypot(o.home.x - x, o.home.z - y)), kde = h[A] / (h[0] + h[1]);
    console.log(`  ${(q.od / 60).toFixed(1)}–${(q.kon / 60).toFixed(1)} místo ${kde.toFixed(2)} (0 = u Z, 1 = u V) · Z ${q.pred[A]} −${q.z[A]} ${q.st[A]} · V ${q.pred[1 - A]} −${q.z[1 - A]} ${q.st[1 - A]} výzkumů ${q.v[1 - A]}`);
  }
}

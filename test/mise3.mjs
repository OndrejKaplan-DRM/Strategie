// Rozbor třetí mise: poloha sboru, světlo, stav. node test/mise3.mjs [obt] [semínko] [skill]
import { run } from './mise.mjs';
import { MISSIONS } from '../src/game/missions.js';
const def = MISSIONS.find((m) => m.id === 'ladicky'),
  tick = def.tick;
let last = -9;
def.tick = (M, W) => {
  tick(M, W);
  if (W.t - last >= 6) {
    last = W.t;
    const a = W.units.filter((u) => !u.dead && u.owner === 0),
      u = W.get(M.ut),
      cx = a.reduce((s, q) => s + q.x, 0) / a.length,
      f = W.units.filter((q) => !q.dead && q.owner > 0 && Math.hypot(q.x - cx, q.z - 30) < 16);
    console.log(
      `${W.t.toFixed(0).padStart(4)} s  sbor ${a.length} x ${cx.toFixed(0)} svetlo ${W.light.at(cx, 30).toFixed(1)}  pas ${[...Array(27)].map((_, i) => (W.light.at(i * 5 + 3, 30) > 0.5 ? '#' : '.')).join('')}  lesk ${((100 * a.reduce((s, q) => s + q.lesk, 0)) / a.reduce((s, q) => s + q.leskMax, 0)).toFixed(0)}% zdr ${((100 * a.reduce((s, q) => s + q.hp, 0)) / a.reduce((s, q) => s + q.hpMax, 0)).toFixed(0)}%  Ut ${u ? `${u.hp.toFixed(0)}+${u.lesk.toFixed(0)} en ${u.en.toFixed(0)}` : '-'}  nepratel blizko ${f.length} (${[...new Set(f.map((q) => q.type))].join(',')}) lad ${M.n} ${M.tune.toFixed(0)}`
    );
  }
};
const r = run('ladicky', {
  diff: +(process.argv[2] ?? 1),
  seed: +(process.argv[3] ?? 1),
  skill: +(process.argv[4] ?? 1),
  max: 25,
});
console.log(r.res, r.t, r.lost, r.killed);

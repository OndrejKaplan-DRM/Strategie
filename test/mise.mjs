// Projde mise tažení bez obrazu. Za hráče hraje jednoduchý bot: node test/mise.mjs [mise] [obtížnost] [semínko] [-v]
import { buildMap } from '../src/sim/mapgen.js';
import { World } from '../src/sim/world.js';
import { AI } from '../src/sim/ai.js';
import { command } from '../src/sim/commands.js';
import { findSpot } from '../src/sim/place.js';
import { MISSIONS, UROVNE, Mission, mise } from '../src/game/missions.js';
import { rng, hyp } from '../src/core/math.js';
import { BOTI_UROVNI } from './boti_urovni.mjs';
const fmt = (t) => `${(t / 60) | 0}:${String((t | 0) % 60).padStart(2, '0')}`;
export function run(
  id,
  { diff = 1, seed = 1, prenos = null, max = 40, skill = 1, idle = false, verbose = false, souper } = {}
) {
  const def = mise(id),
    S = { ff: false, cfg: { souper, prenos } }, // národ soupeře, kde si ho hráč vybírá
    ms = new Mission(def, S, diff),
    map = buildMap(structuredClone(def.map)),
    pl = ms.players(),
    log = [];
  const W = new World(map, pl, {
    seed,
    light: def.light,
    noEnd: true,
    empty: true,
    cap: def.cap,
    mista: !!def.map.mista,
    zver: !!def.zver,
    udalosti: !!def.udalosti,
  });
  W.ai = W.players.filter((p) => !p.neutral && !p.human && !pl[p.id].noAI).map((p) => new AI(W, p, pl[p.id].diff ?? 1));
  W.mission = ms;
  ms.start(W);
  const me = W.players[0],
    R = rng(seed * 31 + 7),
    bot = idle ? () => {} : BOT[id](W, me, ms, R, skill),
    t0 = performance.now();
  let worst = 0;
  while (!ms.over && W.t < max * 60) {
    const a = performance.now();
    W.step();
    worst = Math.max(worst, performance.now() - a);
    if (!ms.over) bot();
    W.events.length = 0;
    for (const [k, ...q] of ms.box.splice(0))
      if (k === 'say') log.push(`${fmt(W.t)} „${q[0]}“`);
      else if (k === 'done')
        log.push(
          `${fmt(W.t)} úkol hotov: ${ms.goals
            .filter((g) => g.done)
            .map((g) => g.id)
            .join(',')}`
        );
      else if (k === 'end') log.push(`${fmt(W.t)} KONEC ${q[0] ? 'výhra' : 'prohra: ' + q[1]}`);
    if (verbose && W.tick % 600 === 0)
      log.push(
        `${fmt(W.t)} | ` +
          W.players
            .map(
              (p) =>
                `${p.name} J${p.J | 0} R${p.R | 0} z${p.supUsed}/${p.supMax} voj ${W.armyValue(p.id)} děl ${p.count[p.F.worker] || 0}`
            )
            .join(' || ') +
          ' | ' +
          ms.goals
            .filter((g) => !g.done)
            .map((g) => g.text)
            .join(' · ')
      );
  }
  return {
    id,
    diff,
    seed,
    res: ms.over || 'čas',
    t: W.t,
    lost: me.stat.lost,
    killed: me.stat.killed,
    log,
    ms: (performance.now() - t0) / W.tick,
    worst,
    W,
    M: ms,
  };
}
// ── boti ──
const own = (W, f) => W.units.filter((u) => !u.dead && u.owner === 0 && (!f || f(u)));
const place = (W, me, R, type, x, z, o = {}) => {
  const s = findSpot(W, me, type, x, z, R, { min: 4, max: 15, want: 8, ...o });
  if (!s) return false;
  const w = own(W, (u) => u.def.worker && u.order.t !== 'build' && u.order.t !== 'construct')[0];
  return command(W, 0, w ? [w.id] : [], { t: 'build', type, ...s });
};
const BOT = {
  ...BOTI_UROVNI,
  pec: (W, me, M, R, k) => () => {
    if (W.tick % Math.round(30 / k)) return;
    const h = W.get(M.hq);
    if (!h) return;
    const g = (i) => {
        const q = M.goals.find((e) => e.id === i);
        return q && !q.done;
      },
      n = (t) => W.builds.filter((b) => !b.dead && b.owner === 0 && b.type === t).length,
      ws = own(W, (u) => u.def.worker),
      army = own(W, (u) => !u.def.worker);
    for (const u of ws)
      if (u.order.t === 'idle') {
        const b = W.builds.find((q) => !q.dead && q.owner === 0 && !q.ready);
        command(W, 0, [u.id], b ? { t: 'repair', id: b.id } : { t: 'gather', id: W.treesNear(h.x, h.z, 12)[0].id });
      }
    if (g('opr')) {
      if (W.t > 6 && ws.every((u) => u.order.t !== 'repair'))
        command(
          W,
          0,
          ws.map((u) => u.id),
          { t: 'repair', id: h.id }
        );
      return;
    }
    if (h.queue.length < 1 && ws.length < 16) command(W, 0, [h.id], { t: 'train', type: 'kovar' });
    const cur = W.builds.some((b) => b.owner === 0 && !b.ready && !b.dead) || ws.some((u) => u.order.t === 'build');
    if (!cur) {
      if (!n('kotelna') && !g('lid')) place(W, me, R, 'kotelna', h.x, h.z);
      else if (n('kotelna') && !n('kovarna')) place(W, me, R, 'kovarna', h.x + 5, h.z - 4);
      else if (!n('jimka') && M.flags.obr) place(W, me, R, 'jimka', h.x, h.z);
      else if (me.supMax - me.supUsed < 5) place(W, me, R, 'kotelna', h.x, h.z);
      else if (me.J > 260 && n('kovarna') === 1 && n('jimka')) place(W, me, R, 'kovarna', h.x + 5, h.z - 4);
    }
    for (const b of W.builds)
      if (b.owner === 0 && b.type === 'kovarna' && b.ready && b.queue.length < 2)
        command(W, 0, [b.id], {
          t: 'train',
          type: me.R >= 25 && (me.count.topic || 0) < 4 && n('jimka') ? 'topic' : 'nytar',
        });
    const foe = W.units.find((u) => !u.dead && u.owner === 1 && hyp(u.x - h.x, u.z - h.z) < 26);
    if (foe) {
      command(
        W,
        0,
        army.filter((u) => u.order.t !== 'amove').map((u) => u.id),
        { t: 'amove', x: foe.x, z: foe.z }
      );
      M.back = true;
    } else if (M.flags.den && army.length >= (12 / k) * 1.0) {
      const t = W.get(M.E.find((i) => W.get(i)));
      if (t)
        command(
          W,
          0,
          army.filter((u) => u.order.t === 'idle' || u.order.t === 'move').map((u) => u.id),
          { t: 'amove', x: t.x + 1, z: t.z + 3 }
        );
    } else
      command(
        W,
        0,
        army.filter((u) => u.order.t === 'idle' && hyp(u.x - 25, u.z - 47) > 8).map((u) => u.id),
        { t: 'amove', x: 25, z: 47 }
      );
  },
  ticho: (W, me, M, R, k) => () => {
    if (W.tick % Math.round(30 / k)) return;
    const h = W.get(M.hq);
    if (!h) return;
    const ma = (i) => M.goals.find((e) => e.id === i),
      g = (i) => ma(i) && !ma(i).done,
      n = (t) => W.builds.filter((b) => !b.dead && b.owner === 0 && b.type === t).length,
      ws = own(W, (u) => u.def.worker),
      army = own(W, (u) => !u.def.worker);
    for (const u of ws)
      if (u.order.t === 'idle') {
        const b = W.builds.find((q) => !q.dead && q.owner === 0 && (!q.ready || q.hp < q.hpMax * 0.6)),
          t = W.treesNear(h.x, h.z, 12)[0];
        if (b || t) command(W, 0, [u.id], b ? { t: 'repair', id: b.id } : { t: 'gather', id: t.id });
      }
    if (g('opr')) {
      if (W.t > 14 && ws.every((u) => u.order.t !== 'repair'))
        command(
          W,
          0,
          ws.map((u) => u.id),
          { t: 'repair', id: h.id }
        );
      return;
    }
    if (h.queue.length < 1 && ws.length < 16) command(W, 0, [h.id], { t: 'train', type: 'kovar' });
    const cur = W.builds.some((b) => b.owner === 0 && !b.ready && !b.dead) || ws.some((u) => u.order.t === 'build');
    if (!cur) {
      if (!n('kotelna')) place(W, me, R, 'kotelna', h.x, h.z);
      else if (ma('kov') && !n('kovarna')) place(W, me, R, 'kovarna', h.x + 5, h.z - 4);
      else if (me.supMax - me.supUsed < 5) place(W, me, R, 'kotelna', h.x, h.z);
      else if (me.J > 240 && n('kovarna') && n('kovarna') < 3) place(W, me, R, 'kovarna', h.x + 5, h.z - 4);
    }
    for (const b of W.builds)
      if (b.owner === 0 && b.type === 'kovarna' && b.ready && b.queue.length < 2)
        command(W, 0, [b.id], { t: 'train', type: 'nytar' });
    // když se ví o věci v ledu, dojde pro ni jeden stroj
    const v = M.nalezy?.[0];
    if (v?.stav === 'lezi' && army.length > 4 && k >= 1 && !army.some((u) => u.order.nalez)) {
      command(W, 0, [army[0].id], { t: 'move', x: v.x, z: v.z });
      army[0].order.nalez = 1;
    } else if (v?.stav === 'nese' && W.get(v.kdo).order.t === 'idle')
      command(W, 0, [v.kdo], { t: 'move', x: h.x + 3, z: h.z + 3 });
    const foe = W.units.find((u) => !u.dead && u.owner === 1 && hyp(u.x - h.x, u.z - h.z) < 24),
      volni = army.filter((u) => u.id !== v?.kdo && !u.order.nalez);
    if (foe)
      command(
        W,
        0,
        volni.filter((u) => u.order.t !== 'amove').map((u) => u.id),
        { t: 'amove', x: foe.x, z: foe.z }
      );
    else
      command(
        W,
        0,
        volni.filter((u) => u.order.t === 'idle' && hyp(u.x - 24, u.z - 49) > 8).map((u) => u.id),
        { t: 'amove', x: 24, z: 49 }
      );
  },
  svetla: (W, me, M, R, k) => {
    const ai = new AI(W, me, k >= 1.5 ? 2 : 1);
    me.human = true;
    ai.army = () => {};
    let go = 0;
    return () => {
      ai.step();
      if (W.tick % 20) return;
      const a = own(W, (u) => !u.def.worker),
        h = W.get(M.hq);
      if (!h) return;
      const foe = W.units.find((u) => !u.dead && u.owner === 1 && hyp(u.x - h.x, u.z - h.z) < 22),
        t = M.alive(M.L)[0],
        T = t && W.get(t);
      const v = a.reduce((s, u) => s + u.def.cost[0] + u.def.cost[1], 0),
        done = 4 - M.alive(M.L).length;
      if (foe) {
        command(
          W,
          0,
          a.filter((u) => u.order.t !== 'amove' && !u.tgt).map((u) => u.id),
          { t: 'amove', x: foe.x, z: foe.z }
        );
        return;
      }
      if (!go && v > [600, 1300, 1900, 2400][done] / Math.max(0.6, k)) go = 1;
      if (go && v < 300) go = 0;
      if (T && go)
        command(
          W,
          0,
          a.filter((u) => u.order.t === 'idle').map((u) => u.id),
          { t: 'amove', x: T.x, z: T.z + 2 }
        );
      else
        command(
          W,
          0,
          a.filter((u) => u.order.t === 'idle' && hyp(u.x - 27, u.z - 66) > 9).map((u) => u.id),
          { t: 'amove', x: 27, z: 66 }
        );
    };
  },
  ladicky: (W, me, M, R, k) => () => {
    if (W.tick % Math.round(12 / k)) return;
    const u = W.get(M.ut);
    if (!u) return;
    const a = own(W, (q) => q.id !== M.ut),
      [x, z] = M.K[Math.min(2, M.n)],
      cx = a.length ? a.reduce((s, q) => s + q.x, 0) / a.length : u.x,
      cz = a.length ? a.reduce((s, q) => s + q.z, 0) / a.length : u.z,
      hurt = a.filter((q) => q.lesk < q.leskMax * 0.35).length;
    let edge = 2;
    for (let i = 2; i < W.map.w - 2; i++) if (W.light.at(i, 30) > 0.5) edge = i;
    const foes = W.units.filter((q) => !q.dead && q.owner > 0 && hyp(q.x - cx, q.z - cz) < 11 && W.fog.sees(0, q)),
      late = M.late ? 1 : 0;
    if (edge >= W.map.w - 4) M.late = 1;
    if (hurt >= 3 && u.en >= 75 && foes.length) command(W, 0, [u.id], { t: 'cast', a: 'souzvuk', x: cx, z: cz });
    const tx = late ? x : Math.min(x, edge - 4),
      tz = cx > x - 14 ? z : 30,
      go = a
        .filter(
          (q) =>
            !q.tgt &&
            hyp(q.x - tx, q.z - tz) > 5 &&
            (q.order.t === 'idle' || (q.order.t === 'amove' && Math.abs(q.order.x - tx) > 5))
        )
        .map((q) => q.id);
    if (go.length && (hurt < a.length * 0.4 || cx > tx))
      command(W, 0, go, { t: cx > tx + 6 ? 'move' : 'amove', x: tx, z: tz });
    const kx = hyp(cx - x, cz - z) < 7 && !foes.length ? [x - 2, z + 1.4] : [Math.min(cx - 2.5, tx - 1), cz];
    if (u.order.t !== 'cast' && hyp(u.x - kx[0], u.z - kx[1]) > 2.5)
      command(W, 0, [u.id], { t: 'move', x: kx[0], z: kx[1] });
  },
  svetlolom: (W, me, M, R, k) => {
    const ai = new AI(W, me, k >= 1.5 ? 2 : 1),
      army = ai.army.bind(ai);
    me.human = true;
    void army;
    ai.army = () => {};
    let go = 0;
    return () => {
      ai.step();
      if (W.tick % 20) return;
      const a = own(W, (u) => !u.def.worker && u.def.w),
        h = W.builds.find((b) => !b.dead && b.owner === 0 && b.def.hq);
      if (!h) return;
      const v = a.reduce((s, u) => s + u.def.cost[0] + u.def.cost[1], 0),
        foe = W.units.find((u) => !u.dead && u.owner === 1 && hyp(u.x - h.x, u.z - h.z) < 22);
      if (foe && !M.hold) {
        command(
          W,
          0,
          a.filter((u) => u.order.t !== 'amove' && !u.tgt).map((u) => u.id),
          { t: 'amove', x: foe.x, z: foe.z }
        );
        return;
      }
      if (!go && (v > 2600 / Math.max(0.6, k) || M.hold)) go = 1;
      if (go && v < 500 && !M.hold) go = 0;
      const s = W.map.starts[2];
      if (go)
        command(
          W,
          0,
          a.filter((u) => u.order.t === 'idle' && hyp(u.x - 64, u.z - 64) > 5).map((u) => u.id),
          { t: 'amove', x: 64, z: 64 }
        );
      else
        command(
          W,
          0,
          a.filter((u) => u.order.t === 'idle' && hyp(u.x - s.x, u.z - s.z) > 16).map((u) => u.id),
          { t: 'amove', x: s.x + Math.sign(64 - s.x) * 10, z: s.z + Math.sign(64 - s.z) * 10 }
        );
    };
  },
};
if (process.argv[1].endsWith('mise.mjs')) {
  const A = process.argv.slice(2).filter((x) => !x.startsWith('-')),
    ids =
      A[0] === 'urovne'
        ? UROVNE.map((m) => m.id)
        : A[0] && A[0] !== 'vse'
          ? A[0].split(',')
          : MISSIONS.map((m) => m.id),
    v = process.argv.includes('-v'),
    D = A[1] ? A[1].split(',').map(Number) : [1],
    SD = A[2] ? A[2].split(',').map(Number) : [1],
    sk = +(A[3] || 1);
  let bad = 0;
  for (const id of ids)
    for (const diff of D)
      for (const seed of SD) {
        const r = run(id, { diff, seed, skill: sk, idle: process.argv.includes('-nic'), verbose: v });
        if (v || process.argv.includes('-l')) for (const l of r.log) console.log('   ', l);
        console.log(
          `${id.padEnd(10)} obt ${diff} sem ${seed} | ${r.res.padEnd(4)} v ${fmt(r.t)} | ztráty ${r.lost}, zabito ${r.killed} | krok ${r.ms.toFixed(2)} ms, nejhorší ${r.worst.toFixed(0)} ms`
        );
        if (r.res !== 'win') bad++;
      }
  process.exitCode = bad && !process.argv.includes('-nic') ? 1 : 0;
}

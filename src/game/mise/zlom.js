// ── 4. Zlom ── (id zůstalo z původního jména hry, je v uloženém postupu tažení)
import { command } from '../../sim/commands.js';
import { MAPS } from '../../data/maps.js';
import { hyp } from '../../core/math.js';
import { wave, K } from './skript.js';

export const M4 = {
  id: 'svetlolom',
  marks: [
    [113.5, 113.5, '#fff', 'ty'],
    [64, 64, '#ff7a5c', '!'],
  ],
  f: 'hut',
  name: 'Zlom',
  sub: 'Tři národy proti Gyrostatu',
  needBase: true,
  brief: [
    'V Kaldeře stojí Gyrostat Omega, stroj, který drží zrcadla na místě. Voss pod ním láme rudu, kterou věčné slunce drolí ze skály.',
    'Molot, Benthos i Pluton mají po šesti stech letech jeden plán: dobýt kráter, Gyrostat rozbít a udržet to místo, dokud se zrcadla znovu neroztočí.',
  ],
  goals: ['Znič Gyrostat Omega', 'Udrž kráter, než se zrcadla rozběhnou'],
  light: { period: 150, share: 0.46, wave: 1.9, dir: 0.785, phase: 0.02 },
  cap: 110,
  get map() {
    const m = structuredClone(MAPS.kotel);
    m.shapes = m.shapes.filter((s) => !(s.lv === 0));
    m.wells = [];
    m.id = 'svetlolom';
    m.name = 'Kotel';
    return m;
  },
  players: (d) => [
    { faction: 'hut', color: 0, human: true, name: 'Závod Delta', start: 2, J: 300, R: 100 },
    {
      faction: 'hut',
      color: 5,
      name: 'Vossova garda',
      start: 0,
      team: 1,
      diff: [0, 1, 2][d],
      J: 600,
      R: 300,
      bonus: [1, 1.15, 1.35][d],
    },
    { faction: 'priliv', color: 1, name: 'Benthos', start: 1, team: 0, diff: 1, J: 200, R: 50 },
    { faction: 'chor', color: 4, name: 'Pluton', start: 3, team: 0, diff: 1, J: 200, R: 50 },
  ],
  setup(M, W) {
    const d = M.diff;
    W.light.stop = true;
    for (const p of W.players) W.spawnStart(p);
    const s = W.map.starts[2],
      sg = Math.sign(64 - s.x),
      sz = Math.sign(64 - s.z);
    M.bld('kotelna', 0, s.x + sg * 6.5, s.z - sz * 1);
    M.bld('kovarna', 0, s.x + sg * 1, s.z + sz * 7);
    M.unit('kovar', 0, s.x + sg * 4, s.z + sz * 4, 4);
    M.unit('nytar', 0, s.x + sg * 6, s.z + sz * 6, 6);
    M.unit('topic', 0, s.x + sg * 8, s.z + sz * 5, 2);
    const B = (M.B = M.bld('brzda', 1, 64, 64));
    B.hpMax = B.hp = K(d, 3200, 4200, 5400);
    M.bid = B.id;
    for (const [x, z] of [
      [58, 58],
      [70, 58],
      [58, 70],
      [70, 70],
    ])
      M.bld('baterie', 1, x, z);
    const k = K(d, 0.7, 1, 1.4);
    for (const [t, n, x, z] of [
      ['nytar', 5, 64, 56],
      ['nytar', 5, 64, 72],
      ['topic', 3, 56, 64],
      ['beran', 2, 72, 64],
      ['houfnice', 2, 64, 60],
      ['houfnice', 1, 60, 68],
    ])
      M.unit(t, 1, x, z, Math.max(1, Math.round(n * k)), { t: 'hold' });
    M.guard = M.near(64, 64, 14, (u) => u.owner === 1).map((u) => u.id);
    M.say('m4a', 'm4b', 'm4c');
    M.goal('brz', 'Znič Gyrostat Omega');
    M.after(150, () => M.say('m4d', 'm4e'));
    M.ping(64, 64);
  },
  tick(M, W) {
    if (M.guard && W.tick % 100 === 0)
      for (const i of M.guard) {
        const u = W.get(i);
        if (u && u.order.t !== 'hold' && hyp(u.x - 64, u.z - 64) > 18) command(W, 1, [i], { t: 'move', x: 64, z: 60 });
      }
    const b = W.get(M.bid);
    if (b) {
      const q = b.hp / b.hpMax;
      M.text('brz', `Znič Gyrostat Omega (${Math.ceil(q * 100)} %)`);
      if (q < 0.45 && M.once('pul')) M.say('m4f');
      return;
    }
    if (M.once('pad')) {
      M.done('brz');
      M.guard = null;
      W.light.stop = false;
      W.light.period = 150;
      M.say('m4g', 'm4h');
      M.hold = K(M.diff, 150, 180, 210);
      M.rest = M.hold;
      M.lost = 0;
      M.goal('drz', 'Udrž kráter');
      M.spots = [{ x: 64, z: 64, r: 9 }];
      const r = W.map.starts[0];
      let n = 0;
      M.every(
        K(M.diff, 34, 28, 22),
        () => {
          n++;
          const e = (64 - r.x) * 0.35,
            f = (64 - r.z) * 0.35;
          wave(
            M,
            1,
            [
              ['nytar', 4 + n],
              ['topic', 1 + (n >> 1)],
              ['beran', n > 1 ? 1 + (n >> 1) : 0],
              ['houfnice', n > 2 ? 1 : 0],
              ['vyhen', n === K(M.diff, 5, 4, 3) || n === 7 ? 1 : 0],
            ].map(([t, q]) => [t, Math.min(9, Math.round(q * K(M.diff, 0.65, 0.9, 1.15)))]),
            [r.x + e, r.z + f],
            [64, 64]
          );
        },
        8
      );
    }
    if (M.hold) {
      const me = M.near(64, 64, 9, (u) => W.players[u.owner].team === 0 && !u.def.worker).length,
        en = M.near(64, 64, 9, (u) => W.players[u.owner].team === 1).length;
      if (me > 0 && me >= en * 0.5) {
        M.rest -= 0.25;
        M.lost = 0;
      } else {
        M.lost += 0.25;
        if (M.lost === 6) {
          M.say('m4k');
        }
        if (M.lost > 6) M.rest = Math.min(M.hold, M.rest + 0.25);
        if (M.lost > 75) return M.lose('Gyrostat znovu naskočil. Zrcadla stojí.');
      }
      const r = Math.max(0, Math.ceil(M.rest));
      M.text(
        'drz',
        `Udrž kráter ještě ${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}${M.lost > 2 ? ' · přivolej vojsko!' : ''}`
      );
      if (M.rest < M.hold * 0.45 && M.once('ml')) M.say('m4i');
      if (M.rest <= 0 && M.once('win')) {
        M.done('drz');
        M.say('m4j');
        M.win();
      }
    }
  },
};

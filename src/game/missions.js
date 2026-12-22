// Tažení. Skripty misí běží uvnitř simulace (záznam se tak zopakuje přesně), na obraz posílají jen vzkazy.
import { command } from '../sim/commands.js';
import { BUILDINGS } from '../data/buildings.js';
import { MAPS } from '../data/maps.js';
import { TAZENI, POSTAVY } from '../data/hlasy.js';
import { hyp } from '../core/math.js';

const P = Math.PI;
export class Mission {
  constructor(def, S, diff) {
    this.def = def;
    this.S = S;
    this.diff = diff;
    this.goals = [];
    this.box = [];
    this.timers = [];
    this.flags = {};
    this.over = '';
    this.g = {};
    this.dir = null;
    this.clock = null;
    this.spots = [];
  }
  players() {
    return this.def.players(this.diff).map((p, i) => ({ start: i, team: i ? 1 : 0, ...p }));
  }
  start(W) {
    this.W = W;
    this.def.setup(this, W);
    W.nav.refresh();
    W.recount();
  }
  // ── skriptování ──
  after(s, fn) {
    this.timers.push({ t: this.W.t + s, fn });
  }
  every(s, fn, first = s) {
    const q = { t: this.W.t + first, fn, s };
    this.timers.push(q);
    return q;
  }
  once(k) {
    if (this.flags[k]) return false;
    this.flags[k] = true;
    return true;
  }
  unit(type, owner, x, z, n = 1, order) {
    const W = this.W,
      o = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = 0.55 * Math.sqrt(i) * (W.players[owner].F.id === 'hut' ? 1.7 : 1.5),
        f = W.nav.nearestFree(x + Math.cos(a) * r, z + Math.sin(a) * r),
        u = W.addUnit(type, owner, f >= 0 ? (f % W.map.w) + 0.5 : x, f >= 0 ? ((f / W.map.w) | 0) + 0.5 : z);
      u.en = u.enMax * 0.7;
      u.script = owner > 0;
      o.push(u.id);
    }
    if (order) command(W, owner, o, order);
    return o;
  }
  bld(type, owner, x, z, prog = 1) {
    const s = BUILDINGS[type].size;
    return this.W.addBuilding(type, owner, Math.round(x - s / 2), Math.round(z - s / 2), prog);
  }
  order(owner, ids, c) {
    const l = ids.filter((i) => this.W.get(i));
    if (l.length) command(this.W, owner, l, c);
    return l;
  }
  alive(ids) {
    return ids.filter((i) => this.W.get(i));
  }
  count(owner, type) {
    let n = 0;
    for (const u of this.W.units) if (!u.dead && u.owner === owner && (!type || u.type === type)) n++;
    return n;
  }
  has(owner, type) {
    return this.W.builds.some((b) => !b.dead && b.ready && b.owner === owner && b.type === type);
  }
  army(owner) {
    return this.W.units.filter((u) => !u.dead && u.owner === owner && !u.def.worker).map((u) => u.id);
  }
  near(x, z, r, fn) {
    return this.W.units.filter((u) => !u.dead && hyp(u.x - x, u.z - z) < r && fn(u));
  }
  // ── vzkazy obrazu ──
  ui(...a) {
    if (!this.S.ff) this.box.push(a);
  }
  say(...keys) {
    for (const k of keys) this.ui('say', k);
  }
  goal(id, text, tip = '') {
    if (!this.goals.some((g) => g.id === id)) {
      this.goals.push({ id, text, tip, done: false });
      this.ui('goal');
    }
  }
  text(id, text) {
    const g = this.goals.find((q) => q.id === id);
    if (g && g.text !== text) g.text = text;
  }
  done(id) {
    const g = this.goals.find((q) => q.id === id);
    if (g && !g.done) {
      g.done = true;
      this.ui('done');
      return true;
    }
    return false;
  }
  look(x, z, d) {
    this.ui('look', x, z, d);
  }
  ping(x, z) {
    this.ui('ping', x, z);
  }
  win() {
    if (!this.over) {
      this.over = 'win';
      this.ui('end', true);
    }
  }
  lose(text) {
    if (!this.over) {
      this.over = 'lose';
      this.ui('end', false, text);
    }
  }
  step(W) {
    if (this.over) return;
    if (this.timers.length)
      for (const q of [...this.timers])
        if (W.t >= q.t) {
          if (q.s) q.t += q.s;
          else this.timers.splice(this.timers.indexOf(q), 1);
          q.fn(this, W);
          if (this.over) return;
        }
    if (W.tick % 5 === 0) this.def.tick?.(this, W);
    if (W.tick % 20 === 0 && !this.over) {
      if (this.def.needBase && !W.builds.some((b) => !b.dead && b.owner === 0)) this.lose('Základna padla.');
      else if (
        !W.units.some((u) => !u.dead && u.owner === 0) &&
        !W.builds.some((b) => !b.dead && b.owner === 0 && b.def.train)
      )
        this.lose('Nikdo nezbyl.');
    }
  }

  // ── obraz (mimo simulaci) ──
  open() {
    this.q = [];
    this.cur = null;
    this.S.hud.objectives(this.goals);
  }
  intro() {
    const d = this.def;
    this.S.hud.banner(d.name, d.sub, 4.5);
    if (!this.S.to) this.wait = 1.6;
  }
  frame(dt) {
    const S = this.S,
      A = S.app.audio;
    for (const [k, ...a] of this.box.splice(0)) {
      if (k === 'say') this.q.push(a[0]);
      else if (k === 'goal') {
        this.dirty = true;
        A?.ui('vyber');
      } else if (k === 'done') {
        this.dirty = true;
        A?.ui('vyber');
        S.hud.msg('Úkol splněn.', 'ok');
      } else if (k === 'look') {
        S.input.jump({ x: a[0], z: a[1] });
        if (a[2]) S.V.cam.td = a[2];
      } else if (k === 'ping') {
        S.hud.mm.ping(a[0], a[1], '#ffd060');
        this.mk = { x: a[0], z: a[1], t: 7 };
      } else if (k === 'end') {
        this.endQ = { win: a[0], text: a[1], t: this.q.length || this.cur ? 0 : 0.5 };
      }
    }
    const sig =
      this.goals.map((g) => g.text + g.done).join() + (this.clock ? Math.ceil(this.clock.end - this.W.t) : '');
    if (sig !== this.sig || this.dirty) {
      this.sig = sig;
      this.dirty = false;
      const l = this.goals.map((g) => ({ ...g }));
      if (this.clock) {
        const r = Math.max(0, Math.ceil(this.clock.end - this.W.t));
        l.push({ text: `${this.clock.name}: ${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`, clock: true });
      }
      S.hud.objectives(l);
    }
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    if (this.cur) {
      this.cur.t -= dt;
      if (this.cur.t <= 0 && (!A?.busy || A.busy.pri < 4)) this.next();
    } else if (this.q.length) this.next();
    else if (this.endQ) {
      this.endQ.t -= dt;
      if (this.endQ.t <= 0) {
        const e = this.endQ;
        this.endQ = null;
        S.end(e.win, e.text || (e.win ? 'Mise splněna.' : ''));
      }
    }
  }
  /** Kruhy v krajině: cíl úkolu a hlídané místo. */
  marks(dt) {
    const S = this.S,
      m = this.mk;
    if (m) {
      m.t -= dt;
      const k = 1 - (m.t % 1);
      S.V.O.ring(m.x, m.z, 1 + k * 2.6, 0.14, [1.7, 1.3, 0.4], (1 - k) * 0.95);
      if (m.t <= 0) this.mk = null;
    }
    for (const s of this.spots)
      S.V.O.ring(s.x, s.z, s.r, 0.12, s.c || [1.5, 1.2, 0.5], 0.45 + 0.2 * Math.sin(S.time * 3), 1);
  }
  /** Další replika; zavolá ji i Enter nebo klik. */
  next() {
    const S = this.S,
      k = this.q.shift();
    S.app.audio?.dialogStop();
    if (!k) {
      this.cur = null;
      S.hud.dialog(null);
      return;
    }
    const [w, text] = TAZENI[k],
      c = POSTAVY[w];
    this.cur = { k, t: 1.6 + text.length * 0.058 };
    S.app.audio?.dialog(k);
    S.hud.dialog({ ...c, text, more: this.q.length });
  }
  skip() {
    if (!this.cur) return false;
    this.next();
    return true;
  }
}

const wave = (M, owner, list, from, to) => {
  const ids = list.flatMap(([t, n]) => (n > 0 ? M.unit(t, owner, from[0], from[1], n) : []));
  M.order(owner, ids, { t: 'amove', x: to[0], z: to[1] });
  return ids;
};
const K = (d, a, b, c) => [a, b, c][d];

// ── 1. Zhasnutá pec ──
const M1 = {
  id: 'pec',
  marks: [
    [13.5, 52.5, '#fff', 'ty'],
    [66.5, 13.5, '#ff7a5c', '!'],
  ],
  f: 'hut',
  name: 'Zhasnutá pec',
  sub: 'Huť, výuka ovládání a stavění',
  needBase: true,
  cam: [17, 55],
  brief: [
    'Světlo se opozdilo. V Děvínské huti kvůli tomu dohasíná pec a z tmy na východě se ozývá šplouchání, které tam nemá co dělat.',
    'Mistryně Škvárová tě provede základy: těžbou, stavěním, obranou i prvním útokem.',
  ],
  goals: ['Oprav pec a rozjeď základnu', 'Ubraň se nočním nájezdům', 'Znič útes na severovýchodě'],
  light: { period: 520, share: 0.42, wave: 1.7, dir: 0.5, phase: 0.36 },
  cap: 80,
  map: {
    id: 'pec',
    name: 'Zhasnutá pec',
    w: 80,
    h: 68,
    sym: 1,
    seed: 91,
    biome: 'plane',
    ground: 1,
    light: {},
    flora: 1900,
    shapes: [
      { k: 'blob', x: 13, z: 52, rx: 20, rz: 17, lv: 2, p: 3.4 },
      {
        k: 'line',
        pts: [
          [34, -4],
          [36, 13],
          [31, 25],
        ],
        w: 4.4,
        lv: 2,
        n: 1.6,
      },
      { k: 'blob', x: 47, z: 56, rx: 10, rz: 5.5, lv: 0, rot: 0.25, n: 1.8 },
      {
        k: 'line',
        pts: [
          [84, 30],
          [68, 30],
          [58, 25],
        ],
        w: 3,
        lv: 2,
        n: 1.2,
      },
    ],
    ramps: [{ x0: 31, z0: 45.5, x1: 38, z1: 42, w: 8.5, l0: 2, l1: 1 }],
    bases: [
      { x: 13.5, z: 52.5, ang: P * 0.86, start: true, w: 1 },
      { x: 66.5, z: 13.5, ang: -P * 0.28, n: 7, w: 1 },
      { x: 15.5, z: 17.5, ang: -P * 0.7, n: 7, w: 1 },
    ],
    wells: [],
    props: [
      { t: 'skala', x: 45, z: 34, r: 1.5 },
      { t: 'kost', x: 24, z: 29, r: 1.3, rot: 1 },
      { t: 'fulgurit', x: 55, z: 41, r: 1.1 },
    ],
  },
  players: (d) => [
    { faction: 'hut', color: 0, human: true, name: 'Děvínská huť', J: 150, R: 0 },
    { faction: 'priliv', color: 1, name: 'Divoký příliv', noAI: true },
  ],
  setup(M, W) {
    const p = W.players[0];
    p.ban = new Set(['valcovna', 'dok', 'rysovna']);
    const h = M.bld('pec', 0, 13.5, 52.5);
    h.hp = h.hpMax * 0.34;
    M.hq = h.id;
    M.unit('kovar', 0, 19, 50, 4);
    M.unit('nytar', 0, 22, 47, 4);
    const E = [
      M.bld('utes', 1, 66.5, 13.5),
      M.bld('polyp', 1, 61.5, 19.5),
      M.bld('lihen', 1, 58, 11),
      M.bld('sasanka', 1, 57, 18),
    ];
    M.E = E.map((b) => b.id);
    M.unit('hejno', 1, 60, 16, K(M.diff, 3, 5, 7));
    M.unit('jezovka', 1, 63, 18, K(M.diff, 1, 2, 4));
    M.say('m1a');
    M.goal('opr', 'Oprav Vysokou pec', 'Tažením vyber kováře, pravým tlačítkem klikni na pec.');
  },
  tick(M, W) {
    const p = W.players[0],
      h = W.get(M.hq);
    if (!h) return M.lose('Pec vyhasla navždy.');
    const f = M.flags;
    if (h.hp > h.hpMax * 0.93 && M.done('opr')) {
      M.say('m1b');
      M.goal('lid', 'Měj 8 kovářů', 'Klávesa H vybere pec, Q objedná kováře.');
    }
    const k = p.count.kovar || 0;
    if (f.lid === undefined && M.goals.some((g) => g.id === 'lid' && !g.done)) {
      M.text('lid', `Měj 8 kovářů (${Math.min(8, k)}/8)`);
      if (k >= 8 && M.done('lid')) {
        M.say('m1c');
        M.goal('kot', 'Postav Kotelnu', 'Vyber kováře, B a pak W. Klikni na volné místo.');
        M.goal('kov', 'Postav Kovárnu', 'Vyber kováře, B a pak R.');
      }
    }
    if (M.has(0, 'kotelna')) M.done('kot');
    if (M.has(0, 'kovarna')) M.done('kov');
    if (M.goals.some((g) => g.id === 'kov') && !f.prvni) {
      const c = W.builds.some((b) => b.owner === 0 && b.type === 'kovarna');
      if ((c || W.t > 260) && M.once('prvni'))
        M.after(16, () => {
          M.say('m1d');
          M.ping(37, 43);
          wave(M, 1, [['hejno', K(M.diff, 3, 4, 5)]], [52, 30], [18, 49]);
          M.goal('obr', 'Ubraň základnu');
          M.t1 = W.t;
        });
    }
    if (M.t1 && W.t > M.t1 + 12 && !f.obr && !M.near(20, 48, 22, (u) => u.owner === 1).length && M.once('obr')) {
      M.done('obr');
      M.say('m1e', 'm1f');
      M.goal('jim', 'Postav Jímku na parním průduchu', 'B a pak E, potom klikni na průduch u ložiska.');
      M.goal('voj', 'Shromáždi 10 Nýtařů a 2 Topiče', 'Vyber Kovárnu, Q a W. Pravým tlačítkem jim urči místo srazu.');
      let n = 0;
      M.nt = M.every(K(M.diff, 105, 85, 72), () => {
        n++;
        if (W.light.at(18, 48) > 0.5) return;
        wave(
          M,
          1,
          [
            ['hejno', Math.min(9, 2 + Math.round(n * K(M.diff, 0.6, 1, 1.35)))],
            ['jezovka', n > 1 ? Math.min(5, Math.round(n * K(M.diff, 0.4, 0.7, 1))) : 0],
          ],
          [52, 28],
          [18, 49]
        );
      });
    }
    if (M.has(0, 'jimka')) M.done('jim');
    if (M.goals.some((g) => g.id === 'voj' && !g.done)) {
      const a = p.count.nytar || 0,
        b = p.count.topic || 0;
      M.text('voj', `Shromáždi 10 Nýtařů a 2 Topiče (${Math.min(10, a)}/10, ${Math.min(2, b)}/2)`);
      if (a >= 10 && b >= 2) M.done('voj');
    }
    if (
      ((f.obr && M.goals.find((g) => g.id === 'voj')?.done && W.light.at(20, 46) > 0.4) || (W.t > 640 && f.obr)) &&
      M.once('den')
    ) {
      M.done('voj');
      M.say('m1h');
      M.ping(62, 15);
      M.goal('utes', 'Znič útes na severovýchodě', 'F2 vybere vojsko, A a klik na cíl je útok s postupem.');
    }
    if (f.obr && M.goals.find((g) => g.id === 'voj')?.done && !f.den && M.once('cek')) M.say('m1g');
    const l = M.alive(M.E);
    if (f.den) M.text('utes', `Znič útes na severovýchodě (zbývá ${l.length})`);
    if (!l.length && M.once('konec')) {
      M.goal('utes', 'Znič útes na severovýchodě');
      M.done('utes');
      M.say('m1i');
      M.win();
    }
  },
};
// ── 2. Čtyři světla ──
const M2 = {
  id: 'svetla',
  marks: [
    [12.5, 69.5, '#fff', 'ty'],
    [44.5, 68.5, '#ffd27a', '1'],
    [48, 46.5, '#ffd27a', '2'],
    [22, 27, '#ffd27a', '3'],
    [72, 47, '#ffd27a', '4'],
  ],
  f: 'priliv',
  name: 'Čtyři světla',
  sub: 'Příliv, útok ve tmě proti času',
  needBase: true,
  cam: [17, 71],
  brief: [
    'Zrcadla se zastavila a nad Žebry je noc bez konce. Pro Příliv dobrá zpráva, kdyby Chór v údolí nerozsvítil čtyři majáky.',
    'Až se světlo pohne, přijde den a útes neuvidí další noc. Majáky musí zhasnout dřív.',
  ],
  goals: ['Zhasni čtyři Majáky dřív, než se rozední', 'Neztrať Mateřský útes'],
  light: { period: 700, share: 0.5, wave: 2.6, dir: -0.5, phase: 0, lock: 0 },
  cap: 100,
  map: {
    id: 'svetla',
    name: 'Čtyři světla',
    w: 92,
    h: 84,
    sym: 1,
    seed: 44,
    biome: 'kost',
    ground: 1,
    light: {},
    flora: 2300,
    shapes: [
      { k: 'blob', x: 13, z: 68, rx: 18, rz: 16, lv: 2, p: 3.2 },
      {
        k: 'line',
        pts: [
          [-4, 40],
          [14, 42],
          [24, 36],
        ],
        w: 4,
        lv: 2,
        n: 1.6,
      },
      { k: 'blob', x: 48, z: 47, rx: 8, rz: 6, lv: 2, rot: 0.4, n: 1.4 },
      {
        k: 'line',
        pts: [
          [58, 88],
          [60, 70],
          [70, 62],
        ],
        w: 4.4,
        lv: 2,
        n: 1.6,
      },
      {
        k: 'line',
        pts: [
          [40, -4],
          [42, 14],
          [36, 22],
        ],
        w: 4,
        lv: 2,
        n: 1.4,
      },
      { k: 'blob', x: 76, z: 16, rx: 18, rz: 14, lv: 2, p: 3.2 },
      { k: 'blob', x: 32, z: 60, rx: 5, rz: 3.4, lv: 0, rot: 0.6 },
    ],
    ramps: [
      { x0: 29.5, z0: 66, x1: 36.5, z1: 67.5, w: 8.5, l0: 2, l1: 1 },
      { x0: 62, z0: 24.5, x1: 56, z1: 28, w: 8.5, l0: 2, l1: 1 },
      { x0: 46, z0: 52, x1: 44, z1: 57.5, w: 7, l0: 2, l1: 1 },
    ],
    bases: [
      { x: 12.5, z: 69.5, ang: P * 0.75, start: true },
      { x: 78.5, z: 13.5, ang: -P * 0.25, n: 8, w: 1 },
      { x: 12.5, z: 26.5, ang: P, n: 7, w: 1 },
      { x: 76.5, z: 74.5, ang: P * 0.25, n: 7, w: 1 },
    ],
    wells: [],
    props: [
      { t: 'zebro', x: 30, z: 46, r: 0.9, s: 1.5 },
      { t: 'zebro', x: 35, z: 43, r: 0.9, s: 1.3, rot: 0.3 },
      { t: 'zebro', x: 66, z: 46, r: 0.9, s: 1.5, rot: 0.6 },
      { t: 'kost', x: 54, z: 60, r: 1.4, rot: 2 },
    ],
  },
  players: (d) => [
    { faction: 'priliv', color: 1, human: true, name: 'Příliv', J: 260, R: 60 },
    { faction: 'chor', color: 4, name: 'Chór', noAI: true },
  ],
  setup(M, W) {
    M.hq = M.bld('utes', 0, 12.5, 69.5).id;
    M.bld('polyp', 0, 19.5, 64.5);
    M.bld('lihen', 0, 21, 72);
    M.unit('poustevnik', 0, 16, 66, 8);
    M.unit('hejno', 0, 25, 66, 6);
    M.unit('jezovka', 0, 23, 63, 3);
    for (const u of W.units)
      if (u.def.worker) {
        const t = W.treesNear(12.5, 69.5, 12);
        u.order = { t: 'gather', res: t[u.id % t.length].id };
      }
    const at = [
        [44.5, 68.5],
        [48, 46.5],
        [22, 27],
        [72, 47],
      ],
      g = [
        [
          ['tenor', 2],
          ['sopran', 1],
        ],
        [
          ['tenor', 2],
          ['sopran', 3],
        ],
        [
          ['tenor', 4],
          ['sopran', 3],
          ['fuga', 2],
        ],
        [
          ['tenor', 5],
          ['sopran', 4],
          ['kanon', 2],
        ],
      ];
    M.L = at.map(([x, z], i) => {
      const b = M.bld('majak', 1, x, z);
      if (i > 0) M.bld('cocka', 1, x + (i === 2 ? 4 : -4), z + 2);
      const k = K(M.diff, 0.7, 1, 1.4);
      g[i].forEach(([t, n]) => M.unit(t, 1, x + 2, z + 2.6, Math.max(1, Math.round(n * k)), { t: 'hold' }));
      return b.id;
    });
    M.at = at;
    M.bld('klenba', 1, 78.5, 13.5);
    M.bld('majak', 1, 71, 18);
    M.bld('zkusebna', 1, 70, 11);
    M.bld('cocka', 1, 66, 20);
    M.unit('stripek', 1, 80, 15, 5);
    M.day = K(M.diff, 960, 840, 720);
    M.clock = { name: 'Do rozednění', end: M.day };
    M.say('m2a', 'm2b');
    M.goal('maj', 'Zhasni 4 Majáky (0/4)');
    M.goal('uts', 'Ochraň Mateřský útes');
    M.after(34, () => {
      M.say('m2c');
      M.ping(...at[0]);
    });
    M.after(75, () => M.say('m2d'));
    let n = 0;
    M.every(
      K(M.diff, 130, 100, 78),
      () => {
        n++;
        const t = [
          ['tenor', 1 + Math.floor(n * K(M.diff, 0.4, 0.6, 0.9))],
          ['sopran', Math.floor(n * K(M.diff, 0.4, 0.6, 0.8))],
          ['fuga', n > 3 ? Math.floor(n / 3) : 0],
          ['kanon', n > 5 ? 1 : 0],
        ].map(([a, b]) => [a, Math.min(6, b)]);
        wave(M, 1, t, [62, 25], [16, 66]);
      },
      150
    );
  },
  tick(M, W) {
    if (!W.get(M.hq)) return M.lose('Mateřský útes se rozpadl.');
    const l = M.alive(M.L),
      z = 4 - l.length;
    M.text('maj', `Zhasni 4 Majáky (${z}/4)`);
    if (z >= 1 && M.once('a')) M.say('m2e', 'm2f');
    if (z >= 2 && M.once('b')) M.say('m2g');
    if (z >= 3 && M.once('c')) {
      M.say('m2h', 'm2i');
    }
    if (z === 4 && M.once('k')) {
      M.done('maj');
      M.done('uts');
      M.clock = null;
      M.say('m2j');
      M.win();
    }
    if (W.t > M.day - 60 && l.length && M.once('sv')) {
      W.light.lock = null;
      W.light.phase = 0.96 - W.light.t / W.light.period;
    }
    if (W.t > M.day && l.length) M.lose('Rozednilo se dřív, než majáky zhasly.');
  },
};
// ── 3. Jdi se světlem ──
const M3 = {
  id: 'ladicky',
  marks: [
    [13, 30, '#fff', 'ty'],
    [44.5, 27.5, '#ffc2e2', '1'],
    [82.5, 24.5, '#ffc2e2', '2'],
    [121.5, 31.5, '#ffc2e2', '3'],
  ],
  f: 'chor',
  name: 'Jdi se světlem',
  sub: 'Chór, pochod bez základny',
  noBase: true,
  cam: [14, 33],
  brief: [
    'Kantor Ut má v kapse tři tóny a před sebou celou Solnou pláň. Na ní stojí tři ladičky, staré jako zrcadla.',
    'Světlo se plouží na východ a s ním jediné místo, kde sklo vydrží. Žádná základna, žádné posily na zavolání. Jen pochod.',
  ],
  goals: ['Doveď Kantora ke třem ladičkám', 'Kantor nesmí zemřít', 'Drž se v pásu světla'],
  light: { period: 780, share: 0.2, wave: 1.25, dir: 0, phase: 0.795 },
  map: {
    id: 'ladicky',
    name: 'Jdi se světlem',
    w: 136,
    h: 58,
    sym: 1,
    seed: 63,
    biome: 'sul',
    ground: 1,
    light: {},
    flora: 2600,
    shapes: [
      {
        k: 'line',
        pts: [
          [-4, 8],
          [30, 9],
          [44, 14],
        ],
        w: 6,
        lv: 2,
        n: 2,
      },
      {
        k: 'line',
        pts: [
          [-4, 53],
          [24, 51],
          [40, 54],
        ],
        w: 5,
        lv: 2,
        n: 2,
      },
      { k: 'blob', x: 56, z: 45, rx: 11, rz: 6, lv: 0, rot: 0.2, n: 2 },
      {
        k: 'line',
        pts: [
          [62, -4],
          [64, 12],
          [70, 19],
        ],
        w: 4,
        lv: 2,
        n: 1.6,
      },
      { k: 'blob', x: 88, z: 40, rx: 7, rz: 5, lv: 2, rot: 0.5, n: 1.6 },
      {
        k: 'line',
        pts: [
          [96, -4],
          [98, 10],
          [106, 14],
        ],
        w: 5,
        lv: 2,
        n: 1.6,
      },
      {
        k: 'line',
        pts: [
          [108, 62],
          [112, 48],
          [122, 44],
        ],
        w: 4,
        lv: 2,
        n: 1.6,
      },
    ],
    ramps: [],
    bases: [],
    wells: [],
    props: [
      { t: 'fulgurit', x: 24, z: 22, r: 1.1 },
      { t: 'skala', x: 42, z: 38, r: 1.5 },
      { t: 'fulgurit', x: 74, z: 32, r: 1.2 },
      { t: 'kost', x: 100, z: 28, r: 1.4, rot: 1 },
      { t: 'fulgurit', x: 116, z: 24, r: 1.2 },
    ],
  },
  players: (d) => [
    { faction: 'chor', color: 4, human: true, name: 'Kantorův sbor' },
    { faction: 'priliv', color: 3, name: 'Divoký příliv', noAI: true },
    { faction: 'hut', color: 5, name: 'Rezovi lidé', noAI: true },
  ],
  setup(M, W) {
    const d = M.diff;
    for (const p of W.players) p.cap = 999;
    const u = W.get(M.unit('kantor', 0, 13, 30)[0]);
    M.ut = u.id;
    u.hero = true;
    u.title = 'Kantor Ut';
    u.hpMax = u.hp = K(d, 260, 200, 150);
    u.leskMax = u.lesk = K(d, 240, 190, 150);
    u.en = u.enMax = 200;
    M.unit('tenor', 0, 17, 29, K(d, 6, 5, 4));
    M.unit('sopran', 0, 12, 27, K(d, 5, 4, 4));
    M.unit('fuga', 0, 13, 34, 2);
    M.unit('kanon', 0, 9, 30, K(d, 2, 1, 1));
    W.players[0].tech.add('tah');
    M.K = [
      [44.5, 27.5],
      [82.5, 24.5],
      [121.5, 31.5],
    ];
    M.F = M.K.map(([x, z]) => {
      const b = M.bld('ladicka', 0, x, z);
      b.inv = true;
      return b.id;
    });
    M.n = 0;
    M.tune = 0;
    const g = (l, x, z, o = 1) =>
      l.map(([t, n]) => M.unit(t, o, x, z, Math.max(1, Math.round(n * K(d, 0.7, 1, 1.35))), { t: 'hold' }));
    g([['hejno', 4]], 31, 32);
    g(
      [
        ['hejno', 4],
        ['jezovka', 3],
      ],
      45,
      32
    );
    g(
      [
        ['zelva', 1],
        ['jezovka', 4],
      ],
      62,
      28
    );
    g(
      [
        ['pistolnice', 2],
        ['hejno', 5],
      ],
      70,
      26
    );
    M.bld('baterie', 2, 84, 31);
    M.bld('baterie', 2, 87, 20);
    g(
      [
        ['nytar', 6],
        ['topic', 2],
      ],
      85,
      26,
      2
    );
    g(
      [
        ['nytar', 5],
        ['beran', 1],
      ],
      99,
      30,
      2
    );
    g(
      [
        ['houfnice', 2],
        ['nytar', 5],
      ],
      108,
      26,
      2
    );
    M.bld('baterie', 2, 116, 34);
    M.bld('baterie', 2, 118, 27);
    g(
      [
        ['nytar', 7],
        ['topic', 3],
        ['beran', 2],
        ['houfnice', 1],
      ],
      119,
      32,
      2
    );
    M.say('m3a', 'm3b');
    M.goal('lad', 'Rozezni tři ladičky (0/3)');
    M.goal('ut', 'Kantor Ut musí přežít');
    M.goal('sv', 'Zůstaň v pásu světla');
    M.ping(44, 27);
    let n = 0;
    M.every(
      K(d, 34, 26, 20),
      () => {
        n++;
        const l = W.units.filter((q) => q.owner === 0 && !q.dead);
        if (!l.length) return;
        const L = l.filter((q) => W.light.at(q.x, q.z) < 0.35);
        const t = L.length > 1 ? L[0] : null;
        if (!t && n % 3) return;
        const c = t || W.get(M.ut) || l[0],
          x = Math.max(4, c.x - (t ? 13 : 17)),
          z = Math.max(16, Math.min(44, c.z + W.rand() * 16 - 8));
        wave(
          M,
          1,
          [
            ['hejno', Math.min(8, 2 + Math.round(n * 0.3))],
            ['jezovka', t ? 2 : 0],
            ['manta', n > 12 && t ? 2 : 0],
          ],
          [x, z],
          [c.x, c.z]
        );
      },
      60
    );
  },
  tick(M, W) {
    const u = W.get(M.ut);
    if (!u) return M.lose('Kantor Ut umlkl a s ním i ladičky.');
    const [x, z] = M.K[Math.min(2, M.n)],
      dt = 0.25;
    M.spots = M.n < 3 ? [{ x, z, r: 4.2 }] : [];
    if (M.n < 3 && hyp(u.x - x, u.z - z) < 4.4) {
      if (M.n === 0 && M.once('p')) M.say('m3c');
      const foe = M.near(x, z, 6.5, (q) => q.owner !== 0).length;
      if (!foe) M.tune += dt;
      M.text(
        'lad',
        foe ? `Vyčisti okolí ladičky (${M.n}/3)` : `Ladička zní: ${Math.min(15, Math.floor(M.tune))}/15 s (${M.n}/3)`
      );
      W.get(M.F[M.n]).work = W.t;
      if (M.tune >= 15) {
        M.n++;
        M.tune = 0;
        M.text('lad', `Rozezni tři ladičky (${M.n}/3)`);
        W.emit({ e: 'cast', a: 'souzvuk', x, z, ux: x, uz: z, id: u.id });
        for (const q of W.units)
          if (q.owner === 0 && !q.dead && hyp(q.x - x, q.z - z) < 14) {
            q.lesk = q.leskMax;
            q.hp = Math.min(q.hpMax, q.hp + 40);
          }
        if (M.n === 1) {
          M.say('m3d', 'm3e', 'm3f');
          M.unit('sopran', 0, x - 5, z, 2);
          M.unit('tenor', 0, x - 5, z + 2, 2);
          M.unit('fuga', 0, x - 6, z - 2, 1);
          M.ping(...M.K[1]);
        }
        if (M.n === 2) {
          M.say('m3g', 'm3h');
          M.unit('tenor', 0, x - 5, z, 3);
          M.unit('kanon', 0, x - 6, z + 2, 1);
          M.unit('flazolet', 0, x - 5, z - 3, 3);
          M.unit('sopran', 0, x - 6, z - 1, 2);
          M.ping(...M.K[2]);
        }
        if (M.n === 3) {
          M.done('lad');
          M.done('ut');
          M.done('sv');
          M.say('m3i');
          M.win();
        }
      }
    } else if (M.tune > 0) {
      M.tune = Math.max(0, M.tune - dt * 0.5);
      M.text('lad', `Vrať se k ladičce (${M.n}/3)`);
    } else M.text('lad', `Rozezni tři ladičky (${M.n}/3)`);
  },
};
// ── 4. Světlolom ──
const M4 = {
  id: 'svetlolom',
  marks: [
    [113.5, 113.5, '#fff', 'ty'],
    [64, 64, '#ff7a5c', '!'],
  ],
  f: 'hut',
  name: 'Světlolom',
  sub: 'Všichni proti Brzdě',
  needBase: true,
  brief: [
    'V kráteru Kotel stojí Brzda, stroj, který chytil zrcadla za obruč a nepustí. Rez pod ním láme rudu, kterou věčné slunce drolí ze skály.',
    'Huť, Příliv i Chór mají poprvé jeden plán: dobýt kráter, Brzdu rozbít a udržet to místo, dokud se zrcadla znovu neroztočí.',
  ],
  goals: ['Znič Brzdu v kráteru', 'Udrž kráter, než se zrcadla rozběhnou'],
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
    { faction: 'hut', color: 0, human: true, name: 'Děvínská huť', start: 2, J: 300, R: 100 },
    {
      faction: 'hut',
      color: 5,
      name: 'Rez',
      start: 0,
      team: 1,
      diff: [0, 1, 2][d],
      J: 600,
      R: 300,
      bonus: [1, 1.15, 1.35][d],
    },
    { faction: 'priliv', color: 1, name: 'Příliv', start: 1, team: 0, diff: 1, J: 200, R: 50 },
    { faction: 'chor', color: 4, name: 'Chór', start: 3, team: 0, diff: 1, J: 200, R: 50 },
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
    M.goal('brz', 'Znič Brzdu v kráteru');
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
      M.text('brz', `Znič Brzdu v kráteru (${Math.ceil(q * 100)} %)`);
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
        if (M.lost > 75) return M.lose('Brzda se zase zakousla. Zrcadla stojí.');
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
export const MISSIONS = [M1, M2, M3, M4];

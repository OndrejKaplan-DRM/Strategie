// Živé jeviště za hlavní nabídkou: malá skutečná bitva tří národů pod putujícím světlem.
import { World, DT } from '../sim/world.js';
import { buildMap } from '../sim/mapgen.js';
import { command } from '../sim/commands.js';
import { View } from '../gfx/view.js';
import { rng, hyp } from '../core/math.js';

const DEF = {
  id: 'jeviste',
  name: '',
  w: 88,
  h: 76,
  sym: 1,
  seed: 71,
  biome: 'plane',
  ground: 1,
  light: { dir: 0.12, period: 46, phase: 0.08, wave: 1.15, share: 0.46, soft: 0.05 },
  shapes: [
    {
      k: 'line',
      pts: [
        [-4, 14],
        [22, 15],
        [36, 9],
        [58, 10],
        [92, 17],
      ],
      w: 8,
      lv: 2,
      n: 2,
    },
    {
      k: 'line',
      pts: [
        [56, 4],
        [80, 6],
      ],
      w: 5,
      lv: 3,
      n: 1.4,
    },
    { k: 'blob', x: 74, z: 58, rx: 10, rz: 6, lv: 0, rot: -0.3, n: 1.8 },
    { k: 'blob', x: 20, z: 60, rx: 8, rz: 5, lv: 2, n: 1.2 },
  ],
  ramps: [],
  bases: [{ x: 60.5, z: 24.5, ang: -1.5, n: 7, w: 1 }],
  wells: [{ x: 39.5, z: 47.5 }],
  props: [
    { t: 'skala', x: 47, z: 24, r: 1.5 },
    { t: 'fulgurit', x: 70, z: 34, r: 1.2 },
    { t: 'kost', x: 36, z: 30, r: 1.3, rot: 0.6 },
    { t: 'fulgurit', x: 41, z: 21, r: 1 },
  ],
  flora: 2600,
};
const SIDE = [
  {
    f: 'hut',
    color: 0,
    gate: [30, 42],
    pool: ['nytar', 'nytar', 'nytar', 'topic', 'beran', 'houfnice'],
    big: 'vyhen',
    b: [
      ['valcovna', 32, 24],
      ['kotelna', 38, 23],
      ['baterie', 42, 34],
      ['kovarna', 27, 30],
    ],
  },
  {
    f: 'priliv',
    color: 1,
    gate: [78, 47],
    pool: ['hejno', 'hejno', 'hejno', 'jezovka', 'jezovka', 'zelva', 'pistolnice', 'manta'],
    big: 'leviatan',
    b: [
      ['utes', 74, 38],
      ['vir', 80, 30],
      ['sasanka', 69, 41],
      ['polyp', 68, 46],
    ],
  },
  {
    f: 'chor',
    color: 2,
    gate: [58, 21],
    pool: ['tenor', 'tenor', 'sopran', 'sopran', 'fuga', 'kanon', 'flazolet'],
    big: 'requiem',
    b: [
      ['klenba', 58, 22],
      ['majak', 53, 27],
      ['kur', 65, 21],
      ['cocka', 63, 29],
    ],
  },
];
export class Stage {
  /** Modely, které jeviště potřebuje. */
  static need() {
    return [...View.svet(), ...SIDE.flatMap((s) => [...s.pool, s.big, ...s.b.map((b) => b[0])])];
  }
  constructor(app) {
    this.app = app;
    const W = (this.W = new World(
      buildMap(structuredClone(DEF)),
      SIDE.map((s) => ({ faction: s.f, color: s.color })),
      { empty: true, noEnd: true, reveal: true, seed: 5, cap: 400 }
    ));
    this.R = rng(17);
    this.V = new View(app.E, W, { team: 0, me: -1, audio: null, particles: 5000, q: app.q });
    this.V.P.k = app.q.partK;
    this.V.shakeK = 0.3;
    this.V.barsAll = 'none';
    this.t = 0;
    this.acc = 0;
    this.next = [0, 0, 0];
    this.bigT = 26;
    SIDE.forEach((s, i) => {
      for (const [t, x, z] of s.b) {
        const b = W.addBuilding(t, i, x, z, 1);
        b.hpMax = b.hp = 1e7;
        b.face = 0;
        if (b.def.train) b.queue.push({ kind: 'u', type: b.def.train[0], t: 0, total: 1e9, go: true, cost: [0, 0] });
      }
    });
    for (const b of W.builds) this.V.ground(b, true);
    W.nav.refresh();
    W.recount();
    for (let i = 0; i < 3; i++) for (let k = 0; k < 7; k++) this.spawn(i, true);
    for (let i = 0; i < 90; i++) this.step();
    W.events.length = 0;
    this.V.cam.p = 0.6;
    this.V.cam.td = this.V.cam.d = 25;
    this.aim(1);
  }
  spawn(i, near) {
    const s = SIDE[i],
      W = this.W,
      R = this.R;
    let t = R.pick(s.pool);
    if (this.bigT < W.t) {
      t = s.big;
      this.bigT = W.t + 38;
    }
    const [gx, gz] = s.gate,
      x = near ? gx + (55 - gx) * 0.62 + R.range(-2.5, 2.5) : gx + R.range(-2, 2),
      z = near ? gz + (37 - gz) * 0.62 + R.range(-2.5, 2.5) : gz + R.range(-2, 2),
      u = W.addUnit(t, i, x, z);
    u.en = u.enMax;
    command(W, i, [u.id], { t: 'amove', x: 55 + R.range(-3, 3), z: 37 + R.range(-3, 3) });
  }
  /** Kamera pomalu sleduje těžiště boje, ať je v záběru vždycky to hlavní. */
  aim(k) {
    let x = 0,
      z = 0,
      n = 0;
    for (const u of this.W.units)
      if (!u.dead && u.tgt) {
        x += u.x;
        z += u.z;
        n++;
      }
    const c = (this.fc ||= { x: 55, z: 37 });
    if (n < 3) return;
    c.x += (Math.max(48, Math.min(62, x / n)) - c.x) * k;
    c.z += (Math.max(30, Math.min(43, z / n)) - c.z) * k;
  }
  step() {
    const W = this.W;
    W.step();
    if (W.tick % 12 === 0)
      for (let i = 0; i < 3; i++) {
        let n = 0;
        for (const u of W.units)
          if (u.owner === i && !u.dead) {
            n++;
            if (u.order.t === 'idle' && hyp(u.x - 55, u.z - 37) > 4)
              command(W, i, [u.id], { t: 'amove', x: 55 + this.R.range(-3, 3), z: 37 + this.R.range(-3, 3) });
          }
        if (n < 10 && W.t > this.next[i]) {
          this.spawn(i);
          this.next[i] = W.t + 1;
        }
      }
  }
  frame(dt) {
    this.t += dt;
    const vit = this.app.vit;
    if (vit) return this.vitrina(dt, vit);
    this.acc += Math.min(dt, 0.12);
    let n = 0;
    while (this.acc >= DT && n < 4) {
      this.step();
      this.acc -= DT;
      n++;
    }
    if (n === 4) this.acc = 0;
    const c = this.V.cam,
      a = innerWidth / innerHeight,
      off = a > 1.2 ? 5.2 : 0;
    this.aim(1 - Math.exp(-dt / 5));
    c.x = this.fc.x - off + Math.sin(this.t * 0.07) * 1.2;
    c.z = this.fc.z - 1.4 + Math.sin(this.t * 0.053) * 0.8;
    c.yaw = Math.sin(this.t * 0.045) * 0.16;
    this.V.frame(dt, this.acc / DT);
    this.W.events.length = 0;
    this.V.render();
    this.title();
  }
  /** Nápis rozsvěcí skutečné světlo z krajiny za ním. */
  title() {
    const e = this.app.menu?.logo;
    if (!e || !e.isConnected) return;
    if (this.t - (this.tt || -1) < 0.06) return;
    this.tt = this.t;
    const r = this.r?.e === e ? this.r : (this.r = { e, b: e.getBoundingClientRect() }),
      b = r.b,
      L = this.W.light,
      N = 12,
      st = [];
    if (!b.width) return;
    for (let i = 0; i <= N; i++) {
      const x = b.left + (b.width * i) / N,
        g = this.V.pick((x / innerWidth) * 2 - 1, 1 - ((b.top + b.height * 0.75) / innerHeight) * 2, 0),
        l = L.at(g.x, g.z),
        h = 4 * l * (1 - l),
        c = [
          [92, 110, 172],
          [255, 208, 126],
          [255, 246, 222],
        ],
        q = [0, 1, 2].map((k) => Math.round(c[0][k] + (c[1][k] - c[0][k]) * l + (c[2][k] - c[1][k]) * h * 0.9 * l));
      st.push(`rgb(${q}) ${((i / N) * 100).toFixed(0)}%`);
    }
    e.style.backgroundImage = `linear-gradient(100deg, ${st.join(', ')})`;
  }
  vitrina(dt, v) {
    const E = this.app.E,
      P = this.app.por,
      r = E.r;
    P.talk = 0;
    P.setup(v.type, v.color, this.t, 'full', E.W / E.H, {
      zoom: v.zoom || 1.7,
      anim: {
        v: v.walk ? 1 : 0,
        w: v.walk ? this.t * 7 : 0.6,
        k: v.hit ? ((this.t * 0.7) % 1.6 > 1 ? -1 : (this.t * 0.7) % 1.6) : -1,
        prod: 1,
      },
    });
    const c = P.cam;
    c.setViewOffset(E.W, E.H, innerWidth > 980 ? -E.W * 0.225 : 0, 0, E.W, E.H);
    c.updateProjectionMatrix();
    r.setRenderTarget(E.main);
    r.info.reset();
    r.setClearColor(0, 1);
    r.clear(true, true, true);
    P.studio(() => {
      r.render(P.scene, c);
      r.render(P.b.scene, c);
    });
    c.clearViewOffset();
    E.finish();
  }
  dispose() {
    this.V.dispose();
  }
}

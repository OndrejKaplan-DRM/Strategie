// Mise: skriptování (vlny, cíle, hlídání podmínek), vzkazy obrazu, dialogy a úvodní záběr.
import { command } from '../../sim/commands.js';
import { BUILDINGS } from '../../data/buildings.js';
import { TAZENI, POSTAVY } from '../../data/hlasy.js';
import { EPIZODA1 } from '../../data/epizoda1.js';
import { hyp } from '../../core/math.js';

export const P = Math.PI;
const REPLIKY = { ...TAZENI, ...EPIZODA1 };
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
    this.hodiny = null; // stopky v ději: { text, od: minuty na začátku, k: minut za vteřinu hry }
    this.spots = [];
  }
  players() {
    return this.def.players(this.diff, this.S.cfg?.souper).map((p, i) => ({ start: i, team: i ? 1 : 0, ...p }));
  }
  start(W) {
    this.W = W;
    this.def.setup(this, W);
    W.nav.refresh();
    W.recount();
  }
  // ── skriptování ──
  /** Naplánuje děj podle jména (funkce v `deje` mise). Rozehraná mise je tak jen hromádka dat a jde kdykoli uložit. */
  after(s, a) {
    this.timers.push({ t: this.W.t + s, a, n: 0 });
  }
  /** Děj opakovaný po s vteřinách; dostane i pořadí, po kolikáté běží. */
  every(s, a, first = s) {
    this.timers.push({ t: this.W.t + first, a, n: 0, s });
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
  /** Krátká psaná zpráva bez hlasu, jako hlásí hra dokončený výzkum. */
  zprava(text) {
    this.ui('zprava', text);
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
          this.def.deje[q.a](this, W, ++q.n);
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
    // po nahrání pozice zůstane rozepsaný rozhovor, přerušená replika zazní znovu
    this.q = [...(this.cur ? [this.cur.k] : []), ...(this.q || [])];
    this.cur = null;
    this.dirty = true;
  }
  intro() {
    const d = this.def;
    if (!d.tise) this.S.hud.banner(d.name, d.sub, 4.5);
    this.wait = this.S.nahrano ? 0.8 : 1.6;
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
      } else if (k === 'zprava') S.hud.msg(a[0], 'tip', 9);
      else if (k === 'look') {
        S.input.jump({ x: a[0], z: a[1] });
        if (a[2]) S.V.cam.td = a[2];
      } else if (k === 'ping') {
        S.hud.mm.ping(a[0], a[1], '#ffd060');
        this.mk = { x: a[0], z: a[1], t: 7 };
      } else if (k === 'end') {
        if (!a[0]) this.q.length = 0; // po prohře už nikdo další nemluví
        this.endQ = { win: a[0], text: a[1], t: this.q.length || this.cur ? 0 : 0.5 };
      }
    }
    const h = this.hodiny,
      min = h ? Math.floor(h.od + this.W.t * h.k) : 0,
      sig =
        this.goals.map((g) => g.text + g.done).join() + (this.clock ? Math.ceil(this.clock.end - this.W.t) : '') + min;
    if (sig !== this.sig || this.dirty) {
      this.sig = sig;
      this.dirty = false;
      const l = this.goals.map((g) => ({ ...g }));
      if (this.clock) {
        const r = Math.max(0, Math.ceil(this.clock.end - this.W.t));
        l.push({ text: `${this.clock.name}: ${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`, clock: true });
      }
      if (h)
        l.push({ text: `${h.text} ${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`, clock: true });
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
    if (k[0] === '-') {
      // ticho mezi replikami patří k ději
      this.cur = { k, t: +k.slice(1) };
      S.hud.dialog(null);
      return;
    }
    const [w, text] = REPLIKY[k],
      c = POSTAVY[w];
    // bez hlasu čas na přečtení, s hlasem tak dlouho, dokud postava nedomluví
    this.cur = { k, t: 1.6 + text.length * 0.058 };
    S.app.audio?.dialog(k, (s) => {
      if (this.cur?.k === k) this.cur.t = s + 0.5;
    });
    S.hud.dialog({ ...c, text, more: this.q.length });
  }
  skip() {
    if (!this.cur) return false;
    this.next();
    return true;
  }
}

export const wave = (M, owner, list, from, to) => {
  const ids = list.flatMap(([t, n]) => (n > 0 ? M.unit(t, owner, from[0], from[1], n) : []));
  M.order(owner, ids, { t: 'amove', x: to[0], z: to[1] });
  return ids;
};
export const K = (d, a, b, c) => [a, b, c][d];

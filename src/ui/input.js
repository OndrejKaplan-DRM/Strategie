// Myš a klávesnice: výběr, rozkazy, režimy cílení, stavění, skupiny, posun kamery.
import { BUILDINGS } from '../data/buildings.js';
import { ABILITIES } from '../data/units.js';
import { canPlace } from '../sim/place.js';
import { clamp, hyp } from '../core/math.js';
import { el } from './hud.js';
import { Touch } from './touch.js';

export class Input {
  constructor(S) {
    this.S = S;
    this.V = S.V;
    this.W = S.W;
    this.groups = {};
    this.keys = new Set();
    this.m = null;
    this.mx = innerWidth / 2;
    this.my = innerHeight / 2;
    this.inside = true;
    this.lastG = [0, 0];
    this.clickT = 0;
    this.box = el('div', 'selbox');
    this.box.hidden = true;
    S.app.ui.append(this.box);
    this.idleI = 0;
    this.hqI = 0;
    this.off = [];
    const c = S.app.canvas;
    const on = (t, e, f, o) => {
      t.addEventListener(e, f, o);
      this.off.push(() => t.removeEventListener(e, f, o));
    };
    on(c, 'mousedown', (e) => this.down(e));
    on(window, 'mousemove', (e) => this.move(e));
    on(window, 'mouseup', (e) => this.up(e));
    on(
      c,
      'wheel',
      (e) => {
        e.preventDefault();
        this.wheel(e);
      },
      { passive: false }
    );
    on(window, 'contextmenu', (e) => {
      if (S.active()) e.preventDefault();
    });
    on(window, 'keydown', (e) => this.keydown(e));
    on(window, 'keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'AltLeft') {
        e.preventDefault(); // jinak prohlížeč na Windows přejde do své nabídky
        S.technika(false);
      }
    });
    on(window, 'blur', () => {
      this.keys.clear();
      S.technika(false);
      this.pan = null;
      this.drag = null;
      this.box.hidden = true;
    });
    on(document, 'mouseleave', () => {
      this.inside = false;
    });
    on(document, 'mouseenter', () => {
      this.inside = true;
    });
    const mm = S.hud.mini;
    on(mm, 'mousedown', (e) => {
      e.preventDefault();
      if (e.button === 0 && !this.m) {
        this.mmDrag = true;
        this.jump(S.hud.mm.toWorld(e));
      } else {
        const p = S.hud.mm.toWorld(e);
        if (this.m) this.fire(p, null, e);
        else if (e.button === 2) this.smart(p, null, e);
      }
    });
    on(window, 'mousemove', (e) => {
      if (this.mmDrag) this.jump(S.hud.mm.toWorld(e));
    });
    on(window, 'mouseup', () => {
      this.mmDrag = false;
    });
    new Touch(this);
  }
  dispose() {
    for (const f of this.off) f();
    this.box.remove();
  }
  jump(p) {
    this.V.cam.x = clamp(p.x, 2, this.W.map.w - 2);
    this.V.cam.z = clamp(p.z, 2, this.W.map.h - 2);
  }
  ndc(e) {
    return [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
  }
  ground(e) {
    const [x, y] = this.ndc(e);
    const g = this.V.pickGround(x, y);
    return { x: clamp(g.x, 1, this.W.map.w - 1), z: clamp(g.z, 1, this.W.map.h - 1) };
  }
  // ── myš ──
  down(e) {
    if (!this.S.active()) return;
    document.activeElement?.blur?.();
    this.S.app.audio?.unlock();
    if (e.button === 1) {
      e.preventDefault();
      this.pan = { x: e.clientX, y: e.clientY, cx: this.V.cam.x, cz: this.V.cam.z };
      return;
    }
    if (e.button === 0) {
      if (this.V.place) {
        this.putBuilding(e);
        return;
      }
      if (this.m) {
        this.fire(this.ground(e), this.V.pickEnt(e.clientX, e.clientY), e);
        return;
      }
      this.drag = { x: e.clientX, y: e.clientY, on: false };
    }
    if (e.button === 2) {
      if (this.V.place || this.m) {
        this.cancel();
        return;
      }
      this.smart(this.ground(e), this.V.pickEnt(e.clientX, e.clientY), e);
    }
  }
  move(e) {
    this.mx = e.clientX;
    this.my = e.clientY;
    this.inside = true;
    if (!this.S.active()) return;
    if (this.pan) {
      const k = (this.V.cam.d * 0.62) / innerHeight;
      this.V.cam.x = this.pan.cx - (e.clientX - this.pan.x) * k * 1.05;
      this.V.cam.z = this.pan.cz - (e.clientY - this.pan.y) * k * 1.3;
      return;
    }
    if (this.drag) {
      const d = this.drag;
      if (!d.on && hyp(e.clientX - d.x, e.clientY - d.y) > 6) {
        d.on = true;
        this.box.hidden = false;
      }
      if (d.on)
        Object.assign(this.box.style, {
          left: Math.min(d.x, e.clientX) + 'px',
          top: Math.min(d.y, e.clientY) + 'px',
          width: Math.abs(d.x - e.clientX) + 'px',
          height: Math.abs(d.y - e.clientY) + 'px',
        });
    }
  }
  up(e) {
    if (e.button === 1) {
      this.pan = null;
      return;
    }
    if (e.button !== 0 || !this.drag) return;
    const d = this.drag;
    this.drag = null;
    this.box.hidden = true;
    if (!this.S.active()) return;
    const add = e.shiftKey;
    if (d.on) {
      const x0 = Math.min(d.x, e.clientX),
        x1 = Math.max(d.x, e.clientX),
        y0 = Math.min(d.y, e.clientY),
        y1 = Math.max(d.y, e.clientY),
        l = this.inRect(x0, y0, x1, y1);
      if (l.length || !add) this.select(l, add);
      return;
    }
    const t = this.V.pickEnt(e.clientX, e.clientY),
      now = performance.now(),
      dbl = now - this.clickT < 320 && t && this.clickId === t.id;
    this.clickT = now;
    this.clickId = t ? t.id : 0;
    this.V.selRes = 0;
    if (!t) {
      if (!add) this.select([]);
      return;
    }
    if (t.kind === 't' || t.kind === 'w') {
      this.select([]);
      this.V.selRes = t.id;
      this.S.hud.changed();
      return;
    }
    if ((dbl || e.ctrlKey) && t.owner === this.S.me) {
      const l = (t.kind === 'u' ? this.W.units : this.W.builds).filter(
        (u) => !u.dead && u.owner === this.S.me && u.type === t.type && this.onScreen(u)
      );
      this.select(
        l.map((u) => u.id),
        add
      );
      return;
    }
    if (add && this.V.sel.has(t.id)) {
      this.V.sel.delete(t.id);
      this.S.hud.changed();
      return;
    }
    this.select([t.id], add && t.owner === this.S.me);
  }
  onScreen(u) {
    const p = this.V.pos(u),
      q = this.V.project(p.x, p.y, p.z),
      H = innerHeight - this.S.hud.L.hC * 0.8;
    return q.x > -10 && q.x < innerWidth + 10 && q.y > -10 && q.y < H;
  }
  inRect(x0, y0, x1, y1) {
    const U = [],
      B = [];
    for (const u of this.W.units) {
      if (u.dead || u.owner !== this.S.me) continue;
      const p = this.V.pos(u),
        q = this.V.project(p.x, p.y + p.h * 0.4, p.z);
      if (q.x > x0 - 6 && q.x < x1 + 6 && q.y > y0 - 6 && q.y < y1 + 6) U.push(u);
    }
    const f = U.filter((u) => !u.def.worker);
    if (f.length) return f.map((u) => u.id);
    if (U.length) return U.map((u) => u.id);
    for (const b of this.W.builds) {
      if (b.dead || b.owner !== this.S.me) continue;
      const y = this.W.map.heightAt(b.x, b.z),
        q = this.V.project(b.x, y + 0.6, b.z);
      if (q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1) B.push(b.id);
    }
    return B.slice(0, 12);
  }
  select(ids, add) {
    const s = this.V.sel,
      old = add ? [...s] : [];
    if (add && ids.length) {
      const k = this.W.get(ids[0])?.kind;
      for (const i of old) if (this.W.get(i)?.kind !== k || this.W.get(i)?.owner !== this.S.me) old.splice(0);
    }
    s.clear();
    for (const i of [...old, ...ids]) if (s.size < 200) s.add(i);
    this.V.selRes = 0;
    this.cancel(true);
    this.S.hud.changed();
    const e = ids.length && this.W.get(ids[0]);
    if (e && !add) this.S.voice('vyber', ids);
  }
  /** Pravé tlačítko: rozkaz podle toho, co je pod kurzorem. */
  smart(g, t, e) {
    const S = this.S,
      sel = [...this.V.sel].map((i) => this.W.get(i)).filter((u) => u && u.owner === S.me),
      q = e.shiftKey,
      us = sel.filter((u) => u.kind === 'u'),
      bs = sel.filter((u) => u.kind === 'b' && u.def.train);
    if (!sel.length) return;
    if (!us.length) {
      if (bs.length) {
        S.cmd({ t: 'rally', x: g.x, z: g.z, id: t && t.kind === 't' ? t.id : 0 });
        this.V.mark(g.x, g.z, 'move');
        S.app.audio?.ui('rozkaz');
      }
      return;
    }
    if (t && t.owner >= 0 && !this.W.ally(t.owner, S.me)) {
      S.cmd({ t: 'attack', id: t.id, queue: q });
      this.V.mark(t.x, t.z, 'attack');
      S.voice('utok');
      return;
    }
    if (t && t.kind === 't') {
      const w = us.filter((u) => u.def.worker);
      if (w.length) {
        S.cmdIds(
          w.map((u) => u.id),
          { t: 'gather', id: t.id, queue: q }
        );
        this.V.mark(t.x, t.z, 'gather');
        S.voice('rozkaz');
        const r = us.filter((u) => !u.def.worker);
        if (r.length)
          S.cmdIds(
            r.map((u) => u.id),
            { t: 'move', x: g.x, z: g.z, queue: q }
          );
        return;
      }
    }
    if (t && t.kind === 'w') {
      const w = us.find((u) => u.def.worker),
        d = BUILDINGS[S.p.F.well];
      if (w && (S.p.faction !== 'priliv' || true)) {
        if (
          S.cmdIds(
            us.filter((u) => u.def.worker).map((u) => u.id),
            { t: 'build', type: d.id, cx: t.cx, cz: t.cz, queue: q }
          )
        ) {
          this.V.mark(t.x, t.z, 'gather');
          S.voice('rozkaz');
        }
        return;
      }
    }
    if (t && t.owner === S.me && t.kind === 'b') {
      const k = us.filter((u) => u.type === 'kovar');
      if (k.length && (!t.ready || t.hp < t.hpMax)) {
        S.cmdIds(
          k.map((u) => u.id),
          { t: 'repair', id: t.id, queue: q }
        );
        this.V.mark(t.x, t.z, 'move');
        S.voice('rozkaz');
        return;
      }
      const c = us.filter((u) => u.carry > 0);
      if (t.def.hq && c.length) {
        S.cmdIds(
          c.map((u) => u.id),
          { t: 'return' }
        );
        S.voice('rozkaz');
        return;
      }
    }
    if (t && t.kind === 'u' && t.owner === S.me && !this.V.sel.has(t.id)) {
      const k = us.filter((u) => u.type === 'kovar');
      if (k.length === us.length && t.hp < t.hpMax && t.def.tags.includes('stroj'))
        S.cmd({ t: 'repair', id: t.id, queue: q });
      else S.cmd({ t: 'follow', id: t.id, queue: q });
      this.V.mark(t.x, t.z, 'move');
      S.voice('rozkaz');
      return;
    }
    S.cmd({ t: 'move', x: g.x, z: g.z, queue: q });
    this.V.mark(g.x, g.z, 'move');
    S.voice('rozkaz');
  }
  // ── režimy ──
  mode(m) {
    this.cancel(true);
    this.m = m;
    document.body.dataset.cur = m.t === 'amove' || (m.t === 'cast' && ABILITIES[m.a].enemy) ? 'attack' : 'target';
    const T = {
      amove: 'Vyber místo nebo cíl útoku',
      patrol: 'Vyber druhý konec hlídky',
      rally: 'Vyber místo srazu',
      repair: 'Vyber, co opravit',
      cast: 'Vyber cíl: ' + (m.a ? ABILITIES[m.a].name : ''),
    };
    this.S.hud.porh.dataset.m = '';
    this.S.hint(T[m.t]);
  }
  cancel(quiet) {
    const had = this.m || this.V.place;
    this.m = null;
    this.V.setPlace(null);
    this.placing = null;
    document.body.dataset.cur = '';
    this.S.hint('');
    if (had && !quiet) this.S.app.audio?.ui('zpet');
    return !!had;
  }
  fire(g, t, e) {
    const m = this.m,
      S = this.S,
      q = e.shiftKey,
      en = t && t.owner >= 0 && !this.W.ally(t.owner, S.me);
    if (m.t === 'amove') {
      if (en) {
        S.cmd({ t: 'attack', id: t.id, queue: q });
        this.V.mark(t.x, t.z, 'attack');
      } else {
        S.cmd({ t: 'amove', x: g.x, z: g.z, queue: q, force: true });
        this.V.mark(g.x, g.z, 'attack');
      }
      S.voice('utok');
    } else if (m.t === 'patrol') {
      S.cmd({ t: 'patrol', x: g.x, z: g.z, queue: q });
      this.V.mark(g.x, g.z, 'move');
      S.voice('rozkaz');
    } else if (m.t === 'rally') {
      S.cmd({ t: 'rally', x: g.x, z: g.z, id: t && t.kind === 't' ? t.id : 0 });
      this.V.mark(g.x, g.z, 'move');
    } else if (m.t === 'repair') {
      if (t && t.owner === S.me) {
        S.cmd({ t: 'repair', id: t.id, queue: q });
        this.V.mark(t.x, t.z, 'move');
        S.voice('rozkaz');
      }
    } else if (m.t === 'cast') {
      if (m.cast === 'unit' && !en) {
        S.hud.msg('Vyber nepřátelskou jednotku.', 'warn');
        return;
      }
      S.cmd({ t: 'cast', a: m.a, x: g.x, z: g.z, id: t ? t.id : 0, queue: q, one: true });
      this.V.mark(g.x, g.z, 'attack');
      S.voice('utok');
    }
    if (!q || m.t === 'rally') this.cancel(true);
  }
  // ── stavění ──
  startPlace(type) {
    const S = this.S,
      d = BUILDINGS[type],
      p = S.p;
    if (p.J < d.cost[0] || p.R < d.cost[1]) {
      S.poor(p.J < d.cost[0]);
      return;
    }
    let us = S.hud.sel.filter((u) => u.def.worker);
    if (!us.length && !(p.faction === 'priliv' && !d.hq)) {
      const w = this.freeWorker();
      if (!w) {
        S.hud.msg('Nemáš volného dělníka.', 'warn');
        return;
      }
      this.V.sel.clear();
      this.V.sel.add(w.id);
      S.hud.changed();
      us = [w];
    }
    this.cancel(true);
    this.placing = type;
    document.body.dataset.cur = 'place';
    S.hint(d.well ? 'Klikni na parní průduch' : `Umísti: ${d.name} · Shift staví dál, pravé tlačítko ruší`);
    this.updatePlace();
  }
  freeWorker() {
    const c = this.V.cam;
    return this.W.units
      .filter((u) => !u.dead && u.owner === this.S.me && u.def.worker && ['gather', 'idle'].includes(u.order.t))
      .sort(
        (a, b) =>
          (a.order.t === 'idle' ? -40 : 0) +
          hyp(a.x - c.x, a.z - c.z) +
          a.carry -
          ((b.order.t === 'idle' ? -40 : 0) + hyp(b.x - c.x, b.z - c.z) + b.carry)
      )[0];
  }
  updatePlace() {
    const type = this.placing;
    if (!type) return;
    const d = BUILDINGS[type],
      W = this.W,
      s = d.size,
      g = this.ground({ clientX: this.mx, clientY: this.my });
    let cx = Math.round(g.x - s / 2),
      cz = Math.round(g.z - s / 2);
    if (d.well) {
      const w = W.wells
        .filter((q) => !q.taken)
        .sort((a, b) => hyp(a.x - g.x, a.z - g.z) - hyp(b.x - g.x, b.z - g.z))[0];
      if (w && hyp(w.x - g.x, w.z - g.z) < 4) {
        cx = w.cx;
        cz = w.cz;
      }
    }
    const why = canPlace(W, this.S.p, type, cx, cz, [...this.V.sel][0] || 0),
      cells = [],
      m = W.map;
    for (let z = cz; z < cz + s; z++)
      for (let x = cx; x < cx + s; x++) {
        if (x < 0 || z < 0 || x >= m.w || z >= m.h) continue;
        const i = z * m.w + x;
        cells.push([x, z, (W.nav.isBlocked(i) || !m.flat[i]) && !d.well ? 0 : why ? 0 : 1]);
      }
    if (this.S.p.faction === 'priliv' && !d.hq)
      for (let z = cz - 5; z < cz + s + 5; z++)
        for (let x = cx - 5; x < cx + s + 5; x++) {
          if (x < 1 || z < 1 || x >= m.w - 1 || z >= m.h - 1 || (x >= cx && x < cx + s && z >= cz && z < cz + s))
            continue;
          if (
            W.builds.some(
              (b) =>
                !b.dead &&
                b.ready &&
                b.owner === this.S.me &&
                b.def.reef &&
                hyp(b.x - x - 0.5, b.z - z - 0.5) < b.def.reef + s / 2 - 0.5
            )
          )
            cells.push([x, z, 2]);
        }
    this.V.setPlace({ type, cx, cz, ok: !why, why, cells });
  }
  putBuilding(e) {
    const p = this.V.place,
      S = this.S;
    if (!p) return;
    if (!p.ok) {
      S.hud.msg(p.why, 'warn');
      S.app.audio?.ui('ne');
      return;
    }
    const ok = S.cmd({ t: 'build', type: p.type, cx: p.cx, cz: p.cz, queue: e.shiftKey });
    if (ok) {
      S.app.audio?.ui('polozit');
      S.voice('stavba');
      const d = BUILDINGS[p.type];
      if (!e.shiftKey || S.p.J < d.cost[0] || S.p.R < d.cost[1]) this.cancel(true);
    }
  }
  // ── klávesnice ──
  keydown(e) {
    const S = this.S;
    if (!S.active() || e.target.tagName === 'INPUT') return;
    const c = e.code,
      dig = /^(Digit|Numpad)(\d)$/.exec(c);
    if (c === 'AltLeft') {
      e.preventDefault();
      if (!e.repeat) S.technika(true);
      return;
    }
    const drzi = e.altKey && this.V.tech.dole; // s podrženým technickým pohledem fungují klávesy dál
    if (drzi) e.preventDefault();
    if (e.repeat && !c.startsWith('Arrow')) {
      if (/^Key[QWERASDFZXCV]$/.test(c)) S.hud.key(c, e.shiftKey);
      return;
    }
    this.keys.add(c);
    S.app.audio?.unlock();
    if (dig && !e.metaKey) {
      e.preventDefault();
      const k = +dig[2];
      if (e.altKey) this.V.tech.zrus();
      if (e.ctrlKey || e.altKey) this.assign(k);
      else if (e.shiftKey && c.startsWith('Digit') && !this.czech(e)) this.assign(k, true);
      else this.recall(k);
      return;
    }
    if (e.ctrlKey || e.metaKey || (e.altKey && !drzi)) return;
    switch (c) {
      case 'Escape':
        e.preventDefault();
        if (this.cancel()) return;
        if (S.hud.menu) {
          S.hud.menu = '';
          S.hud.sig = '';
          S.hud.refresh();
          return;
        }
        S.app.pause();
        return;
      case 'Tab':
        e.preventDefault();
        S.hud.cycle(e.shiftKey ? -1 : 1);
        S.hud.refresh();
        return;
      case 'Space':
        e.preventDefault();
        S.lastEvent();
        return;
      case 'F5':
        e.preventDefault();
        if (!S.watch) S.app.poz.rychle();
        return;
      case 'F9':
        e.preventDefault();
        if (!S.watch) S.app.poz.rychleZpet();
        return;
      case 'F1':
        e.preventDefault();
        this.nextIdle();
        return;
      case 'F2':
        e.preventDefault();
        this.selectArmy();
        return;
      case 'KeyH':
        this.nextHq();
        return;
      case 'KeyB':
        if (!S.hud.menu) {
          S.hud.menu = 'build';
          S.hud.sig = '';
          if (!S.hud.sel.some((u) => u.def.worker || (S.p.faction === 'priliv' && u.def.reef))) {
            const w =
              S.p.faction === 'priliv'
                ? this.W.builds.find((b) => b.owner === S.me && b.def.hq && b.ready && !b.dead)
                : this.freeWorker();
            if (w) {
              this.V.sel.clear();
              this.V.sel.add(w.id);
            }
          }
          S.hud.refresh();
        }
        return;
      case 'KeyP':
        S.togglePause();
        return;
      case 'KeyG':
        S.hud.toggleBars?.();
        return;
      case 'Enter':
      case 'NumpadEnter':
        S.mission?.skip();
        return;
      case 'NumpadAdd':
        this.V.cam.td = Math.max(15, this.V.cam.td - 4);
        return;
      case 'NumpadSubtract':
        this.V.cam.td = Math.min(54, this.V.cam.td + 4);
        return;
      default:
    }
    if (/^Key[QWERASDFZXCV]$/.test(c)) {
      if (S.hud.key(c, e.shiftKey)) e.preventDefault();
    } else if (c === 'Backspace' || c === 'Delete') {
      e.preventDefault();
    }
  }
  /** Na české klávesnici vyžaduje číslice Shift, proto s ním skupinu jen vybíráme. */
  czech(e) {
    return /^\d$/.test(e.key);
  }
  assign(k, add) {
    const l = [...this.V.sel].filter((i) => this.W.get(i)?.owner === this.S.me);
    if (!l.length) return;
    this.groups[k] = add ? [...new Set([...(this.groups[k] || []), ...l])] : l;
    this.S.app.audio?.ui('klik');
    this.S.hud.msg(`Skupina ${k}: ${this.groups[k].length}`);
  }
  recall(k) {
    const l = (this.groups[k] || []).filter((i) => this.W.get(i));
    if (!l.length) return;
    this.groups[k] = l;
    const n = performance.now(),
      dbl = this.lastG[0] === k && n - this.lastG[1] < 380;
    this.lastG = [k, n];
    if (dbl) this.center(l);
    else this.select(l);
  }
  center(ids) {
    const l = ids.map((i) => this.W.get(i)).filter(Boolean);
    if (!l.length) return;
    const x = l.map((u) => u.x).sort((a, b) => a - b)[l.length >> 1],
      z = l.map((u) => u.z).sort((a, b) => a - b)[l.length >> 1];
    this.jump({ x, z: z + 2 });
  }
  nextIdle() {
    const l = this.W.units.filter((u) => !u.dead && u.owner === this.S.me && u.def.worker && u.order.t === 'idle');
    if (!l.length) {
      this.S.hud.msg('Žádný dělník nezahálí.');
      return;
    }
    const u = l[this.idleI++ % l.length];
    this.select([u.id]);
    this.jump({ x: u.x, z: u.z + 2 });
  }
  selectArmy() {
    this.select(this.W.units.filter((u) => !u.dead && u.owner === this.S.me && !u.def.worker).map((u) => u.id));
  }
  nextHq() {
    const l = this.W.builds.filter((b) => !b.dead && b.owner === this.S.me && b.def.hq);
    if (!l.length) return;
    const b = l[this.hqI++ % l.length];
    this.select([b.id]);
    this.jump({ x: b.x, z: b.z + 3 });
  }
  wheel(e) {
    if (!this.S.active()) return;
    const c = this.V.cam,
      o = c.td,
      d = Math.sign(e.deltaY) * Math.min(6, Math.abs(e.deltaY) * 0.04 + 1.6);
    c.td = clamp(c.td + d, 15, 54);
    if (d < 0 && c.td !== o) {
      const g = this.ground(e),
        k = 1 - c.td / o;
      c.x += (g.x - c.x) * k * 0.9;
      c.z += (g.z - c.z) * k * 0.9;
    }
  }
  update(dt) {
    if (!this.S.active()) return;
    const c = this.V.cam,
      k = this.S.app.set.get('posun') * c.d * 0.95 * dt;
    let x = 0,
      z = 0;
    if (this.keys.has('ArrowLeft')) x--;
    if (this.keys.has('ArrowRight')) x++;
    if (this.keys.has('ArrowUp')) z--;
    if (this.keys.has('ArrowDown')) z++;
    if (
      this.S.app.set.get('okraj') &&
      !this.touch &&
      this.inside &&
      !this.drag &&
      !this.pan &&
      !this.mmDrag &&
      document.hasFocus()
    ) {
      const m = 5;
      if (this.mx <= m) x--;
      else if (this.mx >= innerWidth - m - 1) x++;
      if (this.my <= m) z--;
      else if (this.my >= innerHeight - m - 1) z++;
    }
    if (x || z) {
      const l = Math.hypot(x, z);
      c.x += (x / l) * k;
      c.z += (z / l) * k;
    }
    if (this.placing && !this.touch) this.updatePlace();
    this.hoverT = (this.hoverT || 0) + dt;
    if (this.hoverT > 0.07 && !this.touch) {
      this.hoverT = 0;
      const over = document.elementFromPoint(this.mx, this.my) === this.S.app.canvas;
      const t = over && !this.drag?.on ? this.V.pickEnt(this.mx, this.my) : null;
      this.V.hover = t && t.owner !== undefined && t.kind !== 't' && t.kind !== 'w' ? t.id : 0;
      if (!this.m && !this.placing) {
        const own = [...this.V.sel].some((i) => {
          const u = this.W.get(i);
          return u && u.owner === this.S.me && u.kind === 'u';
        });
        document.body.dataset.cur =
          t && t.owner >= 0 && !this.W.ally(t.owner, this.S.me) && own ? 'attack' : t ? 'point' : '';
      }
    }
  }
}

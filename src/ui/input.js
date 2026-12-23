// Myš a klávesnice: výběr, rozkazy, režimy cílení, stavění, skupiny, posun kamery.
import { BUILDINGS } from '../data/buildings.js';
import { ABILITIES } from '../data/schopnosti.js';
import { clamp, hyp } from '../core/math.js';
import { el } from './hud.js';
import { Touch } from './touch.js';
import { InputKlavesy } from './input_klavesy.js';
import { InputStavba } from './input_stavba.js';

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
    const dotyk = new Touch(this);
    if (document.body.classList.contains('dotyk')) dotyk.first();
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
  /** Místo srazu na ložisku pošle dělníky těžit, na vlastním bunkru pěší dovnitř. */
  sraz(t) {
    return t && (t.kind === 't' || (t.owner === this.S.me && t.def?.posadka)) ? t.id : 0;
  }
  /** Do bunkrů pošle nejbližší volné pěší stroje, které zrovna nebojují. */
  obsad(bunkry) {
    const { S, W } = this,
      pouzit = new Set();
    for (const b of bunkry) {
      const l = W.units
        .filter(
          (u) =>
            u.owner === S.me && u.def.pesi && !u.def.worker && !pouzit.has(u.id) && u.order.t !== 'nastup' && !u.dead
        )
        .sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))
        .slice(0, b.def.posadka - b.uv.length);
      for (const u of l) pouzit.add(u.id);
      if (l.length)
        S.cmdIds(
          l.map((u) => u.id),
          { t: 'nastup', id: b.id }
        );
      else S.hud.msg('Nemáš volné Kordity ani Thermity.', 'warn');
    }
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
      // bunkru se ukazuje cíl, výrobně místo srazu (i rovnou do bunkru)
      if (t && t.owner >= 0 && !this.W.ally(t.owner, S.me) && sel.some((b) => b.uv?.length)) {
        S.cmd({ t: 'attack', id: t.id });
        this.V.mark(t.x, t.z, 'attack');
        S.app.audio?.ui('rozkaz');
      } else if (bs.length) {
        S.cmd({ t: 'rally', x: g.x, z: g.z, id: this.sraz(t) });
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
    if (t && t.owner === S.me && t.def?.posadka && t.ready && us.some((u) => u.def.pesi && !u.def.worker)) {
      const l = us.filter((u) => u.def.pesi && !u.def.worker);
      if (
        S.cmdIds(
          l.map((u) => u.id),
          { t: 'nastup', id: t.id, queue: q }
        )
      ) {
        this.V.mark(t.x, t.z, 'move');
        S.voice('rozkaz');
      }
      return;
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
    // na dotyku jde vojsko na místo s útokem, dokud to hráč na palcové liště nevypne
    const utoc = this.touch && S.hud.lista.utocne && us.some((u) => !u.def.worker);
    S.cmd({ t: utoc ? 'amove' : 'move', x: g.x, z: g.z, queue: q });
    this.V.mark(g.x, g.z, utoc ? 'attack' : 'move');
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
      sken: 'Vyber místo, kam se má radar podívat. Jde to i na malé mapě.',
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
      S.cmd({ t: 'rally', x: g.x, z: g.z, id: this.sraz(t) });
      this.V.mark(g.x, g.z, 'move');
    } else if (m.t === 'repair') {
      if (t && t.owner === S.me) {
        S.cmd({ t: 'repair', id: t.id, queue: q });
        this.V.mark(t.x, t.z, 'move');
        S.voice('rozkaz');
      }
    } else if (m.t === 'sken') {
      S.cmd({ t: 'sken', x: g.x, z: g.z });
      this.V.mark(g.x, g.z, 'move');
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
      this.V.hover = t ? t.id : 0;
      this.S.hud.najeti(t && (t.kind === 't' || t.kind === 'w') ? t : null, this.mx, this.my);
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
Object.assign(Input.prototype, InputKlavesy, InputStavba);

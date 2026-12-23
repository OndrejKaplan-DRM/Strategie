// Dotyk: ťuknutí vybírá a rozkazuje, prst posouvá, dva prsty přibližují, podržení a tažení je výběr rámečkem.
import { clamp, hyp } from '../core/math.js';

const HOLD = 330,
  SLOP = 11;
export class Touch {
  constructor(I) {
    this.I = I;
    const c = I.S.app.canvas,
      on = (t, e, f) => {
        t.addEventListener(e, f, { passive: false });
        I.off.push(() => t.removeEventListener(e, f));
      };
    this.st = null;
    on(c, 'touchstart', (e) => this.start(e));
    on(c, 'touchmove', (e) => this.move(e));
    on(c, 'touchend', (e) => this.end(e));
    on(c, 'touchcancel', () => {
      this.clear();
      this.st = null;
    });
    const mm = I.S.hud.mini;
    for (const t of ['touchstart', 'touchmove'])
      on(mm, t, (e) => {
        e.preventDefault();
        this.first();
        if (!e.touches[0]) return;
        const p = I.S.hud.mm.toWorld(e.touches[0]);
        if (I.m && t === 'touchstart') I.fire(p, null, { shiftKey: false });
        else I.jump(p);
      });
  }
  /** Při prvním dotyku se vypne posun u okraje a objeví se palcová lišta. */
  first() {
    if (this.on) return;
    this.on = true;
    this.I.touch = true;
    this.I.V.prst = true; // prst potřebuje větší cíl než kurzor
    this.I.inside = false;
    this.I.S.hud.resize();
  }
  clear() {
    clearTimeout(this.tm);
    this.I.box.hidden = true;
    this.I.drag = null;
  }
  start(e) {
    e.preventDefault();
    const I = this.I,
      S = I.S;
    this.first();
    S.app.audio?.unlock();
    if (!S.active()) return;
    const T = e.touches;
    if (T.length >= 2) {
      this.clear();
      const [a, b] = T;
      this.st = {
        m: 'pinch',
        d: hyp(a.clientX - b.clientX, a.clientY - b.clientY),
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2,
        z: I.V.cam.td,
        cx: I.V.cam.x,
        cz: I.V.cam.z,
      };
      return;
    }
    const t = T[0];
    this.st = { m: 'tap', t0: e.timeStamp, x: t.clientX, y: t.clientY, cx: I.V.cam.x, cz: I.V.cam.z };
    if (I.placing) {
      this.st.m = 'place';
      this.st.gx = I.mx;
      this.st.gy = I.my;
      return;
    }
    if (I.ramecek) {
      this.st.m = 'box';
      this.st.mv = true;
      I.drag = { x: t.clientX, y: t.clientY, on: true };
      this.box(t.clientX, t.clientY);
      return;
    }
    this.tm = setTimeout(() => {
      if (this.st?.m !== 'tap') return;
      this.st.m = 'box';
      I.drag = { x: this.st.x, y: this.st.y, on: true };
      navigator.vibrate?.(12);
      this.box(this.st.x, this.st.y);
    }, HOLD);
  }
  /** Náhled stavby se posouvá o tolik, o kolik prst, takže ho prst nezakrývá. U kraje obrazu se posune mapa. */
  ghost(t) {
    const { I } = this,
      s = this.st,
      L = I.S.hud.L;
    I.mx = clamp(s.gx + t.clientX - s.x, 30, innerWidth - 30);
    I.my = clamp(s.gy + t.clientY - s.y, 60, innerHeight - L.hC - 30);
    const c = I.V.cam,
      k = c.d * 0.012;
    if (I.mx <= 34) c.x -= k;
    else if (I.mx >= innerWidth - 34) c.x += k;
    if (I.my <= 66) c.z -= k;
    else if (I.my >= innerHeight - L.hC - 36) c.z += k;
    I.updatePlace();
  }
  box(x, y) {
    const d = this.I.drag,
      b = this.I.box;
    if (!d) return;
    b.hidden = false;
    Object.assign(b.style, {
      left: Math.min(d.x, x) + 'px',
      top: Math.min(d.y, y) + 'px',
      width: Math.abs(d.x - x) + 'px',
      height: Math.abs(d.y - y) + 'px',
    });
  }
  move(e) {
    e.preventDefault();
    const I = this.I,
      s = this.st,
      T = e.touches,
      t = T[0];
    if (!s || !I.S.active()) return;
    const c = I.V.cam,
      pan = (x, y) => {
        const k = (c.d * 0.62) / innerHeight;
        c.x = clamp(s.cx - (x - s.x) * k * 1.05, 2, I.W.map.w - 2);
        c.z = clamp(s.cz - (y - s.y) * k * 1.3, 2, I.W.map.h - 2);
      };
    if (s.m === 'pinch') {
      if (T.length < 2) return;
      const [a, b] = T,
        d = hyp(a.clientX - b.clientX, a.clientY - b.clientY);
      c.td = clamp((s.z * s.d) / Math.max(20, d), 15, 54);
      pan((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      return;
    }
    // časovač mohl na pomalém stroji předběhnout pohyb prstu, rozhoduje čas události
    if (s.m === 'box' && !s.mv) {
      s.mv = true;
      if (e.timeStamp - s.t0 < HOLD) {
        this.clear();
        s.m = 'pan';
      }
    }
    if (s.m === 'place') return this.ghost(t);
    if (s.m === 'box') return this.box(t.clientX, t.clientY);
    if (s.m === 'tap' && hyp(t.clientX - s.x, t.clientY - s.y) > SLOP) {
      clearTimeout(this.tm);
      s.m = 'pan';
    }
    if (s.m === 'pan') pan(t.clientX, t.clientY);
  }
  end(e) {
    e.preventDefault();
    const I = this.I,
      S = I.S,
      s = this.st,
      t = e.changedTouches[0];
    clearTimeout(this.tm);
    if (!s) return;
    if (e.touches.length) {
      if (s.m === 'pinch') this.st = { m: 'none' };
      return;
    }
    this.st = null;
    const f = { button: 0, clientX: t.clientX, clientY: t.clientY, shiftKey: false, ctrlKey: false };
    if (!S.active()) return this.clear();
    if (s.m === 'box' && !s.mv && e.timeStamp - s.t0 < HOLD) {
      this.clear();
      s.m = 'tap';
    }
    if (s.m === 'box') {
      I.drag = { ...I.drag, on: true };
      I.up(f);
      if (I.ramecek) {
        I.ramecek = false;
        S.hint('');
        S.hud.lista.obnov();
      }
      return;
    }
    if (s.m === 'place') {
      // krátké ťuknutí náhled přenese pod prst, postaví až zelené tlačítko
      if (hyp(t.clientX - s.x, t.clientY - s.y) < SLOP) {
        I.mx = t.clientX;
        I.my = t.clientY;
        I.updatePlace();
      }
      return;
    }
    if (s.m !== 'tap') return;
    const own = [...I.V.sel].some((i) => I.W.get(i)?.owner === S.me),
      p = I.V.pickEnt(t.clientX, t.clientY, own && !I.m),
      g = I.ground(f);
    if (I.m) return I.fire(g, p, f);
    const mine = p && p.owner === S.me;
    const fix =
      mine && p.kind === 'b' && (!p.ready || p.hp < p.hpMax) && [...I.V.sel].some((i) => I.W.get(i)?.type === 'kovar');
    const us = [...I.V.sel].map((i) => I.W.get(i)).filter((u) => u?.kind === 'u' && u.owner === S.me),
      dovnitr = mine && !I.V.sel.has(p.id) && I.nastoupi(p, us)?.l.length;
    if (own && (!mine || fix || dovnitr)) return I.smart(g, p, f);
    I.drag = { x: t.clientX, y: t.clientY, on: false };
    I.up(f);
  }
}

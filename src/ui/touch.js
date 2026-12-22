// Dotyk: ťuknutí vybírá a rozkazuje, prst posouvá, dva prsty přibližují, podržení a tažení je výběr rámečkem.
import { clamp, hyp } from '../core/math.js';
import { el } from './hud.js';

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
        if (e.touches[0]) I.jump(I.S.hud.mm.toWorld(e.touches[0]));
      });
  }
  /** Při prvním dotyku se vypne posun u okraje a přibude tlačítko pro zrušení výběru. */
  first() {
    if (this.on) return;
    this.on = true;
    const I = this.I;
    I.touch = true;
    I.inside = false;
    const b = (this.btn = el('button', 'ib unsel', '✕'));
    b.setAttribute('aria-label', 'Zrušit výběr');
    b.onclick = () => {
      if (!I.cancel()) I.select([]);
    };
    I.S.hud.root.querySelector('.side').append(b);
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
      this.ghost(t);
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
  ghost(t) {
    this.I.mx = t.clientX;
    this.I.my = t.clientY;
    this.I.updatePlace();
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
      return;
    }
    if (s.m === 'place') {
      this.ghost(t);
      I.putBuilding(f);
      return;
    }
    if (s.m !== 'tap') return;
    const p = I.V.pickEnt(t.clientX, t.clientY),
      g = I.ground(f);
    if (I.m) return I.fire(g, p, f);
    const own = [...I.V.sel].some((i) => I.W.get(i)?.owner === S.me),
      mine = p && p.owner === S.me;
    const fix =
      mine && p.kind === 'b' && (!p.ready || p.hp < p.hpMax) && [...I.V.sel].some((i) => I.W.get(i)?.type === 'kovar');
    if (own && (!mine || fix)) return I.smart(g, p, f);
    I.drag = { x: t.clientX, y: t.clientY, on: false };
    I.up(f);
  }
}

// Klávesnice: zkratky, skupiny, skoky na vojsko a stavby. Metody třídy Input (this = vstup).

import { SCHEMA } from '../core/settings.js';
import { SLOT, akceKlavesy } from './ovladani.js';

const MISTA = ['F3', 'F4', 'F6', 'F7'];

export const InputKlavesy = {
  // ── klávesnice ──
  keydown(e) {
    const S = this.S;
    if (!S.active() || e.target.tagName === 'INPUT') return;
    const c = e.code,
      akce = akceKlavesy(c),
      karta = SLOT.includes(c);
    if (akce === 'technika') {
      e.preventDefault();
      if (!e.repeat) S.technika(true);
      return;
    }
    const drzi = e.altKey && this.V.tech.dole; // s podrženým technickým pohledem fungují klávesy dál
    if (drzi) e.preventDefault();
    if (e.repeat && !c.startsWith('Arrow')) {
      if (karta) S.hud.key(c, e.shiftKey);
      return;
    }
    this.keys.add(c);
    S.app.audio?.unlock();
    if (this.cislice(e)) return;
    if (e.ctrlKey || e.metaKey || (e.altKey && !drzi)) return;
    if (karta) {
      if (S.hud.key(c, e.shiftKey)) e.preventDefault();
    } else if (this[akce]) {
      if (!/^(Key|Numpad|Enter)/.test(c)) e.preventDefault(); // F5, Tab, mezerník a Esc by si vzal prohlížeč
      this[akce](e);
    } else if (c === 'Backspace' || c === 'Delete') e.preventDefault();
  },
  /** Skupiny na číslicích: Ctrl nebo Alt uloží, Shift přidá, samotná číslice vybere. */
  cislice(e) {
    const dig = /^(Digit|Numpad)(\d)$/.exec(e.code);
    if (!dig || e.metaKey) return false;
    e.preventDefault();
    const k = +dig[2];
    if (e.altKey) this.V.tech.zrus();
    if (e.ctrlKey || e.altKey) this.assign(k);
    else if (e.shiftKey && dig[1] === 'Digit' && !this.czech(e)) this.assign(k, true);
    else this.recall(k);
    return true;
  },
  // ── akce z registru (ovladani.js) ──
  zpet() {
    const { hud, app } = this.S;
    if (this.cancel()) return;
    if (hud.menu) {
      hud.menu = '';
      hud.sig = '';
      hud.refresh();
    } else app.pause();
  },
  dalsiTyp(e) {
    this.S.hud.cycle(e.shiftKey ? -1 : 1);
    this.S.hud.refresh();
  },
  /** Čtyři místa na mapě: klávesa tam skočí, se Shiftem (nebo když je místo prázdné) uloží, kam se právě díváš. */
  misto(e) {
    const i = MISTA.indexOf(e.code),
      l = (this.mista ||= []),
      c = this.V.cam;
    if (e.shiftKey || !l[i]) {
      l[i] = { x: c.x, z: c.z, d: c.td };
      this.S.hud.msg(`Místo ${i + 1} uloženo, vrátíš se klávesou ${e.code}.`);
    } else {
      this.jump(l[i]);
      c.td = l[i].d;
    }
    this.S.app.audio?.ui('klik');
  },
  udalost() {
    this.S.lastEvent();
  },
  rychleUloz() {
    if (!this.S.watch) this.S.app.poz.rychle();
  },
  rychleZpet() {
    if (!this.S.watch) this.S.app.poz.rychleZpet();
  },
  /** Otevře nabídku staveb; kdo nemá vybraného dělníka, dostane nejbližšího volného. */
  stavby() {
    const { hud, p, me } = this.S,
      kolonie = p.faction === 'priliv';
    if (hud.menu) return;
    hud.menu = 'build';
    hud.sig = '';
    if (!hud.sel.some((u) => u.def.worker || (kolonie && u.def.reef))) {
      const w = kolonie
        ? this.W.builds.find((b) => b.owner === me && b.def.hq && b.ready && !b.dead)
        : this.freeWorker();
      if (w) {
        this.V.sel.clear();
        this.V.sel.add(w.id);
      }
    }
    hud.refresh();
  },
  zastavCas() {
    this.S.togglePause();
  },
  /** Přepíná stejné volby, jaké má nastavení: u zraněných, u všech, jen u vybraných. */
  ukazateleZdravi() {
    const { app, hud } = this.S,
      volby = SCHEMA.find((q) => q.id === 'zdravi').opts,
      i = volby.findIndex(([k]) => k === app.set.get('zdravi')),
      [k, jmeno] = volby[(i + 1) % volby.length];
    app.set.set('zdravi', k);
    hud.msg(`Ukazatele zdraví: ${jmeno.toLowerCase()}`);
  },
  preskoc() {
    this.S.mission?.skip();
  },
  priblizit() {
    this.V.cam.td = Math.max(15, this.V.cam.td - 4);
  },
  oddalit() {
    this.V.cam.td = Math.min(54, this.V.cam.td + 4);
  },
  /** Na české klávesnici vyžaduje číslice Shift, proto s ním skupinu jen vybíráme. */
  czech(e) {
    return /^\d$/.test(e.key);
  },
  assign(k, add) {
    const l = [...this.V.sel].filter((i) => this.W.get(i)?.owner === this.S.me);
    if (!l.length) return;
    this.groups[k] = add ? [...new Set([...(this.groups[k] || []), ...l])] : l;
    this.S.app.audio?.ui('klik');
    this.S.hud.msg(`Skupina ${k}: ${this.groups[k].length}`);
  },
  recall(k) {
    const vse = (this.groups[k] || []).filter((i) => this.W.get(i));
    if (!vse.length) return;
    this.groups[k] = vse;
    // kdo sedí v bunkru, nejde vybrat; když tam jsou všichni, vybere se bunkr
    const venku = vse.filter((i) => !this.W.get(i).v),
      l = venku.length ? venku : [...new Set(vse.map((i) => this.W.get(i).v))];
    const n = performance.now(),
      dbl = this.lastG[0] === k && n - this.lastG[1] < 380;
    this.lastG = [k, n];
    if (dbl) this.center(l);
    else this.select(l);
  },
  center(ids) {
    const l = ids.map((i) => this.W.get(i)).filter(Boolean);
    if (!l.length) return;
    const x = l.map((u) => u.x).sort((a, b) => a - b)[l.length >> 1],
      z = l.map((u) => u.z).sort((a, b) => a - b)[l.length >> 1];
    this.jump({ x, z: z + 2 });
  },
  nextIdle() {
    const l = this.W.units.filter((u) => !u.dead && u.owner === this.S.me && u.def.worker && u.order.t === 'idle');
    if (!l.length) {
      this.S.hud.msg('Žádný dělník nezahálí.');
      return;
    }
    const u = l[this.idleI++ % l.length];
    this.select([u.id]);
    this.jump({ x: u.x, z: u.z + 2 });
  },
  selectArmy() {
    this.select(this.W.units.filter((u) => !u.dead && u.owner === this.S.me && !u.def.worker).map((u) => u.id));
  },
  nextHq() {
    const l = this.W.builds.filter((b) => !b.dead && b.owner === this.S.me && b.def.hq);
    if (!l.length) return;
    const b = l[this.hqI++ % l.length];
    this.select([b.id]);
    this.jump({ x: b.x, z: b.z + 3 });
  },
};

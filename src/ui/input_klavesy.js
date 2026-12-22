// Klávesnice: zkratky, skupiny, skoky na vojsko a stavby. Metody třídy Input (this = vstup).

export const InputKlavesy = {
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
    const l = (this.groups[k] || []).filter((i) => this.W.get(i));
    if (!l.length) return;
    this.groups[k] = l;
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

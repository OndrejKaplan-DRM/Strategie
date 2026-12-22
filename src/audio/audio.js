// Zvuk: efekty v prostoru, hlasy jednotek a poradců, hudba podle dění na bojišti.
import TAB from '../../assets/audio/tabulka.json';
import { HLASKY, PORADCI } from '../data/hlasy.js';
import { clamp, hyp, sat } from '../core/math.js';

const KIND = { vyber: 'v', rozkaz: 'r', utok: 'u', stavba: 's', zrozeni: 'z' };
const b64 = (s) => {
  const b = atob(s),
    a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a.buffer;
};
/** Soubor ze složky, nebo vložený přímo ve stránce (verze pro přenos). */
export const asset = async (n) => {
  const e = window.__ZVUK?.[n];
  if (e) return b64(e);
  const r = await fetch('audio/' + n);
  if (!r.ok) throw new Error(n + ' ' + r.status);
  return r.arrayBuffer();
};
/** Adresa hudby pro <audio>; u vložených dat dočasná, uvolní ji stop(). */
const srcOf = (n) => {
  const e = window.__ZVUK?.[n];
  return e ? URL.createObjectURL(new Blob([b64(e)], { type: 'audio/mpeg' })) : 'audio/' + n;
};
/** Zastaví skladbu a vrátí paměť. */
const stop = (a) => {
  const u = a.src;
  a.pause();
  a.removeAttribute('src');
  a.load();
  if (u.startsWith('blob:')) URL.revokeObjectURL(u);
};

export class Audio_ {
  constructor(app) {
    this.app = app;
    this.ctx = null;
    this.buf = {};
    this.want = {};
    this.last = {};
    this.live = [];
    this.vol = { hlasitost: 0.8, hudba: 0.6, zvuky: 0.85, hlasy: 0.9 };
    this.talking = 0;
    this.mus = null;
    this.old = [];
    this.state = '';
    this.pos = {};
    this.heat = 0;
    this.duck = 1;
    this.lastV = {};
    this.say = null;
    this.queue = [];
    this.clicks = { t: 0, n: 0, k: '' };
    this.stat = { play: 0, skip: 0, err: [] };
  }
  /** Prohlížeč pustí zvuk až po prvním kliknutí nebo klávese. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !this.hid) this.ctx.resume();
      return;
    }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    try {
      this.ctx = new C({ latencyHint: 'interactive' });
    } catch (e) {
      this.stat.err.push(String(e));
      return;
    }
    const c = this.ctx,
      G = (v, to) => {
        const g = c.createGain();
        g.gain.value = v;
        g.connect(to);
        return g;
      };
    this.lim = c.createDynamicsCompressor();
    Object.assign(this.lim.threshold, { value: -9 });
    this.lim.ratio.value = 9;
    this.lim.attack.value = 0.003;
    this.lim.release.value = 0.16;
    this.lim.knee.value = 6;
    this.lim.connect(c.destination);
    this.master = G(1, this.lim);
    this.sfx = G(1, this.master);
    this.uiG = G(1, this.master);
    this.voc = G(1, this.master);
    this.amb = G(0, this.sfx);
    this.an = c.createAnalyser();
    this.an.fftSize = 512;
    this.voc.connect(this.an);
    this.anD = new Float32Array(512);
    this.volumes();
    this.load('zvuky');
    if (this.state) {
      const s = this.state,
        f = this.fac;
      this.state = '';
      this.music(s, f);
    }
    if (this.fac) this.load('hlas_' + this.fac);
  }
  async load(n) {
    if (this.want[n] || !this.ctx || !TAB[n]) return this.want[n];
    return (this.want[n] = asset(n + '.mp3')
      .then((a) => this.ctx.decodeAudioData(a))
      .then((b) => {
        this.buf[n] = b;
        if (n === 'zvuky') this.startAmb();
        return b;
      })
      .catch((e) => {
        this.stat.err.push(n + ': ' + e.message);
        this.want[n] = null;
      }));
  }
  volumes(set) {
    if (set) for (const k in this.vol) this.vol[k] = set.get(k);
    if (!this.ctx) return;
    const t = this.ctx.currentTime,
      v = this.vol;
    this.master.gain.setTargetAtTime(v.hlasitost ** 1.5, t, 0.03);
    this.sfx.gain.setTargetAtTime(this.paused ? 0 : v.zvuky ** 1.4, t, 0.05);
    this.uiG.gain.setTargetAtTime(v.zvuky ** 1.4, t, 0.03);
    this.voc.gain.setTargetAtTime(v.hlasy ** 1.4 * 0.88, t, 0.03);
  }
  /** Přehraje výřez ze společného souboru. */
  play(file, seg, o = {}) {
    const c = this.ctx,
      b = this.buf[file];
    if (!c || !b || c.state !== 'running') return null;
    const s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = b;
    s.playbackRate.value = o.rate || 1;
    g.gain.value = o.vol ?? 1;
    let n = s;
    if (o.lp && o.lp < 15000) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.lp;
      f.Q.value = 0.4;
      n.connect(f);
      n = f;
    }
    n.connect(g);
    if (o.pan) {
      const p = c.createStereoPanner();
      p.pan.value = o.pan;
      g.connect(p);
      p.connect(o.bus || this.sfx);
    } else g.connect(o.bus || this.sfx);
    s.start(c.currentTime + (o.wait || 0), Math.max(0, seg[0] - 0.004), seg[1] + 0.03);
    const r = { s, g, end: c.currentTime + (o.wait || 0) + seg[1] / (o.rate || 1), gain: o.vol ?? 1, n: o.name };
    this.stat.play++;
    return r;
  }
  pick(n) {
    const l = TAB.zvuky[n];
    if (!l) return null;
    if (l.length === 1) return l[0];
    let i = Math.floor(Math.random() * l.length);
    if (i === this.lastV[n]) i = (i + 1) % l.length;
    this.lastV[n] = i;
    return l[i];
  }
  /** Zvuk na místě mapy: hlasitost a strana podle kamery. */
  at(n, x, z, vol = 1, rate = 1) {
    const c = this.ctx;
    if (!c || !this.buf.zvuky || !this.app.session?.V) return;
    const t = c.currentTime,
      cam = this.app.session.V.cam,
      d = hyp(x - cam.x, (z - cam.z) * 1.15),
      k = d / (cam.d * 0.6);
    let g = (vol / (1 + k * k * 1.3)) * (1.18 - sat((cam.d - 15) / 40) * 0.5);
    if (g < 0.018) return;
    const gap = t - (this.last[n] ?? -9);
    if (gap < 0.028) {
      this.stat.skip++;
      return;
    }
    this.live = this.live.filter((q) => q.end > t);
    let same = 0,
      low = null;
    for (const q of this.live) {
      if (q.n === n) same++;
      if (!low || q.gain < low.gain) low = q;
    }
    if (same >= 5) {
      this.stat.skip++;
      return;
    }
    g *= 1 / (1 + same * 0.28);
    if (this.live.length >= 30) {
      if (low.gain >= g) {
        this.stat.skip++;
        return;
      }
      low.g.gain.setTargetAtTime(0, t, 0.02);
      low.end = t;
    }
    const s = this.pick(n);
    if (!s) {
      if (!this.miss) this.miss = new Set();
      this.miss.add(n);
      return;
    }
    this.last[n] = t;
    const r = this.play('zvuky', s, {
      vol: g,
      rate: rate * (0.98 + Math.random() * 0.04),
      pan: clamp((x - cam.x) / (cam.d * 0.62), -1, 1) * 0.8,
      lp: k > 0.9 ? 15000 / (1 + (k - 0.9) ** 2 * 5) : 0,
      name: n,
    });
    if (r) this.live.push(r);
  }
  ui(n) {
    const c = this.ctx;
    if (!c || !this.buf.zvuky) return;
    const t = c.currentTime;
    if (t - (this.last['ui_' + n] ?? -9) < 0.04) return;
    this.last['ui_' + n] = t;
    const s = this.pick('ui_' + n);
    if (s) this.play('zvuky', s, { bus: this.uiG });
  }

  // ── hlasy ──
  speak(file, key, o = {}) {
    const s = TAB[file]?.[key];
    if (!s || !this.buf[file]) return false;
    const t = this.ctx.currentTime;
    if (this.say && this.say.end > t) {
      this.say.g.gain.setTargetAtTime(0, t, 0.025);
      try {
        this.say.s.stop(t + 0.12);
      } catch {
        /* už dohrál */
      }
    }
    this.say = this.play(file, s, { bus: this.voc, vol: o.vol ?? 1, wait: o.wait || 0 });
    if (this.say) Object.assign(this.say, { pri: o.pri || 0, start: t, key });
    return !!this.say;
  }
  get busy() {
    return this.say && this.ctx && this.say.end > this.ctx.currentTime ? this.say : null;
  }
  /** Hláška jednotky. Při opakovaném klikání ztrácí trpělivost. */
  unit(e, kind, S) {
    if (!this.ctx) return;
    const d = e.def,
      f = d.f;
    if (!this.buf['hlas_' + f]) {
      this.load('hlas_' + f);
    }
    if (e.kind === 'b' || d.kind === 'b') {
      if (kind === 'vyber') {
        const n = { hut: 'polozit', priliv: 'zasad', chor: 'zaloz' }[f],
          s = this.pick(n);
        if (s && this.buf.zvuky) this.play('zvuky', s, { bus: this.uiG, vol: 0.34, rate: 1.3 });
      }
      return;
    }
    const L = HLASKY[e.type];
    if (!L) return;
    let k = KIND[kind] || 'v';
    const now = performance.now() / 1000,
      b = this.busy;
    if (kind === 'vyber') {
      const c = this.clicks;
      if (c.k === e.type && now - c.t < 2.4) c.n++;
      else c.n = 0;
      c.k = e.type;
      c.t = now;
      if (c.n >= 5) {
        k = 'o';
        c.n = 2;
      }
    }
    if (b) {
      if (b.pri > 1) return;
      const q = (this.ctx.currentTime - b.start) / Math.max(0.1, b.end - b.start);
      if (kind === 'zrozeni') return;
      if (b.key?.startsWith(e.type) && q < 0.62) return;
    }
    if (kind === 'zrozeni' && now - (this.birthT || 0) < 6) return;
    if (kind === 'zrozeni') this.birthT = now;
    if (!L[k]) k = 'r';
    const l = L[k];
    let i = Math.floor(Math.random() * l.length);
    const id = e.type + k;
    if (l.length > 1 && i === this.lastV[id]) i = (i + 1) % l.length;
    this.lastV[id] = i;
    if (kind === 'rozkaz' || kind === 'utok') this.ui('rozkaz');
    if (!this.speak('hlas_' + f, `${e.type}_${k}${i}`)) this.ozva(f, k);
    S?.hud?.bubble?.(l[i]);
  }
  /** Zvuk místo hlasu, dokud jednotka nemá nahrané hlášky. */
  ozva(f, k) {
    if (!this.buf.zvuky || k === 'r' || k === 'u') return;
    const s = this.pick({ hut: 'cvak', priliv: 'bublina', chor: 'cink' }[f]);
    if (s) this.play('zvuky', s, { bus: this.uiG, vol: 0.4, rate: 0.92 + Math.random() * 0.16 });
  }
  /** Poradce čeká, až domluví ten před ním; na důležité věci skočí do řeči jednotkám. */
  adviser(f, id, S) {
    const P = PORADCI[f];
    if (!P?.l[id]) return;
    const urgent = ['zakladna', 'delnici', 'boj'].includes(id);
    if (urgent) this.ui('poplach');
    S?.hud?.subtitle(P.name, P.l[id]);
    if (!this.ctx) return;
    const go = () => this.speak('hlas_' + f, `por_${f}_${id}`, { pri: urgent ? 3 : 2, wait: urgent ? 0.45 : 0.05 });
    const b = this.busy;
    if (b && b.pri >= 2 && !urgent) return;
    go();
  }
  /** Dialog z tažení. */
  dialog(key) {
    return this.speak('hlas_tazeni', key, { pri: 4 });
  }
  dialogStop() {
    const b = this.busy;
    if (b && b.pri === 4) {
      b.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      b.end = 0;
    }
  }

  // ── hudba ──
  /** menu | klid | boj | ticho */
  music(state, f) {
    if (f) {
      this.fac = f;
      if (this.ctx) this.load('hlas_' + f);
    }
    if (state === this.state) return;
    this.state = state;
    this.calmT = 0;
    if (!this.ctx) return;
    if (state === 'ticho') return this.fadeOut(1.2);
    if (state === 'menu') return this.track('menu', 1.5);
    if (state === 'klid') {
      this.nextT = 0;
      return this.track(this.fac + '_klid', 2.5);
    }
    if (state === 'boj') return this.track(this.fac + '_boj', 1.1);
  }
  track(n, fade = 2) {
    if (this.mus?.n === n && !this.mus.dead) return;
    this.fadeOut(fade);
    const a = new Audio();
    a.preload = 'auto';
    a.src = srcOf(`hudba_${n}.mp3`);
    a.volume = 0;
    const m = (this.mus = { a, n, v: 0, up: 1 / Math.max(0.2, fade * 0.7), t: 0 });
    if (this.pos[n]) {
      a.currentTime = this.pos[n];
    }
    a.addEventListener('ended', () => {
      m.dead = true;
      this.pos[n] = 0;
      this.nextT = n.endsWith('_boj') ? 0.1 : 9 + Math.random() * 12;
    });
    a.addEventListener('error', () => {
      m.dead = true;
      this.nextT = 30;
      this.stat.err.push('hudba ' + n);
    });
    a.play().catch((e) => {
      m.dead = true;
      this.nextT = 4;
      this.stat.err.push('hudba ' + n + ': ' + e.name);
    });
  }
  fadeOut(fade = 2) {
    const m = this.mus;
    if (!m) return;
    m.down = 1 / Math.max(0.2, fade);
    if (!m.dead && m.n.endsWith('_klid')) this.pos[m.n] = m.a.currentTime;
    this.old.push(m);
    this.mus = null;
  }
  finish(win) {
    this.state = 'konec';
    this.fadeOut(0.7);
    setTimeout(() => {
      if (this.state === 'konec' && this.ctx) {
        this.track(win ? 'vitezstvi' : 'porazka', 0.2);
        this.mus.once = true;
      }
    }, 500);
    if (this.app.session) this.adviser(this.fac, win ? 'vitezstvi' : 'porazka', this.app.session);
  }

  // ── běh ──
  startAmb() {
    if (this.ambS) return;
    this.ambS = ['amb_den', 'amb_noc'].map((n) => {
      const s = TAB.zvuky[n]?.[0];
      if (!s) return null;
      const src = this.ctx.createBufferSource(),
        g = this.ctx.createGain();
      src.buffer = this.buf.zvuky;
      src.loop = true;
      src.loopStart = s[0];
      src.loopEnd = s[0] + s[1];
      g.gain.value = 0;
      src.connect(g);
      g.connect(this.amb);
      src.start(0, s[0]);
      return g;
    });
    this.amb.gain.value = 1;
  }
  frame(dt, app) {
    const c = this.ctx;
    if (!c) return;
    if (c.state === 'running') {
      this.an.getFloatTimeDomainData(this.anD);
      let e = 0;
      for (let i = 0; i < 512; i += 2) e += this.anD[i] * this.anD[i];
      this.talking += (clamp(Math.sqrt(e / 256) * 7, 0, 1) - this.talking) * Math.min(1, dt * 22);
    }
    const S = app.session,
      play = app.state === 'game' && S?.opened;
    const b = this.busy,
      dk = (b && b.pri >= 2 ? 0.5 : b ? 0.82 : 1) * (this.paused ? 0.4 : 1);
    this.duck += (dk - this.duck) * Math.min(1, dt * 5);
    const mv = (this.vol.hlasitost * this.vol.hudba) ** 1.35 * 1.34;
    if (this.mus) {
      const m = this.mus;
      m.v = Math.min(1, m.v + dt * m.up);
      if (!m.dead) m.a.volume = clamp(m.v * mv * this.duck, 0, 1);
    }
    for (const m of this.old) {
      m.v -= dt * m.down;
      m.a.volume = clamp(m.v * mv * this.duck, 0, 1);
      if (m.v <= 0) {
        stop(m.a);
        m.gone = true;
      }
    }
    if (this.old.length) this.old = this.old.filter((m) => !m.gone);
    if ((!this.mus || this.mus.dead) && !this.mus?.once && ['klid', 'boj', 'menu'].includes(this.state)) {
      this.nextT = (this.nextT || 0) - dt;
      if (this.nextT <= 0) {
        if (this.mus) stop(this.mus.a);
        this.mus = null;
        this.turn = (this.turn || 0) + 1;
        if (this.state === 'menu') this.track('menu', 2);
        else if (this.state === 'boj') this.track(this.fac + '_boj', 0.5);
        else this.track(this.turn % 2 ? 'menu' : this.fac + '_klid', 3);
      }
    }
    if (this.ambS && S?.V) {
      const n = S.V.night ?? 0,
        on = play && !S.paused ? 1 : 0;
      this.ambS[0]?.gain.setTargetAtTime((1 - n) * 0.5 * on, c.currentTime, 0.5);
      this.ambS[1]?.gain.setTargetAtTime(n * 0.55 * on, c.currentTime, 0.5);
    } else if (this.ambS) for (const g of this.ambS) g?.gain.setTargetAtTime(0, c.currentTime, 0.4);
    if (!play || S.ended) return;
    this.ht = (this.ht || 0) + dt;
    if (this.ht < 0.4) return;
    const q = this.ht;
    this.ht = 0;
    const W = S.W;
    let h = 0;
    for (const u of W.units)
      if (!u.dead && W.players[u.owner].team === S.p.team) {
        if (W.t - u.hurtT < 1.6) h += u.def.worker ? 0.6 : 1 + u.def.sup * 0.4;
        if (!u.def.worker && W.t - u.atkT < 1.6) h += 0.6 + u.def.sup * 0.3;
      }
    for (const bl of W.builds) if (!bl.dead && W.players[bl.owner].team === S.p.team && W.t - bl.hurtT < 2) h += 2.5;
    this.heat += (h - this.heat) * (h > this.heat ? 0.5 : 0.12);
    if (this.state === 'klid' && this.heat > 6) this.music('boj');
    else if (this.state === 'boj') {
      this.calmT = this.heat < 1.6 ? (this.calmT || 0) + q : 0;
      if (this.calmT > 9) this.music('klid');
    }
  }
  game(e) {
    if (e.e === 'research') this.ui('vyber');
  }
  pause(p) {
    this.paused = p;
    this.volumes();
  }
  hidden(h) {
    this.hid = h;
    if (!this.ctx) return;
    if (h) {
      this.ctx.suspend();
      this.mus?.a.pause();
    } else {
      this.ctx.resume();
      if (this.mus && !this.mus.dead) this.mus.a.play().catch(() => 0);
    }
  }
}

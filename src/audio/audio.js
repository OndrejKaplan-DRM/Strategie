// Zvuk: efekty v prostoru, hlasy jednotek a poradců, hudba podle dění na bojišti.
import TAB from '../../assets/audio/tabulka.json';
import { HLASKY, PORADCI } from '../data/hlasy.js';
import { clamp, hyp, sat } from '../core/math.js';
import { asset } from './soubory.js';
import { Hudba } from './hudba.js';
import { Prostredi } from './prostredi.js';

export { asset };

const KIND = { vyber: 'v', rozkaz: 'r', utok: 'u', stavba: 's', zrozeni: 'z' };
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
    this.duck = 1;
    this.H = new Hudba(this);
    this.P = new Prostredi(this);
    this.lastV = {};
    this.say = null;
    this.cte = null;
    this.hlasy_ = [];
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
    this.amb = G(1, this.sfx);
    this.an = c.createAnalyser();
    this.an.fftSize = 512;
    this.voc.connect(this.an);
    this.anD = new Float32Array(512);
    this.volumes();
    this.P.ozvena();
    this.load('zvuky').then(() => this.load('smycky'));
    if (this.H.state) {
      const s = this.H.state;
      this.H.state = '';
      this.music(s);
    }
    if (this.fac) this.hlasy(this.fac);
  }
  async load(n) {
    if (this.ctx && TAB[n] && n.startsWith('hlas_')) this.uvolni(n);
    if (this.want[n] || !this.ctx || !TAB[n]) return this.want[n];
    return (this.want[n] = asset(n + '.mp3')
      .then((a) => this.ctx.decodeAudioData(a))
      .then((b) => {
        this.buf[n] = b;
        return b;
      })
      .catch((e) => {
        this.stat.err.push(n + ': ' + e.message);
        this.want[n] = null;
      }));
  }
  /** Rozbalené hlasy zaberou až 40 MB na soubor. V paměti zůstanou čtyři naposledy chtěné a vždycky ty, za které hráč hraje. */
  uvolni(n) {
    const L = (this.hlasy_ = this.hlasy_.filter((x) => x !== n)),
      nech = ['hlas_' + this.fac, this.rec(this.fac)];
    for (const x of L.slice(0, Math.max(0, L.length - 3)))
      if (!nech.includes(x)) {
        L.splice(L.indexOf(x), 1);
        delete this.buf[x];
        this.want[x] = null;
      }
    L.push(n);
  }
  volumes(set) {
    if (set) {
      for (const k in this.vol) this.vol[k] = set.get(k);
      this.cesky = set.get('rec') === 'cesky';
    }
    if (!this.ctx) return;
    if (this.cesky && this.fac) this.hlasy(this.fac);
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
    if (k > 1.05 && TAB.zvuky[n + '_dal']) n += '_dal'; // z dálky zní rána tupěji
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
  /** Soubor s hláškami jednotek: každý národ mluví svou řečí, v nastavení jde přepnout na češtinu. */
  rec(f) {
    return this.cesky && TAB[`hlas_${f}_cs`] ? `hlas_${f}_cs` : `hlas_${f}`;
  }
  /** Nachystá hlasy národa. Poradce je vždycky v základním souboru. */
  hlasy(f) {
    this.load('hlas_' + f);
    return this.load(this.rec(f));
  }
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
    if (this.say) Object.assign(this.say, { pri: o.pri || 0, start: t, key, file });
    return !!this.say;
  }
  get busy() {
    return this.say && this.ctx && this.say.end > this.ctx.currentTime ? this.say : null;
  }
  /** Hláška jednotky. Při opakovaném klikání ztrácí trpělivost. */
  unit(e, kind, S) {
    if (!this.ctx) return;
    const d = e.def,
      f = d.f,
      zdroj = this.rec(f);
    if (!this.buf[zdroj]) this.hlasy(f);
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
    if (!this.speak(zdroj, `${e.type}_${k}${i}`)) this.ozva(f, k);
    S?.hud?.bubble?.(zdroj.endsWith('_cs') ? l[i].split('|').pop() : l[i]);
  }
  /** Zvuk místo hlasu, dokud se nahrávky nenačtou. */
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
    if (b && (b.pri >= 4 || (b.pri >= 2 && !urgent))) return; // do příběhu poradce nemluví, stačí poplach a titulek
    go();
  }
  /** Replika z tažení. `zacala(délka)` zavolá, až hlas opravdu začne (soubor se může teprve načítat); u ztlumených hlasů ne. */
  dialog(key, zacala) {
    const f = 'hlas_' + key.slice(0, 2),
      rekni = () => {
        this.ceka = null;
        if (this.speak(f, key, { pri: 4 }) && this.vol.hlasy * this.vol.hlasitost > 0) zacala?.(TAB[f][key][1]);
      };
    this.ceka = null;
    if (!this.ctx || !TAB[f]?.[key]) return;
    if (this.buf[f]) return rekni();
    this.ceka = key;
    this.load(f)?.then(() => this.ceka === key && rekni());
  }
  /** Vypravěč přečte zadání mise; bez klíčů zmlkne. Repliky jdou za sebou, další pustí `frame`. */
  cti(soubor, klice = []) {
    const b = this.busy;
    if (b?.pri === 5) {
      b.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      b.end = 0;
    }
    this.cte = klice.length && this.ctx ? { soubor, klice: [...klice] } : null;
    if (this.cte) this.load(soubor);
  }
  dialogStop() {
    this.ceka = null;
    const b = this.busy;
    if (b && b.pri === 4) {
      b.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      b.end = 0;
    }
  }

  // ── hudba ──
  /** menu | klid | boj | ticho; f = národ, mapa = id mapy */
  music(state, f, mapa) {
    if (f) {
      this.fac = f;
      if (this.ctx) this.hlasy(f);
    }
    this.H.stav(state, f, mapa);
  }
  finish(win) {
    this.H.konec(win);
    if (this.app.session) this.adviser(this.fac, win ? 'vitezstvi' : 'porazka', this.app.session);
  }
  get heat() {
    return this.H.heat;
  }
  get mus() {
    return this.H.mus;
  }

  // ── běh ──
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
      play = app.state === 'game' && S?.opened,
      z = this.cte;
    if (z && this.buf[z.soubor] && !this.busy) {
      if (z.klice.length) this.speak(z.soubor, z.klice.shift(), { pri: 5, wait: 0.25 });
      else this.cte = null;
    }
    const b = this.busy,
      dk = (b && b.pri >= 2 ? 0.5 : b ? 0.82 : 1) * (this.paused ? 0.4 : 1);
    this.duck += (dk - this.duck) * Math.min(1, dt * 5);
    this.H.frame(dt, (this.vol.hlasitost * this.vol.hudba) ** 1.35 * 1.34 * this.duck);
    this.P.frame(dt, S, play);
    if (!play || S.ended) return;
    this.ht = (this.ht || 0) + dt;
    if (this.ht < 0.4) return;
    this.H.bojiste(S, this.ht);
    this.ht = 0;
  }
  /** Zvuky událostí, které nejsou vázané na místo. */
  game(e, S) {
    if (e.e === 'research') this.ui('vyber');
    else if (e.e === 'udalost') {
      this.ui(e.k === 'vypadek' ? 'vypadek' : 'zahada');
      this.H.zahada();
    } else if (e.e === 'misto' && e.owner === S.me) this.H.zahada();
  }
  pause(p) {
    this.paused = p;
    this.volumes();
    clearTimeout(this.pauT);
    if (p)
      this.pauT = setTimeout(() => this.H.skladba('pauza') && ((this.pred = this.H.state), this.H.stav('pauza')), 5000);
    else if (this.H.state === 'pauza') this.H.stav(this.pred || 'klid');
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

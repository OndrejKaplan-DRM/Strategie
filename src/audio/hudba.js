// Hudba podle dění: menu, pauza, klid, nebezpečí, boj, záhada, konec. Skladby se střídají na začátku taktu, když ho známe.
import TAB from '../../assets/audio/tabulka.json';
import { clamp } from '../core/math.js';
import { b64 } from './soubory.js';

/** Jméno národa a mapy v názvech skladeb. */
const NAROD = { hut: 'molot', priliv: 'benthos', chor: 'pluton' },
  MAPA = { hraz: 'prehrada', zrcadlo: 'sul', zebra: 'ossarium', kotel: 'kaldera' };
const je = (n) => !!TAB.hudba?.[n];
const prvni = (...l) => l.find(je);
/** Adresa pro <audio>; u vložených dat dočasná, uvolní ji stop(). */
const adresa = (n) => {
  const e = window.__ZVUK?.[n];
  return e ? URL.createObjectURL(new Blob([b64(e)], { type: 'audio/mpeg' })) : 'audio/' + n;
};
const stop = (a) => {
  const u = a.src;
  a.pause();
  a.removeAttribute('src');
  a.load();
  if (u.startsWith('blob:')) URL.revokeObjectURL(u);
};

export class Hudba {
  /** A = zvuk hry: hlasitosti, ctx */
  constructor(A) {
    this.A = A;
    this.state = '';
    this.mus = null;
    this.old = [];
    this.pos = {};
    this.heat = 0;
    this.calmT = 0;
    this.zahadaT = 0;
    this.turn = 0;
    this.nextT = 0;
  }
  /** Skladba pro stav; co není nahrané, zastoupí nejbližší příbuzná. */
  skladba(s) {
    const f = this.fac,
      q = NAROD[f];
    if (s === 'menu') return 'menu';
    if (s === 'pauza') return prvni('pauza');
    if (s === 'boj') return prvni(`${q}_boj`, `${f}_boj`);
    if (s === 'nebezpeci') return prvni('nebezpeci');
    if (s === 'zahada') return prvni('anomalie');
    if (s === 'klid') {
      const l = [`${q}_klid`, `mapa_${MAPA[this.mapa]}`, `${f}_klid`].filter(je);
      if (l.length > 2 || (l.length === 2 && l[1].startsWith('mapa'))) l.length = 2;
      return l.length ? l[this.turn % l.length] : 'menu';
    }
    return prvni(s);
  }
  /** menu | klid | nebezpeci | boj | zahada | pauza | ticho */
  stav(s, f, mapa) {
    if (f) this.fac = f;
    if (mapa) this.mapa = mapa;
    if (s === this.state) return;
    const z = this.state;
    this.state = s;
    this.calmT = 0;
    if (!this.A.ctx) return;
    if (s === 'ticho') return this.odejdi(1.2);
    const n = this.skladba(s);
    if (!n) return; // bez skladby hraje dál předchozí
    if (this.mus?.n === n && !this.mus.dead) return;
    this.hraj(n, s === 'boj' ? 0.9 : s === 'klid' && z === 'boj' ? 4 : s === 'pauza' ? 1.2 : 2.2, z !== 'menu');
  }
  /** Kolik sekund zbývá do začátku dalšího taktu právě hrané skladby. */
  doTaktu() {
    const m = this.mus,
      T = m && TAB.hudba?.[m.n];
    if (!T?.bpm || m.dead || !m.a.currentTime) return 0;
    const takt = (60 / T.bpm) * 4,
      p = (m.a.currentTime - (T.takt || 0)) % takt;
    return (takt - ((p + takt) % takt)) % takt;
  }
  hraj(n, fade = 2, naTakt = false) {
    const a = new Audio(),
      T = TAB.hudba?.[n] || {},
      m = { a, n, v: 0, t: 0, up: 1 / Math.max(0.15, fade * 0.6), gain: T.gain ?? 1 };
    a.preload = 'auto';
    a.volume = 0;
    a.src = adresa(`hudba_${n}.mp3`);
    if (this.pos[n]) a.currentTime = this.pos[n];
    else if (T.takt > 0.3 && naTakt) a.currentTime = T.takt;
    a.addEventListener('ended', () => {
      m.dead = true;
      this.pos[n] = 0;
      this.nextT = /boj|nebezpeci/.test(n) ? 0.1 : 7 + Math.random() * 10;
    });
    a.addEventListener('error', () => {
      m.dead = true;
      this.nextT = 30;
      this.A.stat.err.push('hudba ' + n);
    });
    const wait = naTakt ? Math.min(2.6, this.doTaktu()) : 0;
    if (wait > 0.08) {
      // čeká na začátek taktu, stará skladba zatím hraje dál
      this.ceka = { m, fade, t: wait };
      return;
    }
    this.vymen(m, fade);
  }
  vymen(m, fade) {
    this.ceka = null;
    this.odejdi(fade);
    this.mus = m;
    m.a.play().catch((e) => {
      m.dead = true;
      this.nextT = 4;
      this.A.stat.err.push('hudba ' + m.n + ': ' + e.name);
    });
  }
  odejdi(fade = 2) {
    const m = this.mus;
    if (!m) return;
    m.down = 1 / Math.max(0.2, fade);
    if (!m.dead && !/boj|nebezpeci/.test(m.n)) this.pos[m.n] = m.a.currentTime;
    this.old.push(m);
    this.mus = null;
  }
  konec(win) {
    this.state = 'konec';
    this.ceka = null;
    this.odejdi(0.7);
    setTimeout(() => {
      if (this.state !== 'konec' || !this.A.ctx) return;
      this.hraj(win ? 'vitezstvi' : 'porazka', 0.2);
      if (this.mus) this.mus.once = true;
    }, 500);
  }
  /** Záhada: krátce zazní při otevření zahaleného místa a při událostech, pak se vrátí klid. */
  zahada() {
    if (this.state !== 'klid' || !this.skladba('zahada')) return;
    this.zahadaT = 26;
    this.stav('zahada');
  }
  frame(dt, mv) {
    if (this.ceka) {
      this.ceka.t -= dt;
      if (this.ceka.t <= 0.02 || !this.mus || this.mus.dead) this.vymen(this.ceka.m, this.ceka.fade);
    }
    const m = this.mus;
    if (m) {
      m.v = Math.min(1, m.v + dt * m.up);
      if (!m.dead) m.a.volume = clamp(m.v * mv * m.gain, 0, 1);
    }
    for (const o of this.old) {
      o.v -= dt * o.down;
      o.a.volume = clamp(o.v * mv * o.gain, 0, 1);
      if (o.v <= 0) {
        stop(o.a);
        o.gone = true;
      }
    }
    if (this.old.length) this.old = this.old.filter((o) => !o.gone);
    if (!this.ceka && (!m || m.dead) && !m?.once && !['', 'ticho', 'konec'].includes(this.state)) {
      this.nextT -= dt;
      if (this.nextT <= 0) {
        if (m) stop(m.a);
        this.mus = null;
        this.turn++;
        this.hraj(this.skladba(this.state) || this.skladba('klid'), this.state === 'boj' ? 0.4 : 2.5);
      }
    }
  }
  /** Napětí na bojišti → stav hudby. dt = doba od minula. */
  bojiste(S, dt) {
    const { W } = S,
      T = S.p.team;
    let h = 0;
    for (const u of W.units)
      if (!u.dead && W.players[u.owner].team === T) {
        if (W.t - u.hurtT < 1.6) h += u.def.worker ? 0.6 : 1 + u.def.sup * 0.4;
        if (!u.def.worker && W.t - u.atkT < 1.6) h += 0.6 + u.def.sup * 0.3;
      }
    for (const b of W.builds) if (!b.dead && W.players[b.owner].team === T && W.t - b.hurtT < 2) h += 2.5;
    this.heat += (h - this.heat) * (h > this.heat ? 0.5 : 0.12);
    const s = this.state;
    if (s === 'zahada') {
      this.zahadaT -= dt;
      if (this.zahadaT <= 0) this.stav('klid');
    }
    if (['klid', 'nebezpeci', 'zahada'].includes(s) && this.heat > 6) return this.stav('boj');
    if (s === 'klid' && S.hrozba >= 4 && this.skladba('nebezpeci')) return this.stav('nebezpeci');
    if (s === 'nebezpeci') {
      this.calmT = S.hrozba ? 0 : this.calmT + dt;
      if (this.calmT > 7) this.stav('klid');
    } else if (s === 'boj') {
      this.calmT = this.heat < 1.6 ? this.calmT + dt : 0;
      if (this.calmT > 9) this.stav('klid');
    }
  }
}

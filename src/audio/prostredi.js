// Zvuk prostředí: vítr a noc podle krajiny, bouře, hučení strojů a tvorů v záběru, občasné vzdálené zvuky a ozvěna krajiny.
import TAB from '../../assets/audio/tabulka.json';
import { TAU, hyp, sat } from '../core/math.js';

/** Které smyčky patří ke krajině: [den, noc]. */
const KRAJ = {
  hraz: ['amb_vitr', 'amb_noc'],
  zrcadlo: ['amb_sul', 'amb_noc'],
  zebra: ['amb_vitr', 'amb_noc2'],
  kotel: ['amb_sopka', 'amb_sopka2'],
};
/** Hučení vojska: smyčka, dosah a nejvyšší hlasitost. */
const VOJSKO = { hut: ['smyc_stroje', 0.34], priliv: ['smyc_tvorove', 0.3], chor: ['smyc_pole', 0.26] };

export class Prostredi {
  constructor(A) {
    this.A = A;
    this.L = {};
    this.t = 0;
    this.dalT = 6;
  }
  /** Smyčka se spustí, až je poprvé potřeba, a pak už jen mění hlasitost. */
  smycka(n) {
    if (this.L[n] !== undefined) return this.L[n];
    const { ctx, buf, amb } = this.A,
      s = TAB.smycky?.[n];
    if (!s || !buf.smycky) return null;
    const src = ctx.createBufferSource(),
      g = ctx.createGain();
    src.buffer = buf.smycky;
    src.loop = true;
    src.loopStart = s[0];
    src.loopEnd = s[0] + s[1];
    g.gain.value = 0;
    src.connect(g);
    g.connect(amb);
    src.start(0, s[0] + Math.random() * s[1] * 0.8);
    return (this.L[n] = { g, v: 0, src });
  }
  /** Cílová hlasitost; plán se mění nejvýš čtyřikrát za sekundu. */
  na(n, v, tau = 0.5) {
    if (v < 0.004 && this.L[n] === undefined) return;
    const l = this.smycka(n);
    if (!l || Math.abs(l.v - v) < 0.004) return;
    l.v = v;
    const p = l.g.gain,
      t = this.A.ctx.currentTime;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(v, t, tau);
  }
  ztichni() {
    for (const n in this.L) this.na(n, 0, 0.35);
  }
  /** Ozvěna otevřené krajiny: krátký rozptýlený dozvuk a jeden odraz od skal. */
  ozvena() {
    const { ctx, sfx, master } = this.A,
      n = Math.floor(ctx.sampleRate * 1.5),
      b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / ctx.sampleRate,
          e = Math.exp(-t * 4.2) * (t < 0.03 ? t / 0.03 : 1) + (t > 0.31 + c * 0.05 && t < 0.36 + c * 0.05 ? 0.5 : 0);
        lp += ((Math.random() * 2 - 1) * e - lp) * (0.32 - Math.min(0.24, t * 0.2));
        d[i] = lp;
      }
    }
    const k = ctx.createConvolver(),
      g = ctx.createGain();
    k.buffer = b;
    g.gain.value = 0.2;
    sfx.connect(k);
    k.connect(g);
    g.connect(master);
    this.oz = g;
  }
  frame(dt, S, hraje) {
    const { A } = this;
    if (!A.ctx || !A.buf.smycky) return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.25;
    if (!hraje || !S?.V || S.paused) return this.ztichni();
    const { W, V } = S,
      n = V.night ?? 0,
      vys = sat((V.cam.d - 16) / 34),
      [den, noc] = KRAJ[S.cfg.map] || KRAJ.hraz,
      b = V.boure || 0;
    this.na(den, (1 - n) * (0.3 + 0.14 * vys) * (1 - b * 0.6), 0.8);
    this.na(noc, n * (0.34 + 0.1 * vys) * (1 - b * 0.6), 0.8);
    this.na('amb_boure', b * 0.75, 1);
    // vojsko v záběru: kolik toho je a jestli se hýbe
    const s = { hut: 0, priliv: 0, chor: 0 };
    for (const u of W.units) {
      if (u.dead || !V.near(u.x, u.z, 2)) continue;
      if (!V.all && W.players[u.owner].team !== V.team && !W.fog.sees(V.team, u)) continue;
      const k = 1 / (1 + (hyp(u.x - V.cam.x, u.z - V.cam.z) / 13) ** 2);
      s[u.def.f] += k * (0.25 + u.def.sup * 0.35) * (u.speed > 0.4 ? 1 : 0.4);
    }
    for (const f in VOJSKO) this.na(VOJSKO[f][0], VOJSKO[f][1] * sat(s[f] / 16) ** 0.7 * (1 - 0.45 * vys), 0.4);
    // mlha zahalených míst šeptá, když je blízko
    let m = 0;
    for (const q of V.mlhy?.m || [])
      if (q.znam && !q.m.open) m = Math.max(m, 1 - hyp(q.m.x - V.cam.x, q.m.z - V.cam.z) / 16);
    this.na('amb_mlha', sat(m) * 0.5, 0.7);
    this.dalT -= 0.25;
    if (this.dalT <= 0) {
      this.dalT = 9 + Math.random() * 16;
      const l = n > 0.5 ? ['dal_tvor', 'dal_kov', 'dal_tvor'] : ['dal_kov', 'dal_dunit', 'dal_tvor'],
        a = Math.random() * TAU;
      A.at(
        l[Math.floor(Math.random() * 3)],
        V.cam.x + Math.sin(a) * V.cam.d * 0.5,
        V.cam.z + Math.cos(a) * V.cam.d * 0.3,
        0.22 + Math.random() * 0.16
      );
    }
  }
}

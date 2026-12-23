// Soupeř: výsadky. Transportér doma nabere malou skupinu, obletí mapu po kraji, vysadí ji k ložiskům a když ji tam tísní, odveze ji domů.
import { hyp } from '../core/math.js';
import { volno } from './posadka.js';
import { pristani } from './preprava.js';

/** Koho si který národ na výsadek bere: rychlé a dobré proti dělníkům. */
const KOHO = {
  hut: ['topic', 'nytar'],
  priliv: ['jezovka', 'hejno'],
  chor: ['fuga', 'tenor', 'sopran'],
};
/** Kdy smí první výsadek a jak dlouho je mezi dvěma, podle obtížnosti. Rekrut nevysazuje. */
const KDY = [null, [540, 270], [400, 160], [340, 130]];
const KRAJ = 3; // jak daleko od okraje mapy se letí

/** Cesta po kraji mapy z bodu a do bodu b, tou stranou, kudy je to blíž. Vrací body, bez začátku. */
export function poKraji(map, a, b) {
  const w = map.w - 2 * KRAJ,
    h = map.h - 2 * KRAJ,
    O = 2 * (w + h),
    // poloha na obvodu: horní hrana zleva, pravá dolů, spodní zprava, levá nahoru
    naObvod = (p) => {
      const x = Math.min(w, Math.max(0, p.x - KRAJ)),
        z = Math.min(h, Math.max(0, p.z - KRAJ)),
        m = Math.min(x, z, w - x, h - z);
      return m === z ? x : m === w - x ? w + z : m === h - z ? w + h + (w - x) : 2 * w + h + (h - z);
    },
    bod = (s) => {
      const q = ((s % O) + O) % O;
      if (q <= w) return { x: KRAJ + q, z: KRAJ };
      if (q <= w + h) return { x: KRAJ + w, z: KRAJ + q - w };
      if (q <= 2 * w + h) return { x: KRAJ + 2 * w + h - q, z: KRAJ + h };
      return { x: KRAJ, z: KRAJ + O - q };
    },
    s0 = naObvod(a),
    s1 = naObvod(b),
    vpred = (s1 - s0 + O) % O,
    smer = vpred <= O / 2 ? 1 : -1,
    kus = smer > 0 ? vpred : O - vpred,
    rohy = [0, w, w + h, 2 * w + h]
      .map((r) => (smer > 0 ? r - s0 + O : s0 - r + O) % O)
      .filter((d) => d > 0.5 && d < kus - 0.5)
      .sort((p, q) => p - q);
  // blízko sebe se letí rovnou
  if (hyp(a.x - b.x, a.z - b.z) < 34) return [b];
  return [0, ...rohy, kus].map((d) => bod(s0 + smer * d)).concat([b]);
}

/** Metody třídy AI (this = soupeř). */
export const AiVysadek = {
  /** Chce soupeř teď vyrobit transportér? */
  chceNosic() {
    const k = KDY[this.D.id];
    return (
      !!k &&
      !(this.nosice || []).length &&
      !this.queued(this.F.nosic) &&
      this.W.t > Math.max(k[0], this.vysT || 0) - 70 &&
      this.us.length >= 10
    );
  },
  /** Kam vysadit: za ložiska té cizí základny, u které ví o nejméně věžích. */
  kdeVysadit() {
    const { W, p } = this,
      zname = [...this.known.values()],
      hq = zname.filter((k) => k.hq);
    if (!hq.length)
      for (const o of W.players)
        if (o.alive && !o.neutral && !W.ally(o.id, p.id) && W.map.starts[o.start]) hq.push(W.map.starts[o.start]);
    let best = null,
      bs = 1e9;
    for (const h of hq) {
      const l = W.treesNear(h.x, h.z, 11);
      if (l.length < 3) continue;
      const x = l.reduce((q, t) => q + t.x, 0) / l.length,
        z = l.reduce((q, t) => q + t.z, 0) / l.length,
        d = hyp(x - h.x, z - h.z) || 1;
      // nejdřív za ložiska, pak blíž k hlavní stavbě
      const kam = [3.4, 2.2, 0, -2.4]
        .map((k) => ({ x: x + ((x - h.x) / d) * k, z: z + ((z - h.z) / d) * k }))
        .find((q) => q.x > 2 && q.z > 2 && q.x < W.map.w - 2 && q.z < W.map.h - 2 && pristani(W, q.x, q.z) >= 0);
      if (!kam) continue;
      const vezi = zname.filter((k) => k.tower && hyp(k.x - kam.x, k.z - kam.z) < 11).length,
        s = vezi * 40 + (this.tgt && hyp(this.tgt.x - h.x, this.tgt.z - h.z) < 12 ? 25 : 0) + this.R() * 20;
      if (s < bs) {
        bs = s;
        best = { ...kam, hx: h.x, hz: h.z };
      }
    }
    return best;
  },
  /** Doletí po kraji a tam vyloží. */
  letVysadit(c, kam) {
    const cesta = poKraji(this.W.map, c, kam);
    cesta.pop();
    cesta.forEach((q, i) => this.cmd([c.id], { t: 'move', ...q, queue: i > 0 }));
    this.cmd([c.id], { t: 'vyloz', x: kam.x, z: kam.z, queue: cesta.length > 0 });
  },
  /** Jeden krok výsadku. volni = vojsko, které je doma a nemá co dělat. */
  vysadek(volni) {
    const { W, D } = this,
      k = KDY[D.id];
    if (!k) return;
    const v = this.vys;
    if (!v) {
      if (W.t < Math.max(k[0], this.vysT || 0) || W.t - (this.defT ?? -99) < 12) return;
      const c = (this.nosice || []).find((u) => !u.dead && volno(u) === u.def.naklad && u.hp > u.hpMax * 0.6);
      if (!c) return;
      const chut = KOHO[this.p.faction],
        r = this.rallyPoint();
      let mist = D.id > 1 ? c.def.naklad : 6;
      const l = volni
        .filter((u) => chut.includes(u.type) && u.order.t === 'idle' && u.hp > u.hpMax * 0.7)
        .filter((u) => hyp(u.x - r.x, u.z - r.z) < 22)
        .sort((a, b) => chut.indexOf(a.type) - chut.indexOf(b.type) || a.id - b.id)
        .filter((u) => u.def.sup <= mist && ((mist -= u.def.sup), true));
      if (l.reduce((q, u) => q + u.def.sup, 0) < (D.id > 1 ? 6 : 4)) return;
      const kam = this.kdeVysadit();
      if (!kam) return;
      this.vys = { faze: 'nalozit', c: c.id, ids: l.map((u) => u.id), kam, t: W.t };
      this.cmd([c.id, ...this.vys.ids], { t: 'naloz' });
      return;
    }
    const c = W.get(v.c),
      us = v.ids.map((i) => W.get(i)).filter(Boolean),
      venku = us.filter((u) => !u.v),
      dal = (faze) => {
        v.faze = faze;
        v.t = W.t;
      };
    if (!us.length) return this.konecVysadku();
    if (v.faze === 'nalozit') {
      if (!c) return this.konecVysadku();
      if (!venku.length || W.t - v.t > 22) {
        if (c.uv.length < us.length * 0.6) {
          this.cmd([c.id], { t: 'vystup' });
          return this.konecVysadku();
        }
        // na koho se nedostalo, ten zůstane s vojskem
        v.ids = c.uv.map((u) => u.id);
        this.letVysadit(c, v.kam);
        dal('let');
      }
    } else if (v.faze === 'let') {
      if (c && c.uv.length) {
        // těžce poškozený vyloží, kde může
        const zbyva = (c.hp + c.lesk) / (c.hpMax + c.leskMax);
        if (zbyva < 0.4 && c.order.t !== 'vyloz' && pristani(W, c.x, c.z) >= 0) this.cmd([c.id], { t: 'vyloz' });
        if (c.order.t === 'idle' || W.t - v.t > 90) this.letVysadit(c, v.kam);
        return;
      }
      dal('boj');
      v.ordT = 0;
      if (c) {
        // počká stranou, kdyby je bylo třeba odvézt
        const d = hyp(v.kam.x - v.kam.hx, v.kam.z - v.kam.hz) || 1;
        this.cmd([c.id], {
          t: 'move',
          x: Math.min(W.map.w - 2, Math.max(2, v.kam.x + ((v.kam.x - v.kam.hx) / d) * 6)),
          z: Math.min(W.map.h - 2, Math.max(2, v.kam.z + ((v.kam.z - v.kam.hz) / d) * 6)),
        });
      }
    } else if (v.faze === 'boj') this.bojVysadku(v, c, venku, dal);
    else if (v.faze === 'odvoz') {
      if (!c || (!venku.length && !c.uv.length)) return this.konecVysadku();
      if (venku.length && W.t - v.t < 7) return;
      if (!c.uv.length) return dal('boj');
      this.letVysadit(c, this.rallyPoint());
      dal('domu');
    } else if (v.faze === 'domu') {
      if (!c || !c.uv.length || W.t - v.t > 90) this.konecVysadku();
    }
  },
  /** Vysazení loví dělníky; proti přesile nastoupí zpátky, když mají do čeho. */
  bojVysadku(v, c, us, dal) {
    const { W, D } = this;
    if (W.t < (v.ordT || 0) || !us.length) return;
    v.ordT = W.t + 1.5;
    const x = us.reduce((q, u) => q + u.x, 0) / us.length,
      z = us.reduce((q, u) => q + u.z, 0) / us.length,
      e = this.enemiesNear(x, z, 11),
      sila =
        this.power(e.filter((q) => q.kind === 'u' && !q.def.worker)) +
        e.filter((q) => q.kind === 'b' && q.def.tower && q.ready).length * 140,
      moje = this.power(us),
      delnici = e.some((q) => q.def.worker),
      snese = W.t - v.t < 6 ? 2.8 : 1.6; // prvních pár vteřin riskují víc, jinak by let byl zbytečný
    if (c && D.id > 1 && us.length > 1 && (sila > moje * snese || (!delnici && W.t - v.t > 30))) {
      this.cmd([c.id, ...us.map((u) => u.id)], { t: 'naloz' });
      return dal('odvoz');
    }
    if (this.lovTezare(us, x, z)) return;
    const volni = us.filter((u) => !(u.tgt && W.get(u.tgt)));
    if (volni.length)
      this.cmd(
        volni.map((u) => u.id),
        { t: 'amove', x: v.kam.hx, z: v.kam.hz }
      );
    // nikdo je neodveze: po čase se vrátí k vojsku a poslouchají jako ostatní
    if (!c && W.t - v.t > 50) this.konecVysadku();
  },
  konecVysadku() {
    this.vys = null;
    this.vysT = this.W.t + KDY[this.D.id][1] * this.R.range(0.85, 1.25);
  },
  /** Transportér, který zrovna nikoho neveze, se drží doma. */
  nosiceDomu() {
    const r = this.rallyPoint();
    for (const c of this.nosice || []) {
      if (c.dead || this.vys?.c === c.id || c.order.t !== 'idle' || hyp(c.x - r.x, c.z - r.z) < 9) continue;
      this.cmd([c.id], c.uv.length ? { t: 'vyloz', x: r.x, z: r.z } : { t: 'move', x: r.x, z: r.z });
    }
  },
};

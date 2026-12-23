// Umisťování staveb: zelená, oranžová a červená pole kolem kurzoru, důvod, proč to nejde, a varování dřív, než se něco zazdí.
import { BUILDINGS } from '../data/buildings.js';
import { canPlace, cestyDelniku, segDist, vyhrada } from '../sim/place.js';
import { hyp } from '../core/math.js';

const DOSAH = 8, // o kolik polí za půdorys se kreslí mřížka
  ZNOVU = 5; // tolik sekund platí první kliknutí na místo s výhradou

/** Druhy polí: 0 nejde, 1 jde, 3 jde, ale škodí, 4 obsazené vlastní stavbou. */
const NE = 0,
  ANO = 1,
  POZOR = 3,
  MOJE = 4;

/** Metody třídy Input (this = vstup). */
export const InputStavba = {
  startPlace(type) {
    const S = this.S,
      d = BUILDINGS[type],
      p = S.p;
    if (p.J < d.cost[0] || p.R < d.cost[1]) {
      S.poor(p.J < d.cost[0]);
      return;
    }
    let us = S.hud.sel.filter((u) => u.def.worker);
    if (!us.length && !(p.faction === 'priliv' && !d.hq)) {
      const w = this.freeWorker();
      if (!w) {
        S.hud.msg('Nemáš volného dělníka.', 'warn');
        return;
      }
      this.V.sel.clear();
      this.V.sel.add(w.id);
      S.hud.changed();
      us = [w];
    }
    this.cancel(true);
    this.placing = type;
    this.placeSig = '';
    document.body.dataset.cur = 'place';
    if (this.touch) {
      // na telefonu začne náhled uprostřed obrazu, prstem se posune a potvrdí tlačítkem
      this.mx = innerWidth / 2;
      this.my = innerHeight * 0.4;
    }
    this.updatePlace();
    S.hud.stavi?.(true);
  },
  freeWorker() {
    const c = this.V.cam;
    return this.W.units
      .filter((u) => !u.dead && u.owner === this.S.me && u.def.worker && ['gather', 'idle'].includes(u.order.t))
      .sort(
        (a, b) =>
          (a.order.t === 'idle' ? -40 : 0) +
          hyp(a.x - c.x, a.z - c.z) +
          a.carry -
          ((b.order.t === 'idle' ? -40 : 0) + hyp(b.x - c.x, b.z - c.z) + b.carry)
      )[0];
  },
  /** Kam stavbu přichytit: jímací stavba na nejbližší průduch, hlavní stavba na ideální místo u krystalů. */
  prichyt(d, g) {
    const W = this.W,
      s = d.size,
      volne = { cx: Math.round(g.x - s / 2), cz: Math.round(g.z - s / 2) };
    if (d.well) {
      const w = W.wells
        .filter((q) => !q.taken)
        .sort((a, b) => hyp(a.x - g.x, a.z - g.z) - hyp(b.x - g.x, b.z - g.z))[0];
      if (w && hyp(w.x - g.x, w.z - g.z) < 6) return { cx: w.cx, cz: w.cz };
    }
    if (d.hq)
      for (const b of W.map.bases) {
        if (hyp(b.x - g.x, b.z - g.z) > 3.2) continue;
        const q = { cx: Math.round(b.x - s / 2), cz: Math.round(b.z - s / 2) };
        if (!canPlace(W, this.S.p, d.id, q.cx, q.cz, [...this.V.sel][0] || 0)) return { ...q, ideal: true };
      }
    return volne;
  },
  updatePlace() {
    const type = this.placing;
    if (!type) return;
    const { W, S } = this,
      d = BUILDINGS[type],
      { cx, cz, ideal } = this.prichyt(d, this.ground({ clientX: this.mx, clientY: this.my })),
      sig = `${type}|${cx}|${cz}|${W.nav.ver}|${W.tick >> 2}`;
    if (sig === this.placeSig) return;
    this.placeSig = sig;
    const why = canPlace(W, S.p, type, cx, cz, [...this.V.sel][0] || 0),
      warn = why ? '' : vyhrada(W, S.p, type, cx, cz);
    this.V.setPlace({
      type,
      cx,
      cz,
      ok: !why,
      why,
      warn,
      well: !!d.well,
      hq: !!d.hq,
      cells: this.poleStavby(d, cx, cz, why ? NE : warn ? POZOR : ANO),
    });
    const mimo = d.well && !W.wells.some((q) => q.cx === cx && q.cz === cz);
    S.hint(
      (mimo ? 'Klikni na fialově svítící průduch, stavba se k němu přichytí sama.' : '') ||
        why ||
        warn ||
        (ideal
          ? 'Ideální místo pro hlavní stavbu'
          : `${d.name}: ${this.touch ? 'potvrď zeleným tlačítkem' : 'klikni na zelené pole. Shift staví dál, pravé tlačítko ruší'}`),
      mimo ? 'pozor' : why ? 'ne' : warn ? 'pozor' : 'ano'
    );
  },
  /** Mřížka kolem kurzoru: kde se stavět dá, kde ne a kde by stavba překážela. Pod stavbou svítí pole naplno. */
  poleStavby(d, cx, cz, stav) {
    const { W, S } = this,
      { w, h, flat } = W.map,
      s = d.size,
      out = [],
      kolonie =
        S.p.faction === 'priliv' && !d.hq
          ? W.builds.filter((b) => !b.dead && b.ready && b.owner === S.me && b.def.reef)
          : null,
      moje = new Set(),
      cesty = d.well || d.hq ? [] : cestyDelniku(W, S.p);
    for (const b of W.builds)
      if (!b.dead && b.owner === S.me)
        for (let z = b.cz; z < b.cz + b.size; z++) for (let x = b.cx; x < b.cx + b.size; x++) moje.add(z * w + x);
    const R = d.well ? 0 : DOSAH,
      sx = cx + s / 2,
      sz = cz + s / 2,
      videl = W.fog.exp[S.p.team];
    let vada = false;
    for (let z = Math.max(1, cz - R); z < Math.min(h - 1, cz + s + R); z++)
      for (let x = Math.max(1, cx - R); x < Math.min(w - 1, cx + s + R); x++) {
        const i = z * w + x,
          uvnitr = x >= cx && x < cx + s && z >= cz && z < cz + s,
          px = x + 0.5,
          pz = z + 0.5;
        if (!uvnitr && !W.opt.reveal && !videl[i]) continue;
        const blok = W.fog.veil[i] || W.nav.isBlocked(i) || !flat[i],
          pruduch = !d.well && W.wells.some((q) => x >= q.cx && x < q.cx + 3 && z >= q.cz && z < q.cz + 3);
        let k = ANO;
        if (d.well) k = stav;
        else if (moje.has(i)) k = MOJE;
        else if (blok || pruduch) k = NE;
        else if (kolonie && !kolonie.some((b) => hyp(b.x - px, b.z - pz) < b.def.reef + 0.4)) k = NE;
        else if (cesty.some(([ax, az, bx, bz]) => segDist(px, pz, ax, az, bx, bz) < 0.75)) k = POZOR;
        if (uvnitr) {
          if (k === MOJE) k = NE;
          vada ||= k === NE;
          out.push([x, z, k === ANO && stav === POZOR ? POZOR : k, 1]);
        } else {
          const o = Math.max(Math.abs(px - sx), Math.abs(pz - sz)) - s / 2;
          out.push([x, z, k, 0.42 * Math.max(0, 1 - o / (R + 0.5)) ** 0.7]);
        }
      }
    if (d.well)
      for (const q of W.wells) {
        if (q.taken || (q.cx === cx && q.cz === cz) || (!W.opt.reveal && !videl[W.nav.idx(q.x, q.z)])) continue;
        for (let z = q.cz; z < q.cz + 3; z++) for (let x = q.cx; x < q.cx + 3; x++) out.push([x, z, ANO, 0.75]);
      }
    // vadí celé místo, ne jednotlivá pole (kolonie, cizí jednotka): červená je celá stavba
    if (stav === NE && !vada) for (const q of out) if (q[3] === 1) q[2] = NE;
    return out;
  },
  putBuilding(e) {
    const p = this.V.place,
      S = this.S;
    if (!p) return;
    if (!p.ok) {
      S.hud.msg(p.why, 'warn');
      S.app.audio?.ui('ne');
      return;
    }
    // výhrada: první kliknutí varuje, druhé na stejném místě platí
    const tu = `${p.type}|${p.cx}|${p.cz}`;
    if (p.warn && !(this.vyhrazeno?.kde === tu && S.time - this.vyhrazeno.t < ZNOVU)) {
      this.vyhrazeno = { kde: tu, t: S.time };
      S.hud.msg(`${p.warn} Jestli to tak chceš, potvrď znovu.`, 'warn', 5);
      S.app.audio?.ui('ne');
      return;
    }
    const ok = S.cmd({ t: 'build', type: p.type, cx: p.cx, cz: p.cz, queue: e.shiftKey });
    if (ok) {
      S.app.audio?.ui('polozit');
      S.voice('stavba');
      const d = BUILDINGS[p.type];
      if (!e.shiftKey || S.p.J < d.cost[0] || S.p.R < d.cost[1]) this.cancel(true);
    }
  },
};

// Soupeř a zvěř: přivede si krotká zvířata, pamatuje si, kde viděl dravce, a než někam pošle stavět, dá místo vyčistit.
import { BUILDINGS } from '../data/buildings.js';
import { hyp } from '../core/math.js';

const HLIDA = 13; // jak daleko od ložiska dravci ještě vadí stavbě

/** Metody třídy AI (this = soupeř). */
export const AiZver = {
  /** Co ze zvěře je právě vidět. Doupě se zapomene, až když je na jeho místo vidět a nikdo tam není. */
  zverKolem() {
    const { W, p } = this;
    if (!W.stada.length) return;
    this.doupata ||= new Map();
    this.krotka = null;
    for (const s of W.stada) {
      const u = W.get(s.ids[0]);
      if (!u) {
        if (W.fog.seesCell(p.team, s.hx, s.hz)) this.doupata.delete(s.id);
        continue;
      }
      if (u.def.zver === 'drava') {
        // vidět stačí jednoho: dravci žijí po dvou až třech a podcenit doupě znamená přijít o půl raného vojska
        const l = s.ids.map((id) => W.get(id)).filter(Boolean);
        if (l.some((e) => W.fog.sees(p.team, e)))
          this.doupata.set(s.id, {
            id: s.id,
            x: s.hx,
            z: s.hz,
            sila: l.reduce((q, e) => q + 0.9 * e.hp, 0),
            n: l.length,
          });
      } else if (u.def.zver === 'krotka' && !this.krotka)
        this.krotka = s.ids.map((id) => W.get(id)).find((e) => e && e.zv.pan < 0 && W.fog.sees(p.team, e)) || null;
    }
  },
  /** Hlídají u místa dravci, o kterých ví? Stavět vedle nich nesmí nikdo, ani Benthos, kterého jinak nechávají být. */
  hlidano(b) {
    if (!this.doupata) return null;
    for (const d of this.doupata.values()) if (hyp(d.x - b.x, d.z - b.z) < HLIDA) return d;
    return null;
  },
  /** Stojí nebo má stát stavba na dosah dravců? Kdo tam jde stavět, toho sežerou. */
  uDravcu(type, cx, cz) {
    const r = BUILDINGS[type].size / 2;
    return this.hlidano({ x: cx + r, z: cz + r });
  },
  /** Jeden dělník dojde pro krotké zvíře a vrátí se k práci. Stavitel, který míří k dravcům nebo tam staví, se otočí. */
  pastevec() {
    const { W } = this;
    if (!W.stada.length) return;
    const a = this.krotka;
    if (a && this.D.id > 0 && W.t > (this.pastT ?? 6) && hyp(a.x - this.home.x, a.z - this.home.z) < 24) {
      const w = this.ws
        .filter((u) => u.order.t === 'gather' && !u.queue.length && u.carry < 1)
        .sort((x, y) => hyp(x.x - a.x, x.z - a.z) - hyp(y.x - a.x, y.z - a.z))[0];
      if (w && this.cmd([w.id], { t: 'ochoc', id: a.id })) this.pastT = W.t + 25;
    }
    for (const u of this.ws) {
      const o = u.order,
        b = o.t === 'construct' || o.t === 'repair' ? W.get(o.id) : null;
      if (!(o.t === 'build' ? this.uDravcu(o.type, o.cx, o.cz) : b && !b.ready && this.hlidano(b))) continue;
      const t = W.treesNear(this.home.x, this.home.z, 11)[0];
      if (t) this.cmd([u.id], { t: 'gather', id: t.id });
    }
  },
  /** Výprava na doupě: na dravce se musí zaútočit rozkazem. Benthosu si sami nevšímají a jeho vojsko by kolem nich jen prošlo. */
  naDravce(v, ids) {
    const { W, p } = this,
      zivi = (W.stada.find((s) => s.id === v.m.id)?.ids || []).map((id) => W.get(id)).filter(Boolean);
    if (!zivi.length) {
      v.m.open = true;
      return;
    }
    const vidi = zivi.filter((e) => W.fog.sees(p.team, e));
    if (!vidi.length) return;
    for (const id of ids) {
      const u = W.get(id);
      if (!u.def.w || (u.tgt && W.get(u.tgt)) || u.order.t === 'attack' || hyp(u.x - v.m.x, u.z - v.m.z) > 14) continue;
      const e = vidi.reduce((a, b) => (hyp(b.x - u.x, b.z - u.z) < hyp(a.x - u.x, a.z - u.z) ? b : a));
      this.cmd([id], { t: 'attack', id: e.id });
    }
  },
  /** Doupě u vlastní rozestavěné stavby nebo v cestě další základně, na které už má dost vojska. */
  doupeKVycisteni(sila) {
    if (!this.doupata?.size) return null;
    const b = this.bs.find((h) => (h.def.hq || !h.ready) && this.hlidano(h)) || this.nextBase(true),
      d = b && this.hlidano(b);
    return d && sila > d.sila * 1.9 ? { x: d.x, z: d.z, k: 'doupe', id: d.id, open: false } : null;
  },
};
